// Offline model for small, non-null fixtures. Bind every step before running the pipeline.
function check(condition, message) {
  if (!condition) throw new Error(`KQL model: ${message}`);
}

const identifier = /^[A-Za-z_]\w*$/u;
const numeric = type => type === "long" || type === "real";
const types = new Set(["bool", "datetime", "long", "real", "string"]);
const comparisons = {
  "==": (a, b) => a === b,
  "!=": (a, b) => a !== b,
  ">=": (a, b) => a >= b,
  "<=": (a, b) => a <= b,
  ">": (a, b) => a > b,
  "<": (a, b) => a < b,
};

function normalize(type, value) {
  if (type === "datetime") {
    const match = typeof value === "string" && /^(\d{4}-\d\d-\d\d)(?:T(\d\d:\d\d:\d\d)(?:\.(\d{1,3}))?Z)?$/u.exec(value);
    check(match, "expected UTC datetime");
    const [, date, clock = "00:00:00", fraction = ""] = match;
    const iso = `${date}T${clock}.${fraction.padEnd(3, "0")}Z`;
    const time = Date.parse(iso);
    check(!iso.startsWith("0000") && Number.isFinite(time) && new Date(time).toISOString() === iso, "invalid UTC datetime");
    return iso;
  }
  const valid = type === "long" ? Number.isSafeInteger(value) : type === "real" ? Number.isFinite(value)
    : type === "bool" ? typeof value === "boolean" : type === "string" && typeof value === "string";
  check(valid, `expected non-null ${type} within model bounds`);
  return value;
}

function source(schema, fixtures, name) {
  check(Object.hasOwn(schema.tables, name) && Object.hasOwn(fixtures, name) && Array.isArray(fixtures[name]),
    "missing table schema or fixture");
  const columns = new Map(Object.entries(schema.tables[name]));
  check(columns.size && [...columns].every(([key, type]) => identifier.test(key) && types.has(type)),
    "unsupported table schema");
  const rows = Array.from(fixtures[name], row => {
    check(row && typeof row === "object" && !Array.isArray(row) && Object.keys(row).length === columns.size,
      "fixture row does not match schema");
    return Object.fromEntries([...columns].map(([key, type]) => {
      check(Object.hasOwn(row, key), "missing fixture column");
      return [key, normalize(type, row[key])];
    }));
  });
  return { columns, run: () => rows };
}

function summarize(rows, key, measures) {
  const groups = key ? Map.groupBy(rows, row => row[key]) : new Map([[null, rows]]);
  return Array.from(groups, ([value, members]) => {
    const result = key ? [[key, value]] : [];
    for (const { name, op, field, type } of measures) {
      let total = members.length;
      if (op !== "count") {
        total = members.reduce((sum, row) => normalize(type, sum + row[field]), 0);
        if (op === "avg") {
          check(members.length, "empty average is not modelled");
          total /= members.length;
        }
      }
      result.push([name, total]);
    }
    return Object.fromEntries(result);
  });
}

