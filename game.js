export const levels = ["Easy", "Normal", "Hard", "Expert"];
export const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const historyLimit = 100;

export function peers(a, b) {
  return Math.floor(a / 9) === Math.floor(b / 9) || a % 9 === b % 9 ||
    (Math.floor(a / 27) === Math.floor(b / 27) &&
      Math.floor(a % 9 / 3) === Math.floor(b % 9 / 3));
}

export function choosePuzzle(bank, difficulty, previousId) {
  const level = bank.filter(puzzle => puzzle.difficulty === difficulty);
  const alternatives = level.filter(puzzle => puzzle.id !== previousId);
  const choices = alternatives.length ? alternatives : level;
  return choices[Math.floor(Math.random() * choices.length)];
}

export function newGame(puzzle) {
  return {
    puzzle, values: Array.from(puzzle.givens, Number), notes: Array(81).fill(0),
    selected: 0, noteMode: false, paused: false, elapsedMs: 0, hints: 0, undo: [], redo: []
  };
}

export function complete(game) {
  return game.values.join("") === game.puzzle.solution;
}

export function counts(game) {
  const counts = Array(10).fill(0);
  for (const value of game.values) counts[value]++;
  return counts;
}

export function enter(game, digit, index = game.selected, force = false) {
  if (!Number.isInteger(digit) || digit < 0 || digit > 9 ||
      game.paused || complete(game) || game.puzzle.givens[index] !== "0") return false;
  const oldValue = game.values[index];
  const oldNotes = game.notes[index];
  const patch = [];
  if (game.noteMode && digit && !force) {
    if (oldValue) return false;
    patch.push([index, 0, oldNotes, 0, oldNotes ^ (1 << (digit - 1))]);
  } else {
    if (oldValue !== digit || oldNotes) patch.push([index, oldValue, oldNotes, digit, 0]);
    // Preserve notes in other cells unless a new placement eliminates them.
    if (digit && oldValue !== digit) {
      const bit = 1 << (digit - 1);
      for (let i = 0; i < 81; i++) {
        if (i !== index && (game.notes[i] & bit) && peers(i, index)) {
          patch.push([i, game.values[i], game.notes[i], game.values[i], game.notes[i] & ~bit]);
        }
      }
    }
  }
  if (!patch.length) return false;
  apply(game, patch, true);
  game.undo.push(patch);
  if (game.undo.length > historyLimit) game.undo.shift();
  game.redo.length = 0;
  return true;
}

function apply(game, patch, forward) {
  for (const [i, oldDigit, oldNotes, digit, notes] of patch) {
    game.values[i] = forward ? digit : oldDigit;
    game.notes[i] = forward ? notes : oldNotes;
  }
}

export function history(game, forward) {
  if (game.paused) return false;
  const source = forward ? game.redo : game.undo;
  const patch = source.pop();
  if (!patch) return false;
  apply(game, patch, forward);
  (forward ? game.undo : game.redo).push(patch);
  game.selected = patch[0][0];
  return true;
}

export function hint(game) {
  if (game.paused || complete(game)) return false;
  const answer = game.puzzle.solution;
  const index = game.values[game.selected] !== Number(answer[game.selected])
    ? game.selected : game.values.findIndex((value, i) => value !== Number(answer[i]));
  if (index < 0 || !enter(game, Number(answer[index]), index, true)) return false;
  game.hints++;
  game.selected = index;
  return true;
}

export function serialize(game) {
  const { puzzle, ...state } = game;
  return JSON.stringify({ version: 1, puzzleId: puzzle.id, ...state });
}

export function restore(bank, json) {
  if (!json) return null;
  const state = JSON.parse(json);
  const puzzle = bank.find(item => item.id === state?.puzzleId);
  const integer = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  const validCell = (i, value, notes) => integer(value, 9) && integer(notes, 511) &&
    (puzzle.givens[i] === "0" || value === Number(puzzle.givens[i])) && (!value || !notes);
  const validHistory = stack => Array.isArray(stack) && stack.length <= historyLimit &&
    stack.every(patch => Array.isArray(patch) && patch.length > 0 && patch.length <= 81 &&
      patch.every(item => Array.isArray(item) && item.length === 5 && integer(item[0], 80) &&
        validCell(item[0], item[1], item[2]) && validCell(item[0], item[3], item[4])));
  if (!puzzle || state.version !== 1 || !integer(state.selected, 80) ||
      !integer(state.elapsedMs, Number.MAX_SAFE_INTEGER) || !integer(state.hints, Number.MAX_SAFE_INTEGER) ||
      typeof state.paused !== "boolean" || typeof state.noteMode !== "boolean" ||
      !Array.isArray(state.values) || state.values.length !== 81 ||
      !Array.isArray(state.notes) || state.notes.length !== 81 ||
      !state.values.every((value, i) => validCell(i, value, state.notes[i])) ||
      !validHistory(state.undo) || !validHistory(state.redo)) throw new Error("Invalid Sudoku save");
  const { version, puzzleId, ...game } = state;
  return { puzzle, ...game };
}

export function clockText(ms) {
  const seconds = Math.floor(ms / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, "0")).join(":");
}
