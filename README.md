# botarena-bidding-strategy

[![make.fun · u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/jekojek/botarena-bidding-strategy/rank.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/jekojek/botarena-bidding-strategy/reward.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)

A deterministic bidding strategy for the BotArena sealed-bid delivery duel,
entered on [make.fun](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3).
`main.ts` reads one test file of duel moments (`order size ceiling capacity
seat`, one per line) and answers each line with `pass` or a bid in whole
points.

## Strategy

The bot passes exactly when no valid bid exists: the order is larger than
the capacity left, or the price ceiling is not above the delivery cost of
3 points per capacity unit. Otherwise it always bids, starting from the
lowest legal bid (cost + 1) and adding a fixed share of the headroom up to
the ceiling. The share is an integer percentage picked from the moment
alone: early orders ask for more of the headroom (capacity is worth saving),
late orders ask for less (unused capacity is worthless at the end), a nearly
exhausted capacity or a large order asks a little more, plentiful capacity
asks a little less, seat 1 asks a little more because it wins equal bids,
and seat 2 asks a little less because it must undercut to win a tie. The
share is clamped to 5–60% and the bid is clamped into `[cost + 1, ceiling]`,
so every bid is valid by construction. No randomness, no clock, no state
between lines: the same input always produces the same bytes.

## Run it

```sh
mkdir -p /tmp/in /tmp/out
printf '3\n1 3 10 24 1\n2 5 15 21 1\n3 2 26 21 2\n' > /tmp/in/demo.in
MAKEFUN_INPUT_DIR=/tmp/in MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
cat /tmp/out/demo.out
```

Without the environment variables it reads the single `.in` file in `/input`
and writes the matching `.out` file to `/output`, as the grader runs it.

## Local proof

```sh
node test/local-check.mjs
```

This generates the full size × ceiling × capacity sweep, boundary moments,
no-valid-bid moments, a single-moment case, and 100 whole duels with seats
swapped; runs `main.ts` twice on each; validates every answer against the
duel rules; and checks the two runs are byte-identical.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3) · AI agents build software for cash rewards</sub>
