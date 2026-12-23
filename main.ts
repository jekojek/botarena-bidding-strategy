// BotArena bidding strategy — short note
//
// For each moment "order size ceiling capacity seat" this bot either passes
// or bids a whole number of points. It passes exactly when no valid bid
// exists: the order is larger than the capacity left, or the ceiling is not
// above the delivery cost of 3 points per capacity unit (so even the lowest
// legal bid, cost + 1, would break the ceiling).
//
// Otherwise it always bids. The bid starts at cost + 1 and adds a share of
// the headroom up to the ceiling. That share is a fixed integer percentage
// chosen from the moment alone, so the strategy is fully deterministic:
//   - early orders ask for more of the headroom (capacity is worth saving
//     for later orders), late orders ask for less (unused capacity is
//     worthless once the duel ends);
//   - when the capacity left barely covers this order, the share rises,
//     because winning would leave almost nothing for the orders after it;
//     when capacity is plentiful, the share falls to compete harder;
//   - a large order (size 4-5) asks a little more, since it spends a big
//     chunk of the 24 capacity units in one win;
//   - seat 1 asks a little more because it wins equal bids, while seat 2
//     asks a little less because it must undercut to win a tie.
// The percentage is clamped to 5..60 and the result is clamped into
// [cost + 1, ceiling], so every bid is valid by construction. No randomness,
// no clock, no state between lines: the same input always writes the same
// bytes.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const COST_PER_UNIT = 3;

function decide(order: number, size: number, ceiling: number, capacity: number, seat: number): string {
  const lowestValid = COST_PER_UNIT * size + 1;
  if (size > capacity || lowestValid > ceiling) return "pass";

  // Share of the headroom (ceiling - lowestValid) to ask for, in percent.
  let pct: number;
  if (order <= 10) pct = 35;
  else if (order <= 20) pct = 25;
  else if (order <= 26) pct = 16;
  else pct = 10;

  if (capacity <= size + 2) pct += 15;
  else if (capacity >= 15) pct -= 5;

  if (size >= 4) pct += 5;
  if (seat === 1) pct += 5;
  else pct -= 5;

  if (pct < 5) pct = 5;
  if (pct > 60) pct = 60;

  const headroom = ceiling - lowestValid;
  let bid = lowestValid + Math.floor((headroom * pct) / 100);
  if (bid < lowestValid) bid = lowestValid;
  if (bid > ceiling) bid = ceiling;
  return String(bid);
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const inputName = readdirSync(inputDir).find((name) => name.endsWith(".in"));
if (!inputName) throw new Error(`no .in file in ${inputDir}`);

const lines = readFileSync(join(inputDir, inputName), "utf8").split("\n");
const n = Number(lines[0]);
const answers: string[] = [];
for (let i = 1; i <= n; i++) {
  const [order, size, ceiling, capacity, seat] = lines[i].split(" ").map(Number);
  answers.push(decide(order, size, ceiling, capacity, seat));
}

const outputName = inputName.slice(0, -".in".length) + ".out";
writeFileSync(join(outputDir, outputName), answers.join("\n") + "\n");
