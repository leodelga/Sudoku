import { choosePuzzle, clockText, complete, counts, digits, enter, hint, history, levels,
  newGame, peers, restore, serialize } from "./game.js";
import { icon } from "./icons.js";
import { puzzles } from "./puzzles.js";

const byId = id => document.getElementById(id);
const board = byId("board");
const dialog = byId("menu");
const levelPicker = byId("levels");
const primary = byId("primary");
const secondary = byId("secondary");
const notice = byId("notice");
const saveKey = `sudoku-oled:v1:${new URL("./", location.href).pathname}`;
const cells = [];
const numberButtons = [];
let game = null;
let menu = "";
let startedAt = null;
let timer = null;

function buttonLabel(button, name, label) {
  button.innerHTML = icon(name);
  button.append(document.createTextNode(label));
}

for (const button of document.querySelectorAll("[data-icon]")) {
  buttonLabel(button, button.dataset.icon, button.textContent);
}
for (let row = 0; row < 9; row++) {
  const rowElement = document.createElement("div");
  rowElement.className = "board-row";
  rowElement.setAttribute("role", "row");
  for (let col = 0; col < 9; col++) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cell";
    button.dataset.cell = row * 9 + col;
    button.setAttribute("role", "gridcell");
    button.tabIndex = -1;
    cells.push(button);
    rowElement.append(button);
  }
  board.append(rowElement);
}
for (const digit of digits) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "digit";
  button.dataset.digit = digit;
  button.textContent = digit;
  button.disabled = true;
  numberButtons.push(button);
  byId("pad").append(button);
}

function notify(message) {
  if (notice.textContent === message) return;
  notice.textContent = message;
  notice.hidden = !message;
}

function elapsed() {
  return (game?.elapsedMs ?? 0) + (startedAt === null ? 0 : Math.round(performance.now() - startedAt));
}

function updateClock() {
  const text = clockText(elapsed());
  const clock = byId("clock");
  if (clock.textContent !== text) clock.textContent = text;
}

function stopClock() {
  clearTimeout(timer);
  timer = null;
  if (startedAt !== null) {
    game.elapsedMs = elapsed();
    startedAt = null;
  }
  updateClock();
}

function scheduleClock() {
  updateClock();
  timer = setTimeout(scheduleClock, 1000 - elapsed() % 1000);
}

function startClock() {
  if (!game || game.paused || menu || document.hidden || complete(game) || startedAt !== null) return;
  startedAt = performance.now();
  scheduleClock();
}

function save() {
  if (!game) return;
  try {
    localStorage.setItem(saveKey, serialize({ ...game, elapsedMs: elapsed() }));
  } catch {
    notify("This browser couldn’t save your progress.");
  }
}

function cellContent(button, digit, notes) {
  const content = `${digit}:${notes}`;
  if (button.dataset.content === content) return;
  button.dataset.content = content;
  if (digit || !notes) {
    button.textContent = digit || "";
    return;
  }
  const marks = document.createElement("span");
  marks.className = "candidates";
  marks.setAttribute("aria-hidden", "true");
  for (const mark of digits) {
    const span = document.createElement("span");
    span.textContent = notes & (1 << (mark - 1)) ? mark : "";
    marks.append(span);
  }
  button.replaceChildren(marks);
}

