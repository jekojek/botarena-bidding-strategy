// Local proof: run main.ts twice on generated inputs and validate every
// answer against the duel rules, checking the two runs are byte-identical.
// Usage: node test/local-check.mjs
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// Deterministic pseudo-random generator (fixed seed) for test moments only.
let state = 0x2f6e2b1;
function rnd(mod) {
  state = (state * 1103515245 + 12345) % 2147483648;
  return state % mod;
}

const cases = new Map();

// Every size x ceiling x capacity combination (the sweep shape), both seats.
{
  const rows = [];
  for (let size = 1; size <= 5; size++)
    for (let ceiling = 8; ceiling <= 28; ceiling++)
      for (let capacity = 0; capacity <= 24; capacity++)
        rows.push([1 + rnd(30), size, ceiling, capacity, 1 + rnd(2)]);
  cases.set("sweep", rows);
}

// Boundary moments: ceilings at/around cost, capacities at/around size.
{
  const rows = [];
  for (let size = 1; size <= 5; size++)
    for (const ceiling of [3 * size - 1, 3 * size, 3 * size + 1, 3 * size + 2, 8, 28])
      for (const capacity of [0, size - 1, size, size + 1, 24])
        for (const seat of [1, 2])
          if (ceiling >= 8 && ceiling <= 28 && capacity >= 0)
            rows.push([30, size, ceiling, capacity, seat]);
  cases.set("edges", rows);
}

// No-valid-bid moments and a single moment with exactly one valid bid.
{
  const rows = [];
  for (let i = 0; i < 1200; i++) {
    const size = 1 + rnd(5);
    const kind = i % 3;
    if (kind === 0) {
      const big = 3 + rnd(3); // ceiling at or below cost needs size >= 3 (ceiling >= 8)
      rows.push([1 + rnd(30), big, Math.max(8, 3 * big - rnd(3)), 24, 1 + rnd(2)]);
    }
    else if (kind === 1) rows.push([1 + rnd(30), size, 28, Math.max(0, size - 1 - rnd(3)), 1 + rnd(2)]);
    else rows.push([1 + rnd(30), size, 8, 0, 1 + rnd(2)]);
  }
  cases.set("no-valid-bid", rows);
  cases.set("one-moment", [[17, 3, 10, 3, 2]]);
}

// Whole duels in order, seats swapped, capacity tracked as the arena would.
{
  const rows = [];
  for (let duel = 0; duel < 100; duel++) {
    const orders = Array.from({ length: 30 }, () => [1 + rnd(5), 8 + rnd(21)]);
    for (const seat of [1, 2]) {
      let capacity = 24;
      orders.forEach(([size, ceiling], idx) => {
        rows.push([idx + 1, size, ceiling, capacity, seat]);
        if (size <= capacity && ceiling > 3 * size && rnd(2) === 0) capacity -= size;
      });
    }
  }
  cases.set("duels", rows);
}

let failures = 0;
for (const [name, rows] of cases) {
  const input = `${rows.length}\n` + rows.map((r) => r.join(" ")).join("\n") + "\n";
  const outputs = [];
  for (let run = 0; run < 2; run++) {
    const dir = mkdtempSync(join(tmpdir(), "botarena-"));
    const inDir = join(dir, "in");
    const outDir = join(dir, "out");
    execFileSync("mkdir", ["-p", inDir, outDir]);
    writeFileSync(join(inDir, "case.in"), input);
    execFileSync(process.execPath, [join(root, "main.ts")], {
      env: { ...process.env, MAKEFUN_INPUT_DIR: inDir, MAKEFUN_OUTPUT_DIR: outDir },
    });
    outputs.push(readFileSync(join(outDir, "case.out")));
  }
  const identical = outputs[0].equals(outputs[1]);
  const answers = outputs[0].toString("utf8").trimEnd().split("\n");
  let bids = 0;
  let invalid = 0;
  rows.forEach(([, size, ceiling, capacity], i) => {
    const a = answers[i];
    if (a === "pass") {
      if (size <= capacity && ceiling > 3 * size) {
        // Passing where a bid exists is legal, but this bot bids whenever
        // it can, so count it as a failure of the intended strategy.
        invalid++;
      }
      return;
    }
    bids++;
    const bid = Number(a);
    if (!/^[1-9][0-9]*$/.test(a) || bid <= 3 * size || bid > ceiling || size > capacity) invalid++;
  });
  const ok =
    identical && answers.length === rows.length && invalid === 0 &&
    (name === "no-valid-bid" ? bids === 0 : bids > 0);
  if (!ok) failures++;
  console.log(
    `${name}: moments=${rows.length} bids=${bids} passes=${rows.length - bids} ` +
      `invalid=${invalid} byte-identical=${identical} ${ok ? "OK" : "FAIL"}`,
  );
}
process.exit(failures === 0 ? 0 : 1);