/** Model final KQL against invented rows using the offline checker's schema. No ADX execution. */
export function modelKql(text, schema, fixtures) {
  const tokens = text.match(/"(?:[^"\\\x00-\x1f]|\\["\\n])*"|\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d{1,3})?Z)?|\d+(?:\.\d+)?|[A-Za-z_]\w*|>=|<=|==|!=|\S/gu) ?? [];
  const trace = { aggregates: [], joins: [], limits: [] };
  const views = new Map();
  const bindings = new Map();
  let pos = 0;
  function accept(token) {
    if (tokens[pos] !== token) return false;
    pos++;
    return true;
  }
  function expect(token) {
    check(accept(token), `expected ${token} at token ${pos}`);
  }
  function name() {
    check(identifier.test(tokens[pos] ?? ""), `expected identifier at token ${pos}`);
    return tokens[pos++];
  }
  function string() {
    const token = tokens[pos++];
    check(token?.length >= 2 && token.startsWith('"'), "expected double-quoted string");
    return JSON.parse(token);
  }
  function literal() {
    if (accept("datetime")) {
      expect("(");
      const value = normalize("datetime", tokens[pos++]);
      expect(")");
      return { type: "datetime", value };
    }
    if (accept("dynamic")) {
      expect("(");
      expect("[");
      const value = [string()];
      while (accept(",")) value.push(string());
      expect("]");
      expect(")");
      return { type: "strings", value };
    }
    if (tokens[pos]?.startsWith('"')) return { type: "string", value: string() };
    if (accept("true")) return { type: "bool", value: true };
    if (accept("false")) return { type: "bool", value: false };
    const sign = accept("-") ? -1 : 1;
    const token = tokens[pos++];
    check(/^\d+(?:\.\d+)?$/u.test(token), "unsupported literal");
    const type = token.includes(".") ? "real" : "long";
    return { type, value: normalize(type, sign * Number(token)) };
  }

  function pipeline() {
    const table = name();
    const input = views.get(table) ?? source(schema, fixtures, table);
    let columns = new Map(input.columns);
    const steps = [];
    let order;
    function field(key) {
      check(columns.has(key), `unknown column at token ${pos}`);
      return columns.get(key);
    }
    function operand() {
      if (columns.has(tokens[pos])) {
        const key = name();
        return { type: field(key), read: row => row[key] };
      }
      const { type, value } = bindings.has(tokens[pos]) ? bindings.get(name()) : literal();
      return { type, read: () => value };
    }
    function predicate() {
      const left = operand();
      if (accept("in")) {
        expect("(");
        const list = operand();
        expect(")");
        check(left.type === "string" && list.type === "strings", "expected string membership");
        return row => list.read().includes(left.read(row));
      }
      const op = tokens[pos];
      if (!Object.hasOwn(comparisons, op)) {
        check(left.type === "bool", "expected boolean predicate");
        return left.read;
      }
      pos++;
      const right = operand();
      check(left.type === right.type && (op === "==" || op === "!=" || numeric(left.type) || left.type === "datetime"),
        "unsupported comparison types");
      return row => comparisons[op](left.read(row), right.read(row));
    }

    while (accept("|")) {
      const op = name();
      if (op === "where") {
        const tests = [predicate()];
        while (accept("and")) tests.push(predicate());
        steps.push(rows => rows.filter(row => tests.every(test => test(row))));
      } else if (op === "extend") {
        const key = name();
        expect("=");
        expect("iff");
        expect("(");
        const test = predicate();
        expect(",");
        const yes = operand();
        expect(",");
        const no = operand();
        expect(")");
        check(!columns.has(key) && yes.type === no.type && types.has(yes.type), "invalid conditional column");
        columns.set(key, yes.type);
        steps.push(rows => rows.map(row => ({ ...row, [key]: test(row) ? yes.read(row) : no.read(row) })));
      } else if (op === "summarize") {
        const measures = [];
        do {
          const alias = name();
          expect("=");
          const fn = name();
          check(["count", "sum", "avg"].includes(fn), "unsupported aggregate");
          expect("(");
          const key = fn === "count" ? null : name();
          const type = key ? field(key) : "long";
          check(numeric(type), "expected numeric aggregate input");
          expect(")");
          trace.aggregates.push(fn);
          measures.push({ name: alias, op: fn, field: key, type: fn === "avg" ? "real" : type });
        } while (accept(","));
        const key = accept("by") ? name() : null;
        const output = new Map(key ? [[key, field(key)]] : []);
        for (const measure of measures) {
          check(!output.has(measure.name), "duplicate output column");
          output.set(measure.name, measure.type);
        }
        columns = output;
        order = undefined;
        steps.push(rows => summarize(rows, key, measures));
      } else if (op === "join") {
        expect("kind");
        expect("=");
        expect("inner");
        expect("(");
        const right = pipeline();
        expect(")");
        expect("on");
        const key = name();
        check(field(key) === right.columns.get(key), "incompatible join keys");
        const names = [];
        for (const [column, type] of right.columns) {
          const target = column === key ? `${column}1` : column;
          check(!columns.has(target), "ambiguous join columns");
          columns.set(target, type);
          names.push([column, target]);
        }
        trace.joins.push({ kind: "inner", key });
        order = undefined;
        steps.push(rows => {
          const matches = Map.groupBy(right.run(), row => row[key]);
          return rows.flatMap(row => (matches.get(row[key]) ?? []).map(other => ({
            ...row, ...Object.fromEntries(names.map(([from, to]) => [to, other[from]])),
          })));
        });
      } else if (op === "order") {
        expect("by");
        const key = name();
        const type = field(key);
        const direction = name();
        check(["asc", "desc"].includes(direction) && type !== "bool", "unsupported order");
        order = key;
        steps.push(rows => {
          if (type === "string") check(rows.every(row => /^[\x20-\x7e]*$/u.test(row[key])), "expected ASCII sort keys");
          const sign = direction === "asc" ? 1 : -1;
          return rows.toSorted((a, b) => a[key] === b[key] ? 0 : a[key] < b[key] ? -sign : sign);
        });
      } else if (op === "take") {
        const token = tokens[pos++];
        const count = Number(token);
        check(/^\d+$/u.test(token) && Number.isSafeInteger(count) && count > 0, "expected positive take limit");
        const key = order;
        trace.limits.push(count);
        steps.push(rows => {
          check(rows.length <= count || (key && rows[count - 1][key] !== rows[count][key]), "ambiguous take boundary");
          return rows.slice(0, count);
        });
      } else throw new Error(`KQL model: unsupported operator at token ${pos - 1}`);
    }
    return { columns, run: () => steps.reduce((rows, step) => step(rows), input.run()) };
  }

  while (accept("let")) {
    const key = name();
    check(!views.has(key) && !bindings.has(key) && !Object.hasOwn(schema.tables, key), "duplicate binding");
    expect("=");
    if (accept("view")) {
      expect("(");
      expect(")");
      expect("{");
      views.set(key, pipeline());
      expect("}");
    } else bindings.set(key, literal());
    expect(";");
  }
  const plan = pipeline();
  accept(";");
  check(pos === tokens.length, `unsupported syntax at token ${pos}`);
  return { rows: plan.run(), trace };
}