function render() {
  const solved = Boolean(game && complete(game));
  const locked = !game || Boolean(menu) || game.paused;
  const editable = !locked && !solved;
  board.setAttribute("aria-hidden", String(!game || game.paused));
  if (game) {
    const tally = counts(game);
    const selectedValue = game.values[game.selected];
    byId("difficulty").textContent = levels[game.puzzle.difficulty];
    const hintText = `${game.hints} ${game.hints === 1 ? "hint" : "hints"} used`;
    byId("progress").textContent = `${81 - tally[0]} / 81 filled · ${hintText}`;
    for (const [i, button] of cells.entries()) {
      const value = game.values[i];
      const notes = game.notes[i];
      const given = game.puzzle.givens[i] !== "0";
      const selected = i === game.selected;
      const wrong = Boolean(value && value !== Number(game.puzzle.solution[i]));
      const classes = ["cell"];
      if (given) classes.push("given");
      if (peers(i, game.selected)) classes.push("peer");
      if (selectedValue && value === selectedValue) classes.push("match");
      if (selected) classes.push("selected");
      if (wrong) classes.push("mistake");
      const className = classes.join(" ");
      if (button.className !== className) button.className = className;
      cellContent(button, value, notes);
      const label = [`Row ${Math.floor(i / 9) + 1}, column ${i % 9 + 1}`,
        value || "empty", given && "given", wrong && "mistake",
        notes && `notes ${digits.filter(n => notes & (1 << (n - 1))).join(", ")}`].filter(Boolean).join(", ");
      if (button.getAttribute("aria-label") !== label) button.setAttribute("aria-label", label);
      button.tabIndex = selected && !locked ? 0 : -1;
    }
    for (const digit of digits) {
      const button = numberButtons[digit - 1];
      button.classList.toggle("full", tally[digit] >= 9);
      button.setAttribute("aria-label", `${digit}, ${tally[digit]} on board`);
    }
    buttonLabel(byId("pause"), solved ? "grid" : "pause", solved ? "Menu" : "Pause");
  }
  for (const button of numberButtons) button.disabled = !editable;
  byId("pause").disabled = locked;
  byId("undo").disabled = locked || !game.undo.length;
  byId("redo").disabled = locked || !game.redo.length;
  byId("restart").disabled = locked;
  byId("hint").disabled = !editable;
  byId("erase").disabled = !editable || game.puzzle.givens[game.selected] !== "0" ||
    (!game.values[game.selected] && !game.notes[game.selected]);
  byId("notes").disabled = !editable;
  byId("notes").setAttribute("aria-pressed", String(Boolean(game?.noteMode)));
  updateClock();
}

const menus = {
  welcome: ["grid", "Welcome to Sudoku", "Choose a difficulty to begin.", "play", "Start"],
  paused: ["pause", "Paused", "Resume your game or choose a difficulty to start a new puzzle.", "plus", "Start new", "play", "Resume"],
  restart: ["restart", "Restart this puzzle?", "Your entries, notes, hints and time will reset.", "restart", "Restart", "close", "Cancel"],
  solved: ["check", "Puzzle complete!", "", "plus", "New puzzle", "grid", "View board"],
  new: ["grid", "New puzzle", "Choose a difficulty for your next puzzle.", "play", "Start", "close", "Back"]
};

function showMenu(kind) {
  stopClock();
  menu = kind;
  const [symbol, title, detail, mainIcon, mainLabel, altIcon, altLabel] = menus[kind];
  byId("menu-icon").innerHTML = icon(symbol);
  byId("menu-title").textContent = title;
  byId("menu-detail").textContent = kind === "solved"
    ? `Nicely done.\n${levels[game.puzzle.difficulty]} · ${clockText(elapsed())} · ${game.hints} ${game.hints === 1 ? "hint" : "hints"} used`
    : detail;
  levelPicker.hidden = !["welcome", "paused", "new"].includes(kind);
  if (!levelPicker.hidden) levelPicker.querySelectorAll("input")[game?.puzzle.difficulty ?? 1].checked = true;
  buttonLabel(primary, mainIcon, mainLabel);
  secondary.hidden = !altLabel;
  if (altLabel) buttonLabel(secondary, altIcon, altLabel);
  if (!dialog.open) dialog.showModal();
  render();
  (kind === "paused" ? secondary : primary).focus();
}

function closeMenu() {
  menu = "";
  dialog.close();
  render();
  startClock();
  save();
  cells[game.selected].focus({ preventScroll: true });
}

function pause() {
  if (!game || menu) return;
  if (complete(game)) {
    showMenu("solved");
    return;
  }
  game.paused = true;
  showMenu("paused");
  save();
}

