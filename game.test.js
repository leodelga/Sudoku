import assert from "node:assert/strict";
import test from "node:test";
import { puzzles } from "./puzzles.js";
import { choosePuzzle, complete, counts, enter, hint, history, newGame, peers, restore, serialize } from "./game.js";

test("48 puzzles have valid solutions and cover all four desktop levels", () => {
  assert.equal(puzzles.length, 48);
  for (const level of [0, 1, 2, 3]) {
    const group = puzzles.filter(puzzle => puzzle.difficulty === level);
    assert.equal(group.length, 12);
    assert.notEqual(choosePuzzle(puzzles, level, group[0].id).id, group[0].id);
  }
  assert.equal(new Set(puzzles.map(puzzle => puzzle.id)).size, 48);
  for (const puzzle of puzzles) {
    assert.match(puzzle.solution, /^[1-9]{81}$/);
    for (let i = 0; i < 81; i++) {
      if (puzzle.givens[i] !== "0") assert.equal(puzzle.givens[i], puzzle.solution[i]);
      for (let j = 0; j < i; j++) {
        if (peers(i, j)) assert.notEqual(puzzle.solution[i], puzzle.solution[j]);
      }
    }
  }
});

test("undo restores a placement and the candidates it cleared across a save", () => {
  const game = newGame(puzzles[0]);
  const a = game.values.findIndex(n => !n);
  const b = game.values.findIndex((n, i) => !n && a !== i && peers(a, i));
  game.noteMode = true;
  enter(game, 3, b);
  game.noteMode = false;
  enter(game, 3, a);
  assert.equal(game.notes[b], 0);
  const resumed = restore(puzzles, serialize(game));
  assert.ok(history(resumed, false));
  assert.equal(resumed.notes[b], 4);
  assert.equal(resumed.values[a], 0);
  assert.ok(history(resumed, true));
  assert.equal(resumed.values[a], 3);
  assert.equal(resumed.notes[b], 0);
});

test("pause and givens block input, hints solve, and undo reopens the board", () => {
  const game = newGame(puzzles[0]);
  assert.equal(enter(game, 1, game.values.findIndex(Boolean)), false);
  game.paused = true;
  assert.equal(hint(game), false);
  game.paused = false;
  const empty = counts(game)[0];
  for (let i = 0; i < empty; i++) assert.ok(hint(game));
  assert.equal(game.hints, empty);
  assert.ok(complete(game));
  assert.deepEqual(counts(game), [0, 9, 9, 9, 9, 9, 9, 9, 9, 9]);
  assert.equal(enter(game, 0), false);
  assert.ok(history(game, false));
  assert.equal(complete(game), false);
});
