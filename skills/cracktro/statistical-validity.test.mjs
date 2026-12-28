import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

const examples = readFileSync(new URL("./statistical-examples.md", import.meta.url), "utf8");

function table(id) {
  const section = examples.split(`## ${id}:`)[1].split("\n## ")[0];
  return section.split(/\r?\n/).filter(line => line.startsWith("|")).slice(2)
    .map(line => line.split("|").slice(1, -1).map(cell => cell.trim()));
}

test("A: verified pooled improvement reverses within both workloads and at fixed mix", t => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(`CREATE TABLE traffic(period TEXT, workload TEXT, successes INTEGER, total INTEGER,
    PRIMARY KEY(period, workload)) STRICT`);
  const insert = db.prepare("INSERT INTO traffic VALUES (?, ?, ?, ?)");
  const rows = table("A");
  for (const row of rows) insert.run(...row);
  const sql = `SELECT period, sum(successes) AS passed, sum(total) AS runs
    FROM traffic GROUP BY period ORDER BY period DESC`;
  const query = text => db.prepare(text).all().map(({ period, passed, runs }) => [period, passed, runs]);
  const pooled = query(sql);
  assert.deepEqual(pooled, [["Before", 45, 100], ["After", 75, 100]]);
  assert.deepEqual(query(sql.replace("sum(total)", "sum(successes)")), [["Before", 45, 45], ["After", 75, 75]]);
  db.exec("UPDATE traffic SET successes = successes * 2, total = total * 2");
  assert.deepEqual(query(sql), [["Before", 90, 200], ["After", 150, 200]]);
  const rates = period => ["Easy", "Hard"].map(workload => {
    const [, , passed, total] = rows.find(([p, w]) => p === period && w === workload);
    return 100 * passed / total;
  });
  const before = rates("Before"), after = rates("After");
  assert.deepEqual(pooled.map(([, passed, runs]) => 100 * passed / runs), [45, 75]);
  assert.deepEqual(before, [90, 40]);
  assert.deepEqual(after, [80, 30]);
  assert.deepEqual([before, after].map(([easy, hard]) => (easy + hard) / 2), [65, 55]);
  assert.equal((10 * after[0] + 90 * after[1]) / 100, 35);
});

test("B: observed rate rises while survivors decline and the original cohort can go either way", () => {
  const [[, kept, before, after], [, lost, lostBefore, missing]] = table("B");
  assert.equal(missing, "?");
  const n = Number(kept) + Number(lost);
  const original = (Number(before) + Number(lostBefore)) / n;
  assert.deepEqual([original, before / kept, after / kept], [2 / 3, 1, 3 / 4]);
  const possible = Array.from({ length: Number(lost) + 1 }, (_, i) => (Number(after) + i) / n);
  assert.deepEqual(possible, [1 / 2, original, 5 / 6]);
});

test("C: repeating each repository outcome 100 times leaves the sampling spread unchanged", () => {
  const repos = table("C");
  const sizes = repos.map(([, , n]) => Number(n));
  assert.deepEqual(repos.map(([, passed, n]) => passed / n), [1, 1, 0, 0]);
  for (const [counts, naiveSE] of [[sizes.map(() => 1), 0.25], [sizes, 0.025]]) {
    const n = counts.reduce((a, b) => a + b);
    const rates = Array.from({ length: 2 ** repos.length }, (_, mask) => {
      const successes = counts.reduce((sum, count, i) => sum + (mask & (1 << i) ? count : 0), 0);
      return successes / n;
    });
    const variance = rates.reduce((sum, rate) => sum + (rate - 0.5) ** 2, 0) / rates.length;
    assert.equal(Math.sqrt(variance), 0.25);
    assert.equal(Math.sqrt(0.25 / n), naiveSE);
  }
});

test("D: extending the baseline by one week changes the decision before the sign reverses", () => {
  const periods = table("D").map(row => row.map(Number)).sort(([a], [b]) => a - b);
  assert.deepEqual(periods.map(([week]) => week), [0, 1, 2, 3]);
  const [[, now, n], ...weeks] = periods;
  let successes = 0, total = 0;
  const gains = weeks.map(([, passed, runs]) => {
    successes += passed;
    total += runs;
    return 100 * now / n - 100 * successes / total;
  });
  assert.deepEqual(gains, [5, 2, -3]);
  assert.equal(gains.findIndex(gain => gain < 3), 1);
  assert.equal(gains.findIndex(gain => gain < 0), 2);
});

test("E: preferential adoption yields a pooled gap without a within-workload gap", () => {
  const rows = table("E");
  const sum = (cells, column) => cells.reduce((total, row) => total + Number(row[column]), 0);
  for (const [workload, adoption, success] of [["Easy", 20, 90], ["Hard", 80, 40]]) {
    const cells = rows.filter(row => row[1] === workload);
    const adopted = cells.filter(row => row[0] === "Adopted");
    assert.equal(100 * sum(adopted, 3) / sum(cells, 3), adoption);
    assert.deepEqual(cells.map(row => 100 * row[2] / row[3]), [success, success]);
  }
  for (const [policy, pooled] of [["Adopted", 50], ["Not adopted", 80]]) {
    const cells = rows.filter(row => row[0] === policy);
    assert.equal(100 * sum(cells, 2) / sum(cells, 3), pooled);
    assert.equal(50 * cells.reduce((s, row) => s + row[2] / row[3], 0), 65);
  }
});
