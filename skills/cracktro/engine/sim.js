/* Cracktro micro-simulators: computational models that run in dedicated Web Workers and publish state to slides.
 *
 * One classic script serves both sides of a strict gRPC-style contract (cracktro.sim.v1.Simulator, see sim.proto):
 *   - Window (slide authors):  CracktroSim.create(), CracktroSim.attach(slide, ...), CracktroSim.diagnostics().
 *   - Worker (simulator authors): CracktroSim.simulator({ service, types, state, init, step, publicState, ... }).
 * The window side never runs simulation code: it only spawns workers, sends typed RPCs and delivers snapshots.
 * Transport: correlated envelopes over postMessage with deadlines, cancellation, gRPC status codes and credit-based
 * server streaming (WatchState). Payloads are validated against message descriptors on both sides; optional proto3
 * binary wire encoding with transferable buffers. No dependencies.
 *
 * Browser: window.CracktroSim (load after runtime.js). Worker: the same script, loaded by the generated bootstrap.
 * Node: require()/import (tests and tools; see ../sim.mjs). Types: CracktroDeck.Sim in runtime.d.ts.
 * Authoring guide: .github/skills/cracktro/simulator.md.
 */
(function (root, factory) {
  const api = factory(root, factory);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CracktroSim = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root, factory) {
  "use strict";

  const now = () => (typeof performance === "object" && performance && performance.now ? performance.now() : Date.now());

  // ---------- status codes (canonical gRPC) ----------
  const CODES = ["OK", "CANCELLED", "UNKNOWN", "INVALID_ARGUMENT", "DEADLINE_EXCEEDED", "NOT_FOUND", "ALREADY_EXISTS",
    "PERMISSION_DENIED", "RESOURCE_EXHAUSTED", "FAILED_PRECONDITION", "ABORTED", "OUT_OF_RANGE", "UNIMPLEMENTED",
    "INTERNAL", "UNAVAILABLE", "DATA_LOSS", "UNAUTHENTICATED"];
  /** @type {Record<string, number>} */
  const Code = {};
  CODES.forEach((name, i) => (Code[name] = i));

  class SimError extends Error {
    /** @param {number} code @param {string} message @param {any} [details] */
    constructor(code, message, details) {
      super(message);
      this.name = "SimError";
      this.code = code;
      this.codeName = CODES[code] || "UNKNOWN";
      if (details !== undefined) this.details = details;
    }
  }
  const fail = (/** @type {string} */ name, /** @type {string} */ message, /** @type {any} */ details) => new SimError(Code[name], message, details);
  /** @param {any} e @returns {{ code: number, message: string, details?: any }} */
  const toStatus = e => e instanceof SimError || (e && typeof e.code === "number" && e.name === "SimError")
    ? { code: e.code, message: e.message, ...(e.details !== undefined ? { details: e.details } : {}) }
    : { code: Code.INTERNAL, message: String((e && e.message) || e) };
  const fromStatus = (/** @type {{ code: number, message: string, details?: any }} */ s) => new SimError(s.code, s.message, s.details);

  // ---------- message descriptors ----------
  // A schema is { package, enums: { Name: ["ZERO", ...] }, messages: { Name: { field: [number, type, label?] } } }.
  // Types: double float int32 uint32 int64 uint64 bool string bytes, an enum or message name (package-local), or
  // "google.protobuf.Any" (a domain message chosen by context). Labels: "repeated" or "optional". JS field names are
  // lowerCamelCase (proto3 JSON names); generated .proto uses snake_case.
  const SCALARS = new Set(["double", "float", "int32", "uint32", "int64", "uint64", "bool", "string", "bytes"]);
  const ANY = "google.protobuf.Any";
  const TYPED = { double: root.Float64Array, float: root.Float32Array, int32: root.Int32Array, uint32: root.Uint32Array };

  /** @param {any} schema */
  function compile(schema) {
    const enums = schema.enums || {}, messages = schema.messages || {};
    for (const [name, values] of Object.entries(enums)) {
      if (!Array.isArray(values) || !values.length || values.some(v => typeof v !== "string" || !/^[A-Z][A-Z0-9_]*$/.test(v)))
        throw fail("INVALID_ARGUMENT", `enum ${name}: values must be UPPER_SNAKE names`);
    }
    for (const [name, fields] of Object.entries(messages)) {
      if (!/^[A-Z][A-Za-z0-9]*$/.test(name)) throw fail("INVALID_ARGUMENT", `message ${name}: use PascalCase`);
      const numbers = new Set();
      for (const [field, spec] of Object.entries(fields)) {
        if (!Array.isArray(spec)) throw fail("INVALID_ARGUMENT", `${name}.${field}: expected [number, type, label?]`);
        const [n, type, label] = spec;
        if (!/^[a-z][A-Za-z0-9]*$/.test(field)) throw fail("INVALID_ARGUMENT", `${name}.${field}: use lowerCamelCase`);
        if (!Number.isInteger(n) || n < 1 || n > 536870911 || (n >= 19000 && n <= 19999) || numbers.has(n))
          throw fail("INVALID_ARGUMENT", `${name}.${field}: invalid or duplicate field number ${n}`);
        numbers.add(n);
        if (!SCALARS.has(type) && type !== ANY && !enums[type] && !messages[type])
          throw fail("INVALID_ARGUMENT", `${name}.${field}: unknown type ${type}`);
        if (label !== undefined && label !== "repeated" && label !== "optional")
          throw fail("INVALID_ARGUMENT", `${name}.${field}: unknown label ${label}`);
      }
    }
    return { package: schema.package || "", enums, messages };
  }

  const defaultOf = (/** @type {any} */ s, /** @type {string} */ type) =>
    type === "string" ? "" : type === "bool" ? false : type === "bytes" ? new Uint8Array(0) : s.enums[type] ? s.enums[type][0] : 0;

  /**
   * Strictly checks `value` against message `type` and returns a normalized copy with proto3 defaults filled in.
   * `any` maps "Message.field" to the domain message type carried by a google.protobuf.Any field.
   * @param {any} s @param {string} type @param {any} value @param {Record<string, [any, string]>} [any] @param {string} [path]
   */
  function coerce(s, type, value, any, path = type) {
    const fields = s.messages[type];
    if (!fields) throw fail("INTERNAL", `${path}: unknown message type ${type}`);
    if (value === undefined || value === null) value = {};
    if (typeof value !== "object" || Array.isArray(value) || ArrayBuffer.isView(value))
      throw fail("INVALID_ARGUMENT", `${path}: expected ${type} object`);
    for (const key of Object.keys(value))
      if (!(key in fields) && value[key] !== undefined) throw fail("INVALID_ARGUMENT", `${path}: unknown field "${key}" in ${type}`);
    /** @type {any} */
    const out = {};
    for (const [field, [, ftype, label]] of Object.entries(fields)) {
      const v = value[field], at = `${path}.${field}`;
      if (label === "repeated") {
        if (v === undefined) out[field] = [];
        else if (TYPED[ftype] && v instanceof TYPED[ftype]) out[field] = v;
        else if (!Array.isArray(v)) throw fail("INVALID_ARGUMENT", `${at}: expected repeated ${ftype}`);
        else out[field] = v.map((x, i) => coerceOne(s, ftype, x, any, `${at}[${i}]`, type, field));
      } else if (v === undefined) {
        if (label !== "optional" && !s.messages[ftype] && ftype !== ANY) out[field] = defaultOf(s, ftype);
      } else out[field] = coerceOne(s, ftype, v, any, at, type, field);
    }
    return out;
  }
  /** @param {any} s @param {string} t @param {any} v @param {any} any @param {string} at @param {string} owner @param {string} field */
  function coerceOne(s, t, v, any, at, owner, field) {
    const bad = (/** @type {string} */ what) => { throw fail("INVALID_ARGUMENT", `${at}: expected ${what}`); };
    switch (t) {
      case "double": case "float": return typeof v === "number" ? v : bad(t);
      case "int32": return Number.isInteger(v) && v >= -2147483648 && v <= 2147483647 ? v : bad("int32");
      case "uint32": return Number.isInteger(v) && v >= 0 && v <= 4294967295 ? v : bad("uint32");
      case "int64": return Number.isSafeInteger(v) ? v : bad("int64 (a safe integer)");
      case "uint64": return Number.isSafeInteger(v) && v >= 0 ? v : bad("uint64 (a non-negative safe integer)");
      case "bool": return typeof v === "boolean" ? v : bad("bool");
      case "string": return typeof v === "string" ? v : bad("string");
      case "bytes": return v instanceof Uint8Array ? v : v instanceof ArrayBuffer ? new Uint8Array(v) : bad("bytes (Uint8Array)");
      case ANY: {
        const target = any && any[`${owner}.${field}`];
        if (!target) throw fail("INVALID_ARGUMENT", `${at}: no type is registered for this Any field`);
        // "*": a domain message whose schema is not known yet on this side (checked by the worker, which owns it)
        if (target[1] === "*") return v && typeof v === "object" && !Array.isArray(v) && !ArrayBuffer.isView(v) ? v : bad("message object");
        return coerce(target[0], target[1], v, any, at);
      }
    }
    if (s.enums[t]) return typeof v === "string" && s.enums[t].includes(v) ? v : bad(`${t} (one of ${s.enums[t].join(", ")})`);
    return coerce(s, t, v, any, at);
  }

  // ---------- proto3 binary wire codec ----------
  const enc = typeof TextEncoder === "function" ? new TextEncoder() : null, dec = typeof TextDecoder === "function" ? new TextDecoder() : null;
  class Writer {
    constructor() { this.buf = new Uint8Array(64); this.len = 0; }
    /** @param {number} n */
    need(n) {
      if (this.len + n <= this.buf.length) return;
      const next = new Uint8Array(Math.max(this.buf.length * 2, this.len + n));
      next.set(this.buf.subarray(0, this.len));
      this.buf = next;
    }
    /** @param {number} v */
    varint(v) {
      this.need(10);
      if (v < 0) {
        let b = BigInt.asUintN(64, BigInt(v));
        while (b > 127n) { this.buf[this.len++] = Number(b & 127n) | 128; b >>= 7n; }
        this.buf[this.len++] = Number(b);
        return;
      }
      while (v > 127) { this.buf[this.len++] = (v % 128) | 128; v = Math.floor(v / 128); }
      this.buf[this.len++] = v;
    }
    /** @param {number} f @param {number} w */
    tag(f, w) { this.varint(f * 8 + w); }
    /** @param {Uint8Array} b */
    bytes(b) { this.varint(b.length); this.need(b.length); this.buf.set(b, this.len); this.len += b.length; }
    /** @param {number} v */
    double(v) { this.need(8); new DataView(this.buf.buffer).setFloat64(this.len, v, true); this.len += 8; }
    /** @param {number} v */
    float(v) { this.need(4); new DataView(this.buf.buffer).setFloat32(this.len, v, true); this.len += 4; }
    done() { return this.buf.slice(0, this.len); }
  }
  const WIRE = { double: 1, float: 5, bytes: 2, string: 2 };
  const wireOf = (/** @type {string} */ t) => WIRE[/** @type {"double"} */ (t)] ?? 0;
  /** @param {Writer} w @param {any} s @param {string} t @param {any} v @param {any} any @param {string} owner @param {string} field */
  function writeScalar(w, s, t, v, any, owner, field) {
    if (t === "double") w.double(v);
    else if (t === "float") w.float(v);
    else if (t === "bool") w.varint(v ? 1 : 0);
    else if (t === "string") w.bytes(/** @type {TextEncoder} */ (enc).encode(v));
    else if (t === "bytes") w.bytes(v);
    else if (s.enums[t]) w.varint(s.enums[t].indexOf(v));
    else if (t === ANY) {
      const [ts, tt] = any[`${owner}.${field}`];
      const inner = new Writer();
      inner.tag(1, 2); inner.bytes(/** @type {TextEncoder} */ (enc).encode(`type.googleapis.com/${ts.package ? ts.package + "." : ""}${tt}`));
      inner.tag(2, 2); inner.bytes(encode(ts, tt, v, any));
      w.bytes(inner.done());
    } else if (s.messages[t]) w.bytes(encode(s, t, v, any));
    else w.varint(v);
  }
  /**
   * Encodes a coerced message as proto3 binary (packed repeated scalars, Any as type_url + value).
   * @param {any} s @param {string} type @param {any} value @param {any} [any] @returns {Uint8Array}
   */
  function encode(s, type, value, any) {
    const w = new Writer();
    for (const [field, [n, t, label]] of Object.entries(s.messages[type])) {
      const v = value[field];
      if (v === undefined) continue;
      const scalar = SCALARS.has(t) || !!s.enums[t];
      if (label === "repeated") {
        if (!v.length) continue;
        if (scalar && t !== "string" && t !== "bytes") {
          const inner = new Writer();
          for (const x of v) writeScalar(inner, s, t, x, any, type, field);
          w.tag(n, 2); w.bytes(inner.done());
        } else for (const x of v) { w.tag(n, scalar ? wireOf(t) : 2); writeScalar(w, s, t, x, any, type, field); }
        continue;
      }
      if (label !== "optional" && scalar && (v === 0 || v === false || v === "" || (v instanceof Uint8Array && !v.length) ||
        (s.enums[t] && v === s.enums[t][0]))) continue;
      w.tag(n, scalar ? wireOf(t) : 2);
      writeScalar(w, s, t, v, any, type, field);
    }
    return w.done();
  }
  /** @param {any} s @param {string} type @param {Uint8Array} bytes @param {any} [any] */
  function decode(s, type, bytes, any) {
    const fields = Object.entries(s.messages[type]);
    const byNumber = new Map(fields.map(([name, [n, t, label]]) => [n, { name, t, label }]));
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let pos = 0;
    const varint = () => {
      let result = 0, mul = 1, i = 0, big = 0n;
      for (;;) {
        if (pos >= bytes.length) throw fail("DATA_LOSS", `${type}: truncated varint`);
        const b = bytes[pos++];
        if (i >= 7) big |= BigInt(b & 127) << BigInt(7 * i);
        else result += (b & 127) * mul;
        mul *= 128; i++;
        if (b < 128) break;
      }
      if (i > 7) return Number(BigInt.asIntN(64, BigInt(result) + big));
      return result;
    };
    const chunk = () => { const n = varint(); if (pos + n > bytes.length) throw fail("DATA_LOSS", `${type}: truncated field`); const b = bytes.subarray(pos, pos + n); pos += n; return b; };
    /** @param {string} t @param {number} wire @param {string} name */
    const readOne = (t, wire, name) => {
      if (t === "double") { const v = view.getFloat64(pos, true); pos += 8; return v; }
      if (t === "float") { const v = view.getFloat32(pos, true); pos += 4; return v; }
      if (t === "bool") return varint() !== 0;
      if (t === "string") return /** @type {TextDecoder} */ (dec).decode(chunk());
      if (t === "bytes") return chunk().slice();
      if (s.enums[t]) { const i = varint(); if (!s.enums[t][i]) throw fail("DATA_LOSS", `${type}.${name}: unknown enum value ${i}`); return s.enums[t][i]; }
      if (t === ANY) {
        const [ts, tt] = any[`${type}.${name}`];
        const inner = decode(ANY_SCHEMA, "Any", chunk());
        const expected = `type.googleapis.com/${ts.package ? ts.package + "." : ""}${tt}`;
        if (inner.typeUrl !== expected) throw fail("INVALID_ARGUMENT", `${type}.${name}: expected ${expected}, got ${inner.typeUrl}`);
        return decode(ts, tt, inner.value, any);
      }
      if (s.messages[t]) return decode(s, t, chunk(), any);
      if (wire !== 0) throw fail("DATA_LOSS", `${type}.${name}: wire type ${wire} for ${t}`);
      return varint();
    };
    /** @type {any} */
    const out = {};
    while (pos < bytes.length) {
      const key = varint(), n = Math.floor(key / 8), wire = key % 8, f = byNumber.get(n);
      if (!f) { // skip unknown fields (forward compatibility)
        if (wire === 0) varint(); else if (wire === 1) pos += 8; else if (wire === 5) pos += 4; else if (wire === 2) chunk();
        else throw fail("DATA_LOSS", `${type}: unsupported wire type ${wire}`);
        continue;
      }
      if (f.label === "repeated") {
        const list = out[f.name] || (out[f.name] = []);
        if (wire === 2 && (SCALARS.has(f.t) || s.enums[f.t]) && f.t !== "string" && f.t !== "bytes") {
          const end = pos + varint();
          while (pos < end) list.push(readOne(f.t, wireOf(f.t), f.name));
        } else list.push(readOne(f.t, wire, f.name));
      } else out[f.name] = readOne(f.t, wire, f.name);
    }
    return coerce(s, type, out, any);
  }

  const ANY_SCHEMA = { package: "google.protobuf", enums: {}, messages: { Any: { typeUrl: [1, "string"], value: [2, "bytes"] } } };

  // ---------- the cracktro.sim.v1 contract (mirrors sim.proto; a test keeps them identical) ----------
  const STATUS = ["STATUS_UNSPECIFIED", "CREATED", "INITIALIZING", "READY", "RUNNING", "PAUSED", "COMPLETED", "CANCELLED", "FAILED", "DISPOSED"];
  const CONTRACT = compile({
    package: "cracktro.sim.v1",
    enums: {
      Status: STATUS,
      Model: ["MODEL_UNSPECIFIED", "FIXED_STEP", "DISCRETE_EVENT", "EVENT_DRIVEN", "MONTE_CARLO"],
      Delivery: ["DELIVERY_UNSPECIFIED", "COALESCE", "QUEUE"],
    },
    messages: {
      Position: { time: [1, "double"], step: [2, "uint64"] },
      Capabilities: {
        model: [1, "Model"], backwardSeek: [2, "bool"], checkpointing: [3, "bool"], deterministic: [4, "bool"],
        replay: [5, "bool"], maxSpeed: [6, "double"],
      },
      MethodDescriptor: { name: [1, "string"], requestType: [2, "string"], responseType: [3, "string"] },
      InitializeRequest: { instanceId: [1, "string"], config: [2, ANY], seed: [3, "uint32", "optional"], recordLimit: [4, "uint32"] },
      InitializeResponse: {
        runId: [1, "string"], service: [2, "string"], capabilities: [3, "Capabilities"], position: [4, "Position"],
        status: [5, "Status"], methods: [6, "MethodDescriptor", "repeated"], seed: [7, "uint32"], speed: [8, "double"], initMs: [9, "double"],
        descriptor: [10, "string"], stateType: [11, "string"], configType: [12, "string"],
      },
      StartRequest: {}, PauseRequest: {}, ResumeRequest: {}, DisposeRequest: {},
      ResetRequest: { config: [1, ANY], seed: [2, "uint32", "optional"], reseed: [3, "bool"] },
      StepRequest: { count: [1, "uint32"] },
      SeekRequest: { time: [1, "double", "optional"], step: [2, "uint64", "optional"] },
      SeekResponse: {
        reached: [1, "Position"], exact: [2, "bool"], reproducible: [3, "bool"], reason: [4, "string"],
        status: [5, "Status"], runId: [6, "string"],
      },
      SetSpeedRequest: { speed: [1, "double"] },
      CancelRequest: { reason: [1, "string"] },
      ControlResponse: { status: [1, "Status"], position: [2, "Position"], runId: [3, "string"], speed: [4, "double"] },
      WatchStateRequest: { delivery: [1, "Delivery"], window: [2, "uint32"], maxQueue: [3, "uint32"], maxRateHz: [4, "double"] },
      StateSnapshot: {
        instanceId: [1, "string"], runId: [2, "string"], sequence: [3, "uint64"], position: [4, "Position"], status: [5, "Status"],
        state: [6, ANY], coalesced: [7, "uint32"], dropped: [8, "uint32"], computeMs: [9, "double"], error: [10, "string"],
      },
      InspectRequest: { recording: [1, "bool"] },
      WatcherStats: {
        inFlight: [1, "uint32"], pending: [2, "uint32"], sent: [3, "uint64"], coalesced: [4, "uint64"], dropped: [5, "uint64"],
      },
      RecordEntry: { at: [1, "double"], kind: [2, "string"], method: [3, "string"], sequence: [4, "uint64"], position: [5, "Position"], detail: [6, "string"] },
      InspectResponse: {
        status: [1, "Status"], position: [2, "Position"], runId: [3, "string"], speed: [4, "double"], computeMs: [5, "double"],
        steps: [6, "uint64"], checkpoints: [7, "uint32"], watchers: [8, "WatcherStats", "repeated"], recording: [9, "RecordEntry", "repeated"],
        recordLimit: [10, "uint32"],
      },
    },
  });
  const SERVICE = "cracktro.sim.v1.Simulator";
  /** Base RPCs: name -> [request, response, server streaming]. */
  const METHODS = {
    Initialize: ["InitializeRequest", "InitializeResponse"], Start: ["StartRequest", "ControlResponse"],
    Pause: ["PauseRequest", "ControlResponse"], Resume: ["ResumeRequest", "ControlResponse"], Reset: ["ResetRequest", "ControlResponse"],
    Step: ["StepRequest", "ControlResponse"], Seek: ["SeekRequest", "SeekResponse"], SetSpeed: ["SetSpeedRequest", "ControlResponse"],
    Cancel: ["CancelRequest", "ControlResponse"], Dispose: ["DisposeRequest", "ControlResponse"],
    WatchState: ["WatchStateRequest", "StateSnapshot", true], Inspect: ["InspectRequest", "InspectResponse"],
  };

  const snake = (/** @type {string} */ s) => s.replace(/[A-Z]/g, c => "_" + c.toLowerCase());
  /**
   * Renders a schema (and optional service) as a proto3 file: the descriptor is the source of truth, the .proto is the
   * reviewable contract. `service` is { name, methods: { Name: [request, response, stream?] } }.
   * @param {any} schema @param {{ name: string, methods: Record<string, any[]> }} [service] @param {string[]} [imports]
   */
  function toProto(schema, service, imports = []) {
    const s = compile(schema), lines = ["syntax = \"proto3\";", "", `package ${s.package};`, ""];
    const usesAny = Object.values(s.messages).some(f => Object.values(f).some(([, t]) => t === ANY));
    const all = [...(usesAny ? ["google/protobuf/any.proto"] : []), ...imports];
    if (all.length) lines.push(...all.map(i => `import "${i}";`), "");
    if (service) {
      lines.push(`service ${service.name} {`);
      for (const [name, [req, res, stream]] of Object.entries(service.methods))
        lines.push(`  rpc ${name}(${req}) returns (${stream ? "stream " : ""}${res});`);
      lines.push("}", "");
    }
    for (const [name, values] of Object.entries(s.enums)) {
      lines.push(`enum ${name} {`, ...values.map((v, i) => `  ${v} = ${i};`), "}", "");
    }
    for (const [name, fields] of Object.entries(s.messages)) {
      const body = Object.entries(fields).map(([f, [n, t, label]]) => `  ${label ? label + " " : ""}${t} ${snake(f)} = ${n};`);
      lines.push(body.length ? `message ${name} {` : `message ${name} {}`, ...(body.length ? [...body, "}"] : []), "");
    }
    return lines.join("\n").replace(/\n+$/, "\n");
  }

  // ---------- cancellation ----------
  class CancelToken {
    /** @param {CancelToken[]} [parents] */
    constructor(parents = []) {
      this.cancelled = false;
      /** @type {SimError | null} */
      this.reason = null;
      /** @type {Set<(e: SimError) => void>} */
      this.handlers = new Set();
      this.unlink = parents.map(p => p.onCancel(e => this.cancel(e)));
    }
    /** @param {SimError | string} [reason] */
    cancel(reason = "cancelled") {
      if (this.cancelled) return;
      this.cancelled = true;
      this.reason = reason instanceof SimError ? reason : fail("CANCELLED", String(reason));
      for (const fn of [...this.handlers]) try { fn(this.reason); } catch { /* handlers must not break cancellation */ }
      this.handlers.clear();
    }
    /** @param {(e: SimError) => void} fn @returns {() => void} */
    onCancel(fn) {
      if (this.cancelled) { fn(/** @type {SimError} */ (this.reason)); return () => {}; }
      this.handlers.add(fn);
      return () => this.handlers.delete(fn);
    }
    throwIfCancelled() { if (this.cancelled) throw this.reason; }
    release() { for (const u of this.unlink) u(); this.handlers.clear(); }
  }

  // A macrotask yield that lets queued messages (Cancel, Dispose, deadlines) run between computation slices.
  const yieldTask = (() => {
    if (typeof root.setImmediate === "function") return () => new Promise(r => root.setImmediate(r));
    if (typeof root.MessageChannel === "function") {
      const ch = new root.MessageChannel(), queue = /** @type {(() => void)[]} */ ([]);
      ch.port1.onmessage = () => { const r = queue.shift(); if (r) r(); };
      return () => new Promise(r => { queue.push(/** @type {() => void} */ (r)); ch.port2.postMessage(0); });
    }
    return () => new Promise(r => setTimeout(r, 0));
  })();

  // ---------- transport: correlated envelopes over a MessagePort-like endpoint ----------
  // Envelope: { cs: 1, k: kind, id, ... } with kinds
  //   call   { m: "/pkg.Service/Method", t: timeoutMs, p: payload, b: binary }  client -> server
  //   msg    { p, b }                    one streamed response message          server -> client
  //   end    { p?, b?, s: status }       unary response (p) or stream trailer   server -> client
  //   cancel {}                           client cancels call id (RST_STREAM)   client -> server
  //   ack    { n }                        stream credit (WINDOW_UPDATE)         client -> server
  //   fatal  { s }                        worker-level failure                  server -> client
  const isEnvelope = (/** @type {any} */ d) => d && typeof d === "object" && d.cs === 1 && typeof d.k === "string";
  /** @param {any} p @param {Transferable[]} list */
  const collectBuffers = (p, list, depth = 0) => {
    if (!p || typeof p !== "object" || depth > 8) return list;
    if (ArrayBuffer.isView(p)) { if (p.byteOffset === 0 && p.byteLength === p.buffer.byteLength) list.push(p.buffer); return list; }
    if (p instanceof ArrayBuffer) { list.push(p); return list; }
    for (const v of Array.isArray(p) ? p : Object.values(p)) collectBuffers(v, list, depth + 1);
    return list;
  };

  /**
   * Serves typed RPCs on an endpoint ({ post(msg, transfer), listen(fn) }).
   * `resolveMethod(path)` returns { request, response, stream, schema, any, handler } or null.
   * @param {{ post: (m: any, t?: Transferable[]) => void, listen: (fn: (m: any) => void) => () => void }} endpoint
   * @param {(path: string) => any} resolveMethod
   */
  function serve(endpoint, resolveMethod) {
    /** @type {Map<number, { token: CancelToken, stream?: any }>} */
    const calls = new Map();
    const post = (/** @type {any} */ msg, /** @type {Transferable[]} */ transfer = []) => endpoint.post({ cs: 1, ...msg }, transfer);
    const finish = (/** @type {number} */ id, /** @type {any} */ status, /** @type {any} */ payload, binary = false, /** @type {Transferable[]} */ transfer = []) => {
      const call = calls.get(id);
      if (!call) return;
      calls.delete(id);
      call.token.release();
      post(payload === undefined ? { k: "end", id, s: status } : { k: "end", id, s: status, p: payload, b: binary || undefined }, transfer);
    };
    const unlisten = endpoint.listen(async (/** @type {any} */ msg) => {
      if (!isEnvelope(msg)) return;
      const { id } = msg;
      if (msg.k === "cancel") { calls.get(id)?.token.cancel(fail("CANCELLED", "call cancelled by client")); return; }
      if (msg.k === "ack") { calls.get(id)?.stream?.ack(msg.n || 1); return; }
      if (msg.k !== "call" || typeof id !== "number" || calls.has(id)) return;
      const token = new CancelToken();
      calls.set(id, { token });
      /** @type {any} */
      let timer;
      if (msg.t > 0) timer = setTimeout(() => token.cancel(fail("DEADLINE_EXCEEDED", `deadline of ${msg.t}ms exceeded`)), msg.t);
      const done = (/** @type {any} */ status, /** @type {any} */ payload, binary = false, /** @type {Transferable[]} */ transfer = []) => {
        clearTimeout(timer);
        finish(id, status, payload, binary, transfer);
      };
      const m = resolveMethod(msg.m);
      if (!m) return done({ code: Code.UNIMPLEMENTED, message: `unknown method ${msg.m}` });
      let request;
      try {
        request = msg.b ? decode(m.schema, m.request, msg.p, m.any) : coerce(m.schema, m.request, msg.p, m.any);
      } catch (e) { return done(toStatus(e)); }
      const binary = !!msg.b;
      /** @param {any} value */
      const pack = value => {
        const v = coerce(m.schema, m.response, value, m.any);
        if (binary) { const bytes = encode(m.schema, m.response, v, m.any); return { p: bytes, transfer: [bytes.buffer] }; }
        return { p: v, transfer: m.transfer ? collectBuffers(v, []) : [] };
      };
      try {
        if (m.stream) {
          const stream = {
            /** @param {any} value */
            send(value) {
              if (!calls.has(id)) return false;
              const { p, transfer } = pack(value);
              post({ k: "msg", id, p, b: binary || undefined }, transfer);
              return true;
            },
            /** @param {number} n */
            ack(n) { this.onAck?.(n); },
            /** @type {((n: number) => void) | undefined} */
            onAck: undefined,
            end(/** @type {any} */ status = { code: Code.OK, message: "" }) { done(status); },
          };
          /** @type {any} */ (calls.get(id)).stream = stream;
          token.onCancel(e => { done(toStatus(e)); });
          await m.handler(request, { token, deadline: msg.t, stream, id });
        } else {
          const result = await m.handler(request, { token, deadline: msg.t, id });
          token.throwIfCancelled();
          const { p, transfer } = pack(result);
          done({ code: Code.OK, message: "" }, p, binary, transfer);
        }
      } catch (e) {
        done(toStatus(token.cancelled && !(e instanceof SimError && e.code !== Code.CANCELLED) ? token.reason : e));
      }
    });
    return {
      calls,
      fatal(/** @type {any} */ e) { post({ k: "fatal", id: 0, s: toStatus(e) }); },
      close() { unlisten(); for (const c of calls.values()) c.token.cancel(); calls.clear(); },
    };
  }

  /**
   * Client half of the transport. `types(path)` resolves { schema, request, response, any, stream }.
   * @param {{ post: (m: any, t?: Transferable[]) => void, listen: (fn: (m: any) => void) => () => void }} endpoint
   */
  function channel(endpoint, { binary = false, onStale = () => {}, onFatal = (/** @type {any} */ _e) => {} } = {}) {
    let serial = 0, closed = /** @type {SimError | null} */ (null);
    /** @type {Map<number, any>} */
    const pending = new Map();
    const unlisten = endpoint.listen((/** @type {any} */ msg) => {
      if (!isEnvelope(msg)) return;
      if (msg.k === "fatal") { onFatal(fromStatus(msg.s)); return; }
      const call = pending.get(msg.id);
      if (!call) { if (msg.k === "msg") onStale(msg); return; }
      try {
        if (msg.k === "msg" && call.stream) {
          const value = msg.b ? decode(call.m.schema, call.m.response, msg.p, call.m.any) : coerce(call.m.schema, call.m.response, msg.p, call.m.any);
          call.onMessage(value, msg.b ? msg.p.byteLength : 0);
          if (pending.has(msg.id)) endpoint.post({ cs: 1, k: "ack", id: msg.id, n: 1 });
        } else if (msg.k === "end") {
          pending.delete(msg.id);
          clearTimeout(call.timer);
          call.unlink?.();
          if (msg.s.code !== Code.OK) call.reject(fromStatus(msg.s));
          else if (call.stream) call.resolve(undefined);
          else call.resolve(msg.b ? decode(call.m.schema, call.m.response, msg.p, call.m.any) : coerce(call.m.schema, call.m.response, msg.p, call.m.any));
        }
      } catch (e) {
        // A response that breaks the contract fails the call (INTERNAL) instead of reaching the slide.
        pending.delete(msg.id);
        clearTimeout(call.timer);
        endpoint.post({ cs: 1, k: "cancel", id: msg.id });
        call.reject(e instanceof SimError ? fail("INTERNAL", `invalid response from simulator: ${e.message}`) : e);
      }
    });
    /**
     * @param {string} path @param {any} m @param {any} request
     * @param {{ timeout?: number, signal?: AbortSignal, binary?: boolean, onMessage?: (v: any, bytes: number) => void }} [opts]
     */
    function call(path, m, request, opts = {}) {
      if (closed) return Promise.reject(closed);
      let payload, transfer = /** @type {Transferable[]} */ ([]);
      const bin = opts.binary ?? binary;
      try {
        const v = coerce(m.schema, m.request, request, m.any);
        if (bin) { payload = encode(m.schema, m.request, v, m.any); transfer = [payload.buffer]; } else payload = v;
      } catch (e) { return Promise.reject(e); }
      const id = ++serial;
      return new Promise((resolve, reject) => {
        const entry = { m, resolve, reject, stream: !!m.stream, onMessage: opts.onMessage, timer: /** @type {any} */ (undefined), unlink: /** @type {any} */ (undefined) };
        pending.set(id, entry);
        const abort = (/** @type {SimError} */ e) => {
          if (!pending.has(id)) return;
          pending.delete(id);
          clearTimeout(entry.timer);
          entry.unlink?.();
          if (!closed) endpoint.post({ cs: 1, k: "cancel", id });
          reject(e);
        };
        const timeout = opts.timeout ?? 0;
        if (timeout > 0) entry.timer = setTimeout(() => abort(fail("DEADLINE_EXCEEDED", `${path}: deadline of ${timeout}ms exceeded`)), timeout);
        if (opts.signal) {
          if (opts.signal.aborted) return abort(fail("CANCELLED", `${path}: aborted`));
          const on = () => abort(fail("CANCELLED", `${path}: aborted`));
          opts.signal.addEventListener("abort", on, { once: true });
          entry.unlink = () => opts.signal?.removeEventListener("abort", on);
        }
        /** @type {any} */ (entry).abort = abort;
        endpoint.post({ cs: 1, k: "call", id, m: path, t: timeout > 0 ? timeout : 0, p: payload, b: bin || undefined }, transfer);
      });
    }
    return {
      call,
      pending,
      /** Rejects every pending call (worker failure or disposal); later calls fail with the same status. @param {SimError} e */
      close(e) {
        if (closed) return;
        closed = e;
        unlisten();
        for (const c of pending.values()) { clearTimeout(c.timer); c.unlink?.(); c.reject(e); }
        pending.clear();
      },
    };
  }

  // ---------- seeded randomness ----------
  /** mulberry32: a small, fast seeded PRNG for reproducible runs. @param {number} seed */
  const prng = seed => {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    // The generator position is part of a checkpoint, so restored runs draw the same numbers again.
    Object.defineProperty(next, "state", { get: () => a, set: v => { a = v >>> 0; } });
    return /** @type {(() => number) & { state: number }} */ (next);
  };
  const randomSeed = () => (Math.random() * 4294967296) >>> 0;
  const newId = (/** @type {string} */ prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  // ---------- worker host ----------
  const MODELS = { "fixed-step": "FIXED_STEP", "discrete-event": "DISCRETE_EVENT", "event-driven": "EVENT_DRIVEN", "monte-carlo": "MONTE_CARLO" };

  /**
   * Validates a simulator definition and returns the host (without binding it to an endpoint).
   * @param {any} def
   */
  function host(def) {
    if (!def || typeof def !== "object") throw fail("INVALID_ARGUMENT", "simulator definition must be an object");
    const qualified = String(def.service || "");
    const dot = qualified.lastIndexOf(".");
    if (dot < 1 || !/^[A-Z][A-Za-z0-9]*$/.test(qualified.slice(dot + 1)))
      throw fail("INVALID_ARGUMENT", "service must be a qualified name such as \"acme.sim.v1.WorkQueue\"");
    const pkg = qualified.slice(0, dot), serviceName = qualified.slice(dot + 1);
    const schema = compile({ package: pkg, enums: def.enums, messages: def.types });
    for (const fn of ["init", "step", "publicState"]) if (typeof def[fn] !== "function") throw fail("INVALID_ARGUMENT", `simulator needs ${fn}()`);
    if (!schema.messages[def.state]) throw fail("INVALID_ARGUMENT", `state type "${def.state}" is not declared in types`);
    if (def.config && !schema.messages[def.config]) throw fail("INVALID_ARGUMENT", `config type "${def.config}" is not declared in types`);
    const model = MODELS[/** @type {"fixed-step"} */ (def.model || "fixed-step")];
    if (!model) throw fail("INVALID_ARGUMENT", `model must be one of ${Object.keys(MODELS).join(", ")}`);
    const declared = def.capabilities || {};
    const caps = {
      model, backwardSeek: !!declared.backwardSeek, checkpointing: !!declared.checkpointing,
      deterministic: !!declared.deterministic, replay: !!declared.replay, maxSpeed: declared.maxSpeed ?? Infinity,
    };
    if (caps.checkpointing && (typeof def.checkpoint !== "function" || typeof def.restore !== "function"))
      throw fail("INVALID_ARGUMENT", "checkpointing requires checkpoint() and restore()");
    if (caps.backwardSeek && !caps.checkpointing && !caps.replay)
      throw fail("INVALID_ARGUMENT", "backwardSeek requires checkpointing or replay");
    const commands = def.commands || {};
    for (const [name, c] of Object.entries(commands)) {
      if (!/^[A-Z][A-Za-z0-9]*$/.test(name) || name in METHODS) throw fail("INVALID_ARGUMENT", `command ${name}: use a PascalCase name that is not a base RPC`);
      if (!schema.messages[c.request] || !schema.messages[c.response] || typeof c.handle !== "function")
        throw fail("INVALID_ARGUMENT", `command ${name}: needs declared request/response types and handle()`);
    }
    const dt = def.dt ?? 1;
    if (!(dt > 0)) throw fail("INVALID_ARGUMENT", "dt must be positive");
    const slice = def.sliceMs ?? 8, hz = def.publishHz ?? 30, checkpointEvery = def.checkpointEvery ?? 64, maxCheckpoints = def.maxCheckpoints ?? 32;

    const domainAny = {
      "InitializeRequest.config": [schema, def.config || "_Empty"], "ResetRequest.config": [schema, def.config || "_Empty"],
      "StateSnapshot.state": [schema, def.state],
    };
    if (!def.config) schema.messages._Empty = {};

    let status = "CREATED", runId = "", instanceId = "", sequence = 0, speed = def.speed ?? 1, steps = 0;
    let time = 0, computeMs = 0, initMs = 0, seed = 0, recordLimit = 0;
    /** @type {any} */
    let internal = null, config = {};
    /** @type {(() => number) & { state?: number }} */
    let random = Math.random;
    let runToken = new CancelToken();
    /** @type {{ step: number, time: number, rng: number | undefined, data: any }[]} */
    let checkpoints = [];
    /** @type {any[]} */
    const recording = [];
    /** @type {Set<any>} */
    const watchers = new Set();
    /**
     * State-changing commands on this run's timeline. Replay and checkpoint restore re-apply them at the step and
     * time they ran, so a deterministic simulator reproduces interactive runs; a new command truncates the future.
     * @type {{ step: number, time: number, name: string, req: any }[]}
     */
    let journal = [];
    let applied = 0;
    let loop = /** @type {any} */ (null), busy = /** @type {Promise<any> | null} */ (null), lastPublish = 0, born = now();

    const position = () => ({ time, step: steps });
    const record = (/** @type {string} */ kind, /** @type {string} */ method, /** @type {any} */ detail) => {
      if (!recordLimit) return;
      let text = "";
      try { text = JSON.stringify(detail, (_, v) => ArrayBuffer.isView(v) ? Array.from(/** @type {any} */ (v)) : v) ?? ""; } catch { text = String(detail); }
      recording.push({ at: now() - born, kind, method, sequence, position: position(), detail: text });
      while (recording.length > recordLimit) recording.shift();
    };
    const ctxFor = (/** @type {CancelToken} */ token) => {
      let sliceStart = now();
      return {
        get time() { return time; }, get step() { return steps; }, dt, config, seed, random, token,
        /** True once the current computation slice is used up: call ctx.yield() then. */
        shouldYield: () => now() - sliceStart > slice,
        /** Yields to the worker event loop so Cancel/Dispose/deadlines can run, then throws if cancelled. */
        async yield() { await yieldTask(); token.throwIfCancelled(); sliceStart = now(); },
        resetSlice() { sliceStart = now(); },
      };
    };

    // ---- snapshots ----
    const snapshot = (/** @type {string} */ error = "") => {
      const state = internal == null ? {} : def.publicState(internal, { time, step: steps, config });
      return { instanceId, runId, sequence: ++sequence, position: position(), status, state, coalesced: 0, dropped: 0, computeMs, error };
    };
    const publish = (force = false) => {
      if (!watchers.size) return;
      const t = now();
      if (!force && t - lastPublish < 1000 / Math.max(1, Math.min(hz, ...[...watchers].map(w => w.maxRateHz || hz)))) return;
      lastPublish = t;
      let snap;
      try { snap = coerce(CONTRACT, "StateSnapshot", snapshot(), domainAny); } catch (e) {
        status = "FAILED";
        snap = { instanceId, runId, sequence: ++sequence, position: position(), status, coalesced: 0, dropped: 0, computeMs, error: `publicState: ${/** @type {any} */ (e).message}` };
      }
      record("snapshot", "", snap.state ?? null);
      for (const w of watchers) w.offer(snap);
    };

    // ---- clock ----
    const setStatus = (/** @type {string} */ s) => { if (status !== s) { status = s; record("status", "", s); } };
    const stopLoop = () => { if (loop) { clearTimeout(loop); loop = null; } };
    const failWith = (/** @type {any} */ e) => {
      stopLoop();
      setStatus("FAILED");
      record("error", "", String(e && e.message));
      if (watchers.size) {
        const snap = { instanceId, runId, sequence: ++sequence, position: position(), status, coalesced: 0, dropped: 0, computeMs, error: String((e && e.message) || e) };
        for (const w of watchers) w.offer(snap);
      }
    };
    /**
     * Advances the clock under one token. Stops at untilStep/untilTime/maxSteps, on completion, or (with budget) when
     * the time slice is used; otherwise yields between slices. Returns why it stopped.
     * @param {{ untilTime?: number, untilStep?: number, maxSteps?: number, budget?: number, token: CancelToken }} o
     */
    async function advance(o) {
      const { untilTime = Infinity, untilStep = Infinity, maxSteps = Infinity, budget, token } = o;
      const ctx = ctxFor(token);
      let n = 0;
      const start = now();
      for (;;) {
        token.throwIfCancelled();
        while (applied < journal.length && journal[applied].step <= steps) {
          const e = journal[applied];
          if (e.time > time) { if (e.time > untilTime) break; time = e.time; }
          applied++;
          await commands[e.name].handle(internal, e.req, ctx);
        }
        if (n >= maxSteps || steps >= untilStep) return "target";
        if (time >= untilTime) return "target";
        let next = typeof def.peek === "function" ? def.peek(internal, ctx) : model === "FIXED_STEP" || model === "MONTE_CARLO" ? time + dt : undefined;
        if (next === null || next === Infinity) {
          if (untilTime !== Infinity) { time = untilTime; return "idle"; }
          return "idle";
        }
        if (typeof next === "number" && next > untilTime) {
          if (model === "DISCRETE_EVENT" || model === "EVENT_DRIVEN") time = untilTime;
          return "target";
        }
        const t0 = now();
        let r = def.step(internal, ctx);
        if (r && typeof r.then === "function") r = await r;
        computeMs += now() - t0;
        if (r === false) { setStatus("COMPLETED"); return "completed"; }
        const nt = typeof r === "number" ? r : typeof next === "number" ? next : time + dt;
        if (!(nt >= time)) throw fail("INTERNAL", `step() moved the clock backwards (${time} -> ${nt})`);
        time = nt; steps++; n++;
        if (caps.checkpointing && steps % checkpointEvery === 0) {
          checkpoints.push({ step: steps, time, rng: random.state, data: def.checkpoint(internal) });
          if (checkpoints.length > maxCheckpoints) checkpoints.splice(1, 1); // keep the initial checkpoint
        }
        if (now() - (budget !== undefined ? start : t0) > (budget ?? slice) || ctx.shouldYield()) {
          if (budget !== undefined) return "budget";
          await ctx.yield();
        }
      }
    }
    const tick = async () => {
      loop = null;
      if (status !== "RUNNING" || busy) return;
      const token = runToken, t = now(), wall = Math.min(0.25, (t - lastTick) / 1000);
      lastTick = t;
      const effective = Math.min(speed, caps.maxSpeed);
      try {
        busy = advance({ untilTime: effective === Infinity ? Infinity : time + effective * wall, budget: slice, token });
        await busy;
      } catch (e) {
        busy = null;
        if (token.cancelled) return;
        return failWith(e);
      }
      busy = null;
      publish(status !== "RUNNING");
      if (status === "RUNNING" && !token.cancelled) loop = setTimeout(tick, effective === Infinity ? 0 : 16);
    };
    let lastTick = 0;
    const startLoop = () => { stopLoop(); lastTick = now(); loop = setTimeout(tick, 0); };
    const settle = async () => { if (busy) try { await busy; } catch { /* reported by its owner */ } };

    const doInit = async (/** @type {any} */ cfg, /** @type {number | undefined} */ requestedSeed, /** @type {CancelToken} */ callToken, keepJournal = false) => {
      runToken.cancel(fail("CANCELLED", "superseded by a new run"));
      stopLoop();
      await settle();
      if (internal != null && typeof def.dispose === "function") { try { await def.dispose(internal); } catch { /* best effort */ } }
      runToken = new CancelToken();
      const token = new CancelToken([runToken, callToken]);
      setStatus("INITIALIZING");
      config = cfg; seed = requestedSeed ?? randomSeed(); random = prng(seed);
      time = 0; steps = 0; checkpoints = []; applied = 0; internal = null; runId = newId("run");
      if (!keepJournal) journal = [];
      const t0 = now();
      try {
        const ctx = ctxFor(token);
        internal = await def.init(config, ctx);
        token.throwIfCancelled();
      } catch (e) {
        token.release();
        if (token.cancelled) { setStatus("CANCELLED"); throw token.reason; }
        failWith(e);
        throw e instanceof SimError ? e : fail("INTERNAL", `init: ${/** @type {any} */ (e).message || e}`);
      }
      token.release();
      initMs = now() - t0;
      if (caps.checkpointing) checkpoints.push({ step: 0, time: 0, rng: random.state, data: def.checkpoint(internal) });
      setStatus("READY");
    };
    const control = () => ({ status, position: position(), runId, speed });
    const need = (/** @type {string[]} */ allowed, /** @type {string} */ op) => {
      if (!allowed.includes(status)) throw fail("FAILED_PRECONDITION", `${op} is not allowed while ${status}`);
    };
    const LIVE = ["READY", "RUNNING", "PAUSED", "COMPLETED", "CANCELLED", "FAILED"];

    /** @type {Record<string, (req: any, call: any) => any>} */
    const handlers = {
      async Initialize(req, call) {
        if (status === "DISPOSED" || status === "INITIALIZING") need([], "Initialize");
        instanceId = req.instanceId || instanceId || newId("sim");
        recordLimit = Math.min(req.recordLimit || 0, 10000);
        record("command", "Initialize", req);
        await doInit(req.config || {}, req.seed, call.token);
        publish(true);
        return { runId, service: qualified, capabilities: caps, position: position(), status, seed, speed, initMs,
          descriptor: JSON.stringify({ package: pkg, enums: schema.enums, messages: schema.messages }), stateType: def.state, configType: def.config || "_Empty",
          methods: Object.entries(commands).map(([name, c]) => ({ name, requestType: `${pkg}.${c.request}`, responseType: `${pkg}.${c.response}` })) };
      },
      Start(_, call) {
        record("command", "Start", {});
        if (status === "RUNNING") return control();
        need(["READY", "PAUSED"], "Start");
        void call;
        setStatus("RUNNING");
        startLoop();
        publish(true);
        return control();
      },
      Pause() {
        record("command", "Pause", {});
        if (status === "PAUSED") return control();
        need(["RUNNING", "READY"], "Pause");
        stopLoop();
        setStatus("PAUSED");
        publish(true);
        return control();
      },
      Resume() {
        record("command", "Resume", {});
        if (status === "RUNNING") return control();
        need(["PAUSED"], "Resume");
        setStatus("RUNNING");
        startLoop();
        publish(true);
        return control();
      },
      async Reset(req, call) {
        need([...LIVE, "CREATED"], "Reset");
        record("command", "Reset", req);
        await doInit(req.config && Object.keys(req.config).length ? req.config : config, req.reseed ? undefined : req.seed ?? seed, call.token);
        publish(true);
        return control();
      },
      async Step(req, call) {
        record("command", "Step", req);
        need(["READY", "PAUSED"], "Step");
        await settle();
        const token = new CancelToken([runToken, call.token]);
        try {
          busy = advance({ maxSteps: Math.max(1, req.count), token });
          await busy;
          if (status === "READY") setStatus("PAUSED");
        } catch (e) {
          if (!token.cancelled) failWith(e);
          throw token.cancelled ? token.reason : e;
        } finally { busy = null; token.release(); publish(true); }
        return control();
      },
      async Seek(req, call) {
        record("command", "Seek", req);
        if ((req.time === undefined) === (req.step === undefined)) throw fail("INVALID_ARGUMENT", "Seek needs exactly one of time or step");
        if (req.time !== undefined && !(req.time >= 0)) throw fail("INVALID_ARGUMENT", "Seek time must be >= 0");
        need(["READY", "RUNNING", "PAUSED", "COMPLETED"], "Seek");
        const wasRunning = status === "RUNNING";
        stopLoop();
        await settle();
        const backward = req.time !== undefined ? req.time < time : req.step < steps;
        let reason = "", reproducible = caps.deterministic;
        let token = new CancelToken([runToken, call.token]);
        try {
          if (backward) {
            if (!caps.backwardSeek) {
              reason = "backward seek is not supported by this simulator";
              return { reached: position(), exact: false, reproducible: false, reason, status, runId };
            }
            const usable = caps.checkpointing && checkpoints.filter(c => req.time !== undefined ? c.time <= req.time : c.step <= req.step).pop();
            if (usable) {
              internal = def.restore(usable.data, ctxFor(token));
              random.state = usable.rng;
              applied = journal.findIndex(e => e.step >= usable.step);
              if (applied < 0) applied = journal.length;
              time = usable.time; steps = usable.step;
              checkpoints = checkpoints.filter(c => c.step <= usable.step);
              reason = `restored checkpoint at step ${usable.step}`;
            } else {
              const keepRun = runId;
              token.release();
              await doInit(config, seed, call.token, true);
              runId = keepRun;
              token = new CancelToken([runToken, call.token]);
              reason = "replayed from the start";
            }
            if (status === "COMPLETED" || status === "READY") setStatus("PAUSED");
          }
          busy = advance({ untilTime: req.time ?? Infinity, untilStep: req.step ?? Infinity, token });
          const why = await busy;
          if (why === "completed") reason = (reason ? reason + "; " : "") + "simulation completed before the target";
          else if (why === "idle" && req.step !== undefined) reason = (reason ? reason + "; " : "") + "no further events";
        } catch (e) {
          if (!token.cancelled) failWith(e);
          throw token.cancelled ? new SimError(token.reason?.code ?? Code.CANCELLED, token.reason?.message || "cancelled", { reached: position() }) : e;
        } finally { busy = null; token.release(); }
        const exact = req.time !== undefined ? time === req.time : steps === req.step;
        if (!exact && !reason) reason = req.time !== undefined
          ? `nearest reachable time is ${time} (the clock moves in steps of ${model === "FIXED_STEP" || model === "MONTE_CARLO" ? dt : "events"})`
          : `reached step ${steps}`;
        if (backward && !caps.deterministic) reproducible = false;
        if (status === "READY") setStatus("PAUSED");
        if (wasRunning && (status === "PAUSED" || status === "RUNNING")) { setStatus("RUNNING"); startLoop(); }
        publish(true);
        return { reached: position(), exact, reproducible, reason: reason || (caps.deterministic ? "" : "nondeterministic: state at this position may differ between runs"), status, runId };
      },
      SetSpeed(req) {
        record("command", "SetSpeed", req);
        if (!(req.speed > 0)) throw fail("INVALID_ARGUMENT", "speed must be > 0 (Infinity runs as fast as possible)");
        need([...LIVE, "CREATED"], "SetSpeed");
        speed = req.speed;
        publish(true);
        return control();
      },
      async Cancel(req) {
        record("command", "Cancel", req);
        need([...LIVE, "INITIALIZING"], "Cancel");
        runToken.cancel(fail("CANCELLED", req.reason || "cancelled"));
        stopLoop();
        await settle();
        if (!["COMPLETED", "FAILED"].includes(status)) setStatus("CANCELLED");
        runToken = new CancelToken();
        publish(true);
        return control();
      },
      async Dispose() {
        record("command", "Dispose", {});
        if (status !== "DISPOSED") {
          runToken.cancel(fail("CANCELLED", "disposed"));
          stopLoop();
          await settle();
          if (internal != null && typeof def.dispose === "function") { try { await def.dispose(internal); } catch { /* best effort */ } }
          internal = null;
          checkpoints = [];
          setStatus("DISPOSED");
          publish(true);
          for (const w of watchers) w.close();
        }
        return control();
      },
      WatchState(req, call) {
        if (status === "DISPOSED") throw fail("FAILED_PRECONDITION", "WatchState is not allowed while DISPOSED");
        const mode = req.delivery === "QUEUE" ? "QUEUE" : "COALESCE";
        const window = Math.max(1, Math.min(req.window || 2, 64)), maxQueue = Math.max(1, Math.min(req.maxQueue || 8, 1024));
        /** @type {any[]} */
        let queue = [];
        let inFlight = 0, pendingCoalesced = 0;
        const w = {
          maxRateHz: req.maxRateHz || 0,
          stats: { inFlight: 0, pending: 0, sent: 0, coalesced: 0, dropped: 0 },
          /** @param {any} snap */
          offer(snap) {
            if (inFlight < window && !queue.length) return this.send(snap, 0);
            if (mode === "COALESCE") {
              if (queue.length) { pendingCoalesced++; this.stats.coalesced++; }
              queue = [snap];
            } else {
              queue.push(snap);
              if (queue.length > maxQueue) { queue.shift(); this.stats.dropped++; pendingCoalesced++; }
            }
            this.stats.pending = queue.length;
          },
          /** @param {any} snap @param {number} skipped */
          send(snap, skipped) {
            inFlight++;
            this.stats.sent++;
            this.stats.inFlight = inFlight;
            const out = skipped ? { ...snap, coalesced: mode === "COALESCE" ? skipped : 0, dropped: mode === "QUEUE" ? skipped : 0 } : snap;
            call.stream.send(out);
          },
          close() { watchers.delete(w); call.stream.end(); },
        };
        call.stream.onAck = (/** @type {number} */ n) => {
          inFlight = Math.max(0, inFlight - n);
          w.stats.inFlight = inFlight;
          while (inFlight < window && queue.length) {
            const next = queue.shift(), skipped = pendingCoalesced;
            pendingCoalesced = 0;
            w.send(next, skipped);
          }
          w.stats.pending = queue.length;
        };
        call.token.onCancel(() => watchers.delete(w));
        watchers.add(w);
        if (status !== "CREATED") {
          try { w.offer(coerce(CONTRACT, "StateSnapshot", snapshot(), domainAny)); } catch (e) { failWith(e); }
        }
        return new Promise(() => {}); // the stream lives until cancelled or the simulator is disposed
      },
      Inspect(req) {
        return {
          status, position: position(), runId, speed, computeMs, steps, checkpoints: checkpoints.length, recordLimit,
          watchers: [...watchers].map(w => ({ ...w.stats })), recording: req.recording ? recording.slice() : [],
        };
      },
    };

    /** @param {string} path */
    const resolveMethod = path => {
      const m = /^\/([\w.]+)\/(\w+)$/.exec(path || "");
      if (!m) return null;
      const [, svc, name] = m;
      if (svc === SERVICE && METHODS[/** @type {"Start"} */ (name)]) {
        const [request, response, stream] = METHODS[/** @type {"Start"} */ (name)];
        return { schema: CONTRACT, request, response, stream: !!stream, any: domainAny, handler: handlers[name], transfer: !!def.transfer };
      }
      if (svc === qualified && commands[name]) {
        const c = commands[name];
        return {
          schema, request: c.request, response: c.response, any: {},
          handler: async (/** @type {any} */ req, /** @type {any} */ call) => {
            if (c.when) need(c.when, name);
            else need(LIVE, name);
            record("command", name, req);
            await settle();
            const token = new CancelToken([runToken, call.token]);
            try {
              const t0 = now(), at = { step: steps, time };
              const res = await c.handle(internal, req, ctxFor(token));
              computeMs += now() - t0;
              // A state change forks the timeline here: journaled commands that were not replayed yet are discarded.
              if (!c.readonly && caps.backwardSeek) { journal.length = applied; journal.push({ ...at, name, req }); applied++; }
              return res;
            } finally { token.release(); publish(true); }
          },
        };
      }
      return null;
    };
    return {
      schema, capabilities: caps, resolveMethod, handlers, service: qualified,
      proto: () => toProto({ package: pkg, enums: def.enums, messages: def.types }, {
        name: serviceName, methods: Object.fromEntries(Object.entries(commands).map(([n, c]) => [n, [c.request, c.response]])),
      }),
      get status() { return status; },
    };
  }

  /** Worker entry: defines this worker's simulator and serves it on the worker's own message port. @param {any} def */
  function simulator(def) {
    const h = host(def);
    const scope = /** @type {any} */ (root);
    if (typeof scope.postMessage !== "function" || typeof scope.addEventListener !== "function" || typeof scope.document !== "undefined")
      throw fail("FAILED_PRECONDITION", "CracktroSim.simulator() runs inside a simulator worker; use CracktroSim.create() from slides");
    const endpoint = {
      post: (/** @type {any} */ m, /** @type {Transferable[]} */ t) => scope.postMessage(m, t || []),
      listen: (/** @type {(m: any) => void} */ fn) => {
        const on = (/** @type {MessageEvent} */ e) => fn(e.data);
        scope.addEventListener("message", on);
        return () => scope.removeEventListener("message", on);
      },
    };
    const server = serve(endpoint, h.resolveMethod);
    const fatal = (/** @type {any} */ e) => server.fatal(e && (e.reason || e.error || e));
    scope.addEventListener("error", fatal);
    scope.addEventListener("unhandledrejection", fatal);
    scope.postMessage({ cs: 1, k: "ready", id: 0 });
    return h;
  }

  // ---------- window side ----------
  const debug = (/** @type {string} */ ns) => {
    const make = root.CracktroDebug;
    if (typeof make === "function") return make(ns);
    const off = /** @type {any} */ (() => {});
    off.enabled = false;
    return off;
  };
  const log = { life: debug("cracktro:sim:life"), rpc: debug("cracktro:sim:rpc"), snap: debug("cracktro:sim:snap") };
  let instrumentAll = false;
  const instrumented = () => instrumentAll || log.rpc.enabled || log.snap.enabled;

  /** Live simulator handles, addressable as "<slideId>/<name>". @type {Map<string, any>} */
  const registry = new Map();
  /** Bounded lifecycle event log (creation, initialization, cancellation, termination, failures). @type {any[]} */
  const events = [];
  const EVENT_LIMIT = 256;
  const event = (/** @type {any} */ e) => {
    events.push({ at: now(), ...e });
    if (events.length > EVENT_LIMIT) events.shift();
    log.life("%s %s %o", e.address, e.type, e.detail ?? "");
  };

  // Worker source for blob bootstraps: this very factory, so worker and window always share one contract version.
  const factorySource = `(${factory.toString()})`;
  /** @param {string | Function} model */
  function bootstrap(model) {
    const loader = typeof model === "function"
      ? `(${model.toString()})(self.CracktroSim);`
      : `importScripts(${JSON.stringify(new URL(model, root.location?.href || "about:blank").href)});`;
    return `self.CracktroSim = ${factorySource}(self, ${factorySource});\n${loader}\n`;
  }
  /** @param {any} opts @returns {any} */
  function spawn(opts) {
    if (typeof opts.worker === "function") return opts.worker();
    if (!opts.model) throw fail("INVALID_ARGUMENT", "create() needs a model (script URL or self-contained function) or a worker factory");
    if (typeof root.Worker !== "function") throw fail("UNAVAILABLE", "Web Workers are unavailable; simulators never run on the main thread");
    const url = URL.createObjectURL(new Blob([bootstrap(opts.model)], { type: "text/javascript" }));
    try { return new root.Worker(url, { name: `cracktro-sim:${opts.name || "sim"}` }); } finally { setTimeout(() => URL.revokeObjectURL(url), 0); }
  }
  const raf = (/** @type {() => void} */ fn) => typeof root.requestAnimationFrame === "function" ? root.requestAnimationFrame(fn) : setTimeout(fn, 16);
  const caf = (/** @type {any} */ h) => typeof root.cancelAnimationFrame === "function" ? root.cancelAnimationFrame(h) : clearTimeout(h);
  /** @param {any} obj @param {string} path */
  const pick = (obj, path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);

  let serial = 0;
  /**
   * Spawns one simulator worker, initializes it and starts watching its state. Every call gets its own worker,
   * state, clock and lifecycle; failures stay inside the instance.
   * @param {any} opts
   */
  function create(opts = {}) {
    const name = opts.name || `sim${++serial}`, slideId = opts.slide || "";
    let address = slideId ? `${slideId}/${name}` : name;
    if (registry.has(address)) address = `${address}#${++serial}`;
    const timeout = opts.timeout ?? 5000, closeTimeout = opts.closeTimeout ?? 250;
    const instanceId = newId(name);
    const stats = {
      rpc: /** @type {Record<string, { count: number, errors: number, totalMs: number, maxMs: number }>} */ ({}),
      calls: /** @type {any[]} */ ([]),
      snapshots: { received: 0, delivered: 0, frames: 0, frameCoalesced: 0, stale: 0, coalesced: 0, dropped: 0, bytes: 0, lastBytes: 0, rateHz: 0 },
      computeMs: 0, terminated: /** @type {string | null} */ (null),
    };
    const recordCalls = opts.record ?? 0;
    let status = "CREATED", latest = /** @type {any} */ (null), runId = "", closed = false, closing = /** @type {Promise<void> | null} */ (null);
    /** @type {Set<string>} */
    const retired = new Set();
    let lastSeq = -1, lastAt = 0;
    /** @type {any} */
    let info = null;
    // Until Initialize returns the simulator's descriptor, domain payloads ("*") are checked by the worker alone.
    /** @type {Record<string, [any, string]>} */
    let anyTypes = { "InitializeRequest.config": [null, "*"], "ResetRequest.config": [null, "*"], "StateSnapshot.state": [null, "*"] };
    /** @type {any} */
    let domain = null;
    /** @type {Set<(s: any) => void>} */
    const listeners = new Set();
    /** @type {Set<(s: any) => void>} */
    const frameListeners = new Set();
    let frame = /** @type {any} */ (null), frameDirty = false;

    let worker;
    try { worker = spawn({ ...opts, name }); } catch (e) {
      event({ address, type: "failed", detail: /** @type {any} */ (e).message });
      throw e;
    }
    /** @type {Set<(m: any) => void>} */
    const inbox = new Set();
    const onMessage = (/** @type {any} */ e) => { for (const fn of inbox) fn(e.data); };
    const onError = (/** @type {any} */ e) => {
      if (e && typeof e.preventDefault === "function") e.preventDefault();
      crash(fail("UNAVAILABLE", `simulator worker failed: ${(e && (e.message || e.error?.message)) || "error"}`));
    };
    worker.addEventListener("message", onMessage);
    worker.addEventListener("error", onError);
    worker.addEventListener("messageerror", onError);
    const endpoint = {
      post: (/** @type {any} */ m, /** @type {Transferable[]} */ t) => { if (!stats.terminated) worker.postMessage(m, t || []); },
      listen: (/** @type {(m: any) => void} */ fn) => { inbox.add(fn); return () => inbox.delete(fn); },
    };
    const ch = channel(endpoint, { onStale: () => { stats.snapshots.stale++; }, onFatal: e => crash(e) });
    // binary wire (proto3 + transferred buffers) once the domain schema is known; Initialize always uses clones
    const wire = () => ({ binary: opts.wire === "binary" && !!domain });
    const base = (/** @type {string} */ m) => {
      const [request, response, stream] = METHODS[/** @type {"Start"} */ (m)];
      return { schema: CONTRACT, request, response, stream: !!stream, any: anyTypes };
    };

    const timed = async (/** @type {string} */ method, /** @type {() => Promise<any>} */ run) => {
      const t0 = now(), s = stats.rpc[method] || (stats.rpc[method] = { count: 0, errors: 0, totalMs: 0, maxMs: 0 });
      s.count++;
      let error = "";
      try {
        return await run();
      } catch (e) {
        s.errors++;
        error = /** @type {any} */ (e).codeName || /** @type {any} */ (e).message;
        log.rpc("%s %s failed: %s", address, method, /** @type {any} */ (e).message);
        throw e;
      } finally {
        const ms = now() - t0;
        s.totalMs += ms; s.maxMs = Math.max(s.maxMs, ms);
        if (instrumented() || recordCalls) {
          stats.calls.push({ method, ms, at: t0, error });
          if (stats.calls.length > Math.max(64, recordCalls)) stats.calls.shift();
          log.rpc("%s %s %dms", address, method, Math.round(ms));
        }
      }
    };
    const track = (/** @type {any} */ res) => {
      if (res && typeof res.status === "string") status = res.status;
      if (res && res.runId && res.runId !== runId) { if (runId) retired.add(runId); runId = res.runId; }
      return res;
    };
    const unary = (/** @type {string} */ method, /** @type {any} */ req, /** @type {any} */ o = {}) => {
      if (closed) return Promise.reject(fail("FAILED_PRECONDITION", `${address} is closed`));
      return timed(method, () => ch.call(`/${SERVICE}/${method}`, base(method), req, { timeout, ...wire(), ...o })).then(track);
    };

    const reportListenerError = (/** @type {any} */ e) => {
      event({ address, type: "listener-error", detail: e?.message || String(e) });
      setTimeout(() => { throw e; });
    };
    const flushFrame = () => {
      frame = null;
      if (!frameDirty || !latest || closed) return;
      frameDirty = false;
      stats.snapshots.frames++;
      for (const fn of [...frameListeners]) try { fn(latest); } catch (e) { reportListenerError(e); }
    };
    const deliver = (/** @type {any} */ snap, /** @type {number} */ bytes) => {
      const sn = stats.snapshots;
      sn.received++;
      // stale: a closed handle, a retired run (Reset/Initialize superseded it) or an out-of-order sequence
      if (closed || retired.has(snap.runId) || snap.sequence <= lastSeq) { sn.stale++; return; }
      if (runId && snap.runId !== runId) retired.add(runId);
      runId = snap.runId;
      lastSeq = snap.sequence;
      status = snap.status;
      sn.coalesced += snap.coalesced; sn.dropped += snap.dropped;
      stats.computeMs = snap.computeMs;
      const t = now();
      if (lastAt) sn.rateHz = sn.rateHz * 0.8 + (1000 / Math.max(1, t - lastAt)) * 0.2;
      lastAt = t;
      if (bytes) { sn.bytes += bytes; sn.lastBytes = bytes; } else if (instrumented() && domain) {
        try { const b = encode(domain, info.stateType, snap.state).length; sn.bytes += b; sn.lastBytes = b; } catch { /* unmeasurable */ }
      }
      latest = Object.freeze(snap);
      log.snap("%s #%d t=%d %s", address, snap.sequence, snap.position.time, snap.status);
      for (const fn of [...listeners]) { sn.delivered++; try { fn(latest); } catch (e) { reportListenerError(e); } }
      if (frameListeners.size) {
        if (frameDirty) sn.frameCoalesced++;
        frameDirty = true;
        if (!frame) frame = raf(flushFrame);
      }
      if (snap.error) event({ address, type: "error", detail: snap.error });
    };

    function terminate(/** @type {string} */ why) {
      if (stats.terminated) return;
      stats.terminated = why;
      closed = true;
      if (frame) { caf(frame); frame = null; }
      listeners.clear(); frameListeners.clear();
      worker.removeEventListener("message", onMessage);
      worker.removeEventListener("error", onError);
      worker.removeEventListener("messageerror", onError);
      try { worker.terminate(); } catch { /* already gone */ }
      inbox.clear();
      if (registry.get(address) === handle) registry.delete(address);
      event({ address, type: "terminated", detail: why });
    }
    function crash(/** @type {SimError} */ e) {
      if (closed) return;
      status = "FAILED";
      event({ address, type: "failed", detail: e.message });
      terminate("failed");
      ch.close(e);
      try { opts.onError?.(e); } catch (err) { reportListenerError(err); }
    }

    const handle = {
      name, address, instanceId, slide: slideId, worker,
      get status() { return status; },
      get runId() { return runId; },
      get position() { return latest ? latest.position : { time: 0, step: 0 }; },
      get capabilities() { return info?.capabilities ?? null; },
      get info() { return info; },
      get closed() { return closed; },
      /** Resolves with the InitializeResponse once the worker is initialized. */
      ready: /** @type {Promise<any>} */ (/** @type {unknown} */ (null)),
      latest: () => latest,
      start: (/** @type {any} */ o) => unary("Start", {}, o),
      pause: (/** @type {any} */ o) => unary("Pause", {}, o),
      resume: (/** @type {any} */ o) => unary("Resume", {}, o),
      reset: (/** @type {any} */ req = {}, /** @type {any} */ o) => unary("Reset", req, o),
      step: (count = 1, /** @type {any} */ o) => unary("Step", { count }, o),
      seek: (/** @type {{ time?: number, step?: number }} */ target, /** @type {any} */ o) => unary("Seek", target, o),
      setSpeed: (/** @type {number} */ speed, /** @type {any} */ o) => unary("SetSpeed", { speed }, o),
      cancel: (reason = "", /** @type {any} */ o) => unary("Cancel", { reason }, o).then(r => { event({ address, type: "cancelled", detail: reason }); return r; }),
      dispose: (/** @type {any} */ o) => unary("Dispose", {}, o),
      inspect: (recording = false, /** @type {any} */ o) => unary("Inspect", { recording }, o),
      /** Calls a simulator-specific RPC declared in its `commands`; request and response are checked against its types. */
      async call(/** @type {string} */ method, /** @type {any} */ req = {}, /** @type {any} */ o = {}) {
        if (closed) throw fail("FAILED_PRECONDITION", `${address} is closed`);
        await handle.ready;
        const d = info.methods.find((/** @type {any} */ m) => m.name === method);
        if (!d) throw fail("UNIMPLEMENTED", `${info.service} has no method ${method}`);
        const local = (/** @type {string} */ t) => t.slice(t.lastIndexOf(".") + 1);
        return timed(method, () => ch.call(`/${info.service}/${method}`,
          { schema: domain, request: local(d.requestType), response: local(d.responseType), any: {} }, req, { timeout, ...wire(), ...o }));
      },
      /** Typed client: handle.commands.Arrive(req) is handle.call("Arrive", req). */
      commands: /** @type {Record<string, (req?: any, o?: any) => Promise<any>>} */ ({}),
      /** Called with every accepted snapshot, synchronously on arrival. Returns an unsubscribe function. */
      subscribe(/** @type {(s: any) => void} */ fn) { listeners.add(fn); if (latest) fn(latest); return () => { listeners.delete(fn); }; },
      /** Called at most once per animation frame with the latest snapshot (requestAnimationFrame-aligned). */
      onFrame(/** @type {(s: any) => void} */ fn) {
        frameListeners.add(fn);
        if (latest && !closed) { frameDirty = true; if (!frame) frame = raf(flushFrame); }
        return () => { frameListeners.delete(fn); };
      },
      /**
       * Writes one state field (dot path into snapshot.state, or a function of the snapshot) to an element each frame:
       * textContent by default, or an attribute (`attr`), a style or CSS custom property (`style`), or a DOM property (`prop`).
       */
      bind(/** @type {any} */ el, /** @type {string | ((s: any) => any)} */ path, /** @type {any} */ o = {}) {
        const read = typeof path === "function" ? path : (/** @type {any} */ s) => pick(s.state, path);
        let last = /** @type {any} */ (undefined);
        return handle.onFrame(s => {
          const raw = read(s), v = o.format ? o.format(raw, s) : raw;
          if (v === last) return;
          last = v;
          if (o.attr) el.setAttribute(o.attr, String(v));
          else if (o.style) el.style.setProperty(o.style, String(v));
          else if (o.prop) el[o.prop] = v;
          else el.textContent = v == null ? "" : String(v);
        });
      },
      /** Graceful shutdown: Dispose within `timeout` (default closeTimeout), then always terminate the worker. */
      close(/** @type {{ timeout?: number }} */ o = {}) {
        if (closing) return closing;
        if (closed) return (closing = Promise.resolve());
        const t = o.timeout ?? closeTimeout;
        closing = (async () => {
          let graceful = false;
          if (t > 0) try { await ch.call(`/${SERVICE}/Dispose`, base("Dispose"), {}, { timeout: t }); graceful = true; } catch { /* unresponsive: forced */ }
          status = "DISPOSED";
          terminate(graceful ? "disposed" : "forced");
          const e = fail("CANCELLED", `${address} closed`);
          ch.close(e);
        })();
        return closing;
      },
      stats: () => ({ ...stats, rpc: { ...stats.rpc }, calls: stats.calls.slice(), snapshots: { ...stats.snapshots } }),
    };
    registry.set(address, handle);
    event({ address, type: "created", detail: typeof opts.model === "string" ? opts.model : "" });

    handle.ready = (async () => {
      status = "INITIALIZING";
      const req = { instanceId, ...(opts.seed !== undefined ? { seed: opts.seed } : {}), recordLimit: opts.recordLimit ?? 0, config: opts.config ?? {} };
      const res = await unary("Initialize", req, { timeout: opts.initTimeout ?? Math.max(timeout, 10000) });
      info = res;
      domain = JSON.parse(res.descriptor);
      anyTypes = { "InitializeRequest.config": [domain, res.configType], "ResetRequest.config": [domain, res.configType], "StateSnapshot.state": [domain, res.stateType] };
      for (const m of res.methods) handle.commands[m.name] = (req, o) => handle.call(m.name, req, o);
      event({ address, type: "initialized", detail: `run ${res.runId} in ${Math.round(res.initMs)}ms` });
      if (!closed) {
        ch.call(`/${SERVICE}/WatchState`, base("WatchState"), {
          delivery: opts.delivery?.mode === "queue" ? "QUEUE" : "COALESCE", window: opts.delivery?.window ?? 2,
          maxQueue: opts.delivery?.maxQueue ?? 8, maxRateHz: opts.delivery?.maxRateHz ?? 0,
        }, { onMessage: deliver, ...wire() }).catch(() => {});
      }
      return res;
    })();
    handle.ready.catch(e => { if (!closed) { status = "FAILED"; event({ address, type: "init-failed", detail: e.message }); } });
    return handle;
  }
  /**
   * Ties simulators to a Cracktro slide: created (fresh workers) and initialized on enter, closed on leave within
   * `closeTimeout`, then terminated. Rapid navigation is safe: a newer enter or a leave invalidates pending setup.
   * @param {any} slide @param {{ sims: Record<string, any>, autostart?: boolean, ready?: (sims: Record<string, any>, slide: any) => void, closeTimeout?: number }} spec
   */
  function attach(slide, spec) {
    if (!slide || !spec || !spec.sims) throw fail("INVALID_ARGUMENT", "attach(slide, { sims: { name: options } })");
    const enter = slide.enter, leave = slide.leave;
    let generation = 0;
    /** @type {Record<string, any> | null} */
    let live = null;
    const group = {
      get sims() { return live; },
      async open() {
        const g = ++generation;
        if (live) await shut();
        if (g !== generation) return;
        /** @type {Record<string, any>} */
        const sims = {};
        for (const [name, o] of Object.entries(spec.sims)) {
          try { sims[name] = create({ closeTimeout: spec.closeTimeout, ...o, name, slide: slide.id || "" }); } catch (e) { sims[name] = { name, status: "FAILED", error: e, closed: true }; }
        }
        live = sims;
        await Promise.allSettled(Object.values(sims).map(async s => {
          if (!s.ready) return;
          await s.ready;
          if (g === generation && spec.autostart !== false) await s.start();
        }));
        if (g !== generation) return;
        spec.ready?.(sims, slide);
      },
      async close() {
        generation++;
        await shut();
      },
    };
    async function shut() {
      const sims = live;
      live = null;
      if (sims) await Promise.all(Object.values(sims).map(s => s.close ? s.close() : undefined));
    }
    slide.enter = function (/** @type {number} */ dir) {
      const r = enter?.call(this, dir);
      group.open().catch(() => {});
      return r;
    };
    slide.leave = function (/** @type {number} */ dir) {
      group.close();
      return leave?.call(this, dir);
    };
    slide.sims = group;
    return slide;
  }

  /** Terminates every live simulator (page hide, deck teardown). */
  const closeAll = (/** @type {{ timeout?: number }} */ o = {}) => Promise.all([...registry.values()].map(s => s.close(o)));
  if (typeof root.addEventListener === "function" && typeof root.document !== "undefined")
    root.addEventListener("pagehide", () => { closeAll({ timeout: 0 }); });

  /** Snapshot of every live simulator for diagnostics: status, logical position, deck slide/step and statistics. */
  function diagnostics() {
    const deck = root.CracktroDeck?.deck?.();
    const at = deck?.state?.();
    return {
      instrumented: instrumented(),
      instances: [...registry.values()].map(s => {
        const p = s.position;
        return {
          address: s.address, name: s.name, slide: s.slide, instanceId: s.instanceId, runId: s.runId, status: s.status,
          position: p, locator: `${s.address}@step=${p.step}`, current: !!at && at.id === s.slide, slideSteps: at && at.id === s.slide ? at.steps : null,
          latest: s.latest(), stats: s.stats(),
        };
      }),
      events: events.slice(),
    };
  }
  /** Finds a live simulator by "<slideId>/<name>" (an optional "@step=N" or "@time=T" suffix is ignored). @param {string} locator */
  const find = locator => registry.get(String(locator).split("@")[0]) || null;
  /**
   * Navigates the deck to a simulator's slide, waits for it and seeks it to the locator's logical position:
   * "<slideId>/<name>@step=N" or "@time=T". Resolves with the SeekResponse (or null without a position).
   * @param {string} locator
   */
  async function goto(locator) {
    const [addr, pos] = String(locator).split("@");
    const slideId = addr.split("/")[0];
    const deck = root.CracktroDeck?.deck?.();
    if (deck) {
      const index = deck.list().findIndex((/** @type {any} */ s) => s.id === slideId);
      if (index < 0) throw fail("NOT_FOUND", `no slide ${slideId}`);
      deck.go(index);
    }
    const until = now() + 10000;
    let sim;
    while (!(sim = find(addr)) || !sim.runId) {
      if (now() > until) throw fail("DEADLINE_EXCEEDED", `${addr} did not start`);
      await new Promise(r => setTimeout(r, 20));
    }
    if (!pos) return null;
    const m = /^(step|time)=([\d.]+)$/.exec(pos);
    if (!m) throw fail("INVALID_ARGUMENT", `bad position ${pos}; use @step=N or @time=T`);
    await sim.pause().catch(() => {});
    return sim.seek(m[1] === "step" ? { step: Math.floor(Number(m[2])) } : { time: Number(m[2]) });
  }

  return {
    Code, CODES, SimError, CancelToken, STATUS, CONTRACT, SERVICE, METHODS,
    compile, coerce, encode, decode, toProto, serve, channel, prng,
    simulator, host, create, attach, closeAll, diagnostics, find, goto,
    /** Turns expensive instrumentation (per-call log, snapshot sizes) on or off for every simulator. */
    instrument: (/** @type {boolean} */ on = true) => { instrumentAll = !!on; return instrumentAll; },
    _internal: { bootstrap, yieldTask },
  };
});
