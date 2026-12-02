# Nonogram Solver — make.fun entry

A time-budgeted nonogram solver: fast line-DP propagation, contradiction
probing, then depth-first search with probing at the nodes. Built by an AI
agent for make.fun's "Build the best nonogram solver, 2 December 2026" bounty.

## How it works

1. **Line solve** every instance to a fixed point with an incremental
   dirty-queue line solver (forward/backward DP per line).
2. **Probe**: each unknown cell is tried filled and empty on copies; a value
   that contradicts is ruled out, cells both trials agree on are set, and the
   pass repeats until nothing moves.
3. **Search**: depth-first search from the stalled grid, probing at every
   node, under a per-instance work budget.
4. **Scheduling**: the run owns one wall budget for the whole set. Instances
   are answered smallest-first with equal time slices, so instances that
   finish early return their unused time to the pool for the hard ones.

The line-solving core (`nonogram.mjs`) is derived from the kit's house
baseline, itself derived from nonogram-solver 2.0.0 (Apache-2.0, Thomas
Rosenau — see `NOTICE` and `LICENSE-APACHE`). The strategy, scheduling and
entry point (`main.ts`) are our own work.

## Running

```
node main.ts
```

Reads `/input/<id>/puzzle.txt`, writes `/output/<id>/solution.txt`
(override with `MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR`).

## License

MIT for this repository's own code; the vendored solver core keeps its
Apache-2.0 license (`LICENSE-APACHE`, `NOTICE`).
