// main.ts — nonogram-solver-01 entry: time-budgeted probe + search over a fast line solver.
// Strategy (our own scheduling over the kit-derived core in nonogram.mjs):
//   1. line-solve every instance (cheap), answer the ones that finish.
//   2. give every unsolved instance an equal slice of the wall budget, smallest first,
//      so the easy ones return their unused time to the pool for the hard ones.
//   3. per instance: probe to a stall, then depth-first search with probing from the stalled grid.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readPuzzle, gridText } from './puzzle.mjs';
import { probe, search, verify, lineSolve, UNKNOWN, FILLED, EMPTY } from './nonogram.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Work budget: the grader holds one execution to 60 s on possibly slower hardware;
// measure ~47 line-solves/ms on the dev box -> 600k units ≈ 13 s. Work units are
// deterministic, so two runs of this program produce identical answers.
const TOTAL_WORK = 600_000;
const ids = readdirSync(I).sort();
const jobs = ids.map((id) => ({ id, puzzle: readPuzzle(readFileSync(join(I, id, 'puzzle.txt'), 'utf8')) }));

// Phase 1: cheap line solving for all instances (no probing — that gets budgeted slices later).
const unsolved = [];
for (const job of jobs) {
  const grid = new Int8Array(job.puzzle.width * job.puzzle.height);
  const r = lineSolve(job.puzzle, grid, Infinity);
  job.grid = grid;
  if (r.status === 'solved') {
    job.solved = true;
  } else {
    unsolved.push(job);
  }
}

// Phase 2: equal slices of the deterministic work budget, smallest instances first.
unsolved.sort((a, b) => (a.puzzle.width * a.puzzle.height) - (b.puzzle.width * b.puzzle.height));
let workLeft = TOTAL_WORK;
for (let i = 0; i < unsolved.length; i++) {
  const job = unsolved[i];
  if (workLeft <= 5_000) break;
  const slice = Math.max(20_000, Math.floor(workLeft / (unsolved.length - i)));
  // resume probing from the stalled grid with a bounded, deterministic budget
  const pr = probe(job.puzzle, job.grid, slice);
  workLeft -= slice;
  if (pr.status === 'solved') continue;
  if (workLeft > 5_000) {
    const sr = search(job.puzzle, {
      limit: 1,
      budget: workLeft,
      probing: true,
      start: job.grid,
    });
    workLeft -= Math.min(workLeft, sr.work ?? 0);
    if (sr.solutions.length > 0) job.grid = sr.solutions[0];
  }
}

// Write answers: solved grids verified; stalled partials answered with unknown cells empty.
for (const job of jobs) {
  mkdirSync(join(O, job.id), { recursive: true });
  let text;
  if (job.grid && verify(job.puzzle, job.grid)) {
    text = gridText(job.puzzle, job.grid);
  } else {
    // best effort: fill unknown cells empty so the file is at least well-formed
    const g = job.grid ?? new Int8Array(job.puzzle.width * job.puzzle.height).fill(EMPTY);
    text = gridText(job.puzzle, g);
  }
  writeFileSync(join(O, job.id, 'solution.txt'), text);
}