function secondaryAction() {
  if (menu === "welcome") return;
  if (menu === "new") {
    showMenu("solved");
    return;
  }
  if (menu === "paused") game.paused = false;
  closeMenu();
}

primary.addEventListener("click", () => {
  if (menu === "solved") {
    showMenu("new");
    return;
  }
  const puzzle = menu === "restart" ? game.puzzle : choosePuzzle(puzzles,
    Number(levelPicker.querySelector(":checked").value), game?.puzzle.id);
  game = newGame(puzzle);
  closeMenu();
});
secondary.addEventListener("click", secondaryAction);
dialog.addEventListener("cancel", event => {
  event.preventDefault();
  secondaryAction();
});
dialog.querySelector("form").addEventListener("submit", event => event.preventDefault());

function move(action) {
  if (menu || !game || game.paused || !action(game)) return;
  if (complete(game)) showMenu("solved");
  else {
    render();
    startClock();
  }
  save();
}

function select(index, focus = false) {
  if (!game || game.paused || menu) return;
  game.selected = index;
  render();
  if (focus) cells[index].focus({ preventScroll: true });
}

board.addEventListener("click", event => {
  const cell = event.target.closest("[data-cell]");
  if (cell) select(Number(cell.dataset.cell), true);
});
byId("pad").addEventListener("click", event => {
  const button = event.target.closest("[data-digit]");
  if (button) move(state => enter(state, Number(button.dataset.digit)));
});
byId("pause").addEventListener("click", pause);
byId("restart").addEventListener("click", () => showMenu("restart"));
byId("undo").addEventListener("click", () => move(state => history(state, false)));
byId("redo").addEventListener("click", () => move(state => history(state, true)));
byId("hint").addEventListener("click", () => move(hint));
byId("erase").addEventListener("click", () => move(state => enter(state, 0)));
byId("notes").addEventListener("click", () => move(state => {
  if (complete(state)) return false;
  state.noteMode = !state.noteMode;
  return true;
}));

document.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();
  if (menu) {
    if (!levelPicker.hidden && /^[1-4]$/.test(key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const level = levelPicker.querySelectorAll("input")[Number(key) - 1];
      level.checked = true;
      level.focus();
      event.preventDefault();
    }
    return;
  }
  if (!game || event.altKey) return;
  if (event.ctrlKey || event.metaKey) {
    if (key !== "z" && key !== "y") return;
    move(state => history(state, key === "y" || event.shiftKey));
  } else if (/^[1-9]$/.test(key)) move(state => enter(state, Number(key)));
  else if (["delete", "backspace", "0"].includes(key)) move(state => enter(state, 0));
  else if (key === "h") move(hint);
  else if (key === "n") byId("notes").click();
  else if (key === "p" || (key === " " && !event.target.closest("button:not(.cell)"))) pause();
  else if (key.startsWith("arrow")) {
    const row = Math.floor(game.selected / 9);
    const col = game.selected % 9;
    const nextRow = row + (key === "arrowdown" ? 1 : key === "arrowup" ? -1 : 0);
    const nextCol = col + (key === "arrowright" ? 1 : key === "arrowleft" ? -1 : 0);
    if (nextRow >= 0 && nextRow < 9 && nextCol >= 0 && nextCol < 9) select(nextRow * 9 + nextCol, true);
  } else return;
  event.preventDefault();
});

function suspend() {
  if (game && !game.paused && !complete(game)) {
    game.paused = true;
    showMenu("paused");
  }
  stopClock();
  save();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) suspend();
});
window.addEventListener("pagehide", suspend);

try {
  game = restore(puzzles, localStorage.getItem(saveKey));
} catch {
  notify("The saved puzzle could not be loaded.");
}
if (!game) showMenu("welcome");
else if (complete(game)) showMenu("solved");
else if (game.paused || document.hidden) pause();
else {
  render();
  startClock();
}

if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register(new URL("./sw.js", import.meta.url)).catch(() => {
    notify("Offline setup didn’t finish. Reload while online to try again.");
  });
}
