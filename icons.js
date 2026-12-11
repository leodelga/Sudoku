const paths = {
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  play: '<path d="m7 4 13 8-13 8V4Z"/>',
  undo: '<path d="m9 3-6 6 6 6M3 9h11a6 6 0 0 1 0 12"/>',
  redo: '<path d="m15 3 6 6-6 6m6-6H10a6 6 0 0 0 0 12"/>',
  hint: '<path d="M8 16c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7M8 17h8M9 21h6"/>',
  restart: '<path d="M4 9a8 8 0 1 1 0 7M4 3v6h6"/>',
  notes: '<path d="m4 16 11-11 4 4L8 20H4v-4Zm9-9 4 4M4 3h5M3 8v4"/>',
  erase: '<path d="m3 14 10-10 8 8-8 8H9l-6-6Zm4-4 8 8M13 20h8"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>'
};

export function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[name] + '</svg>';
}
