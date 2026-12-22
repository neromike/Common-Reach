const drawings = {
  navigation: "M4 4 20 12 4 20 8 12Z M8 12h12M12 2v3m0 14v3",
  bag: "M8 5V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1M4 9a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 13h16M9 13v3",
  seat: "M5 12V5q0-2 2-2h10q2 0 2 2v7M4 17h16v-6h-3v3H7v-3H4zM6 17v4m12-4v4",
  inspect: "M17 10A7 7 0 1 1 3 10a7 7 0 1 1 14 0zm-2 5 6 6",
  directory: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  quarters: "M3 4v16m0-4h18v4M3 12h18v4M5 9h4v3H5zm6 3V7h6a4 4 0 0 1 4 4v1",
  lights: "M9 18h6m-5 3h4M9 15c0-3-4-3-4-7a7 7 0 1 1 14 0c0 4-4 4-4 7Z",
  meal: "M2 16h20M4 16a8 8 0 0 1 16 0M4 20h16M12 8V4m-2 0h4",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  bridge: "M3 18V7l5-3h8l5 3v11l-5 2H8z M3 15l5-2h8l5 2M6 6l2 7m10-7-2 7M10 17h4",
  science: "M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 8-8m-7 8a1 1 0 1 1-1-1",
  engineering: "m9.5 3 .6-1h3.8l.6 2.4 2.3 1.3 2.5-.7 2 3.4-1.9 1.9v3.4l1.9 1.9-2 3.4-2.5-.7-2.3 1.3-.6 2.4h-3.8l-.6-2.4-2.3-1.3-2.5.7-2-3.4 1.9-1.9v-3.4L2.7 8.4l2-3.4 2.5.7 2.3-1.3Z M15.6 12a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 1 1 7.2 0",
  terminal: "M3 4h18v16H3z M7 9l3 3-3 3m6 0h4",
  command: "m12 2 9 19-9-5-9 5zM12 16v-5",
  tactical: "M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM7 14l5-5 5 5",
  computer: "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18 3C10 0 2 8 3 15m3 6c8 3 16-5 15-12M3 19l1-1M20 6l1-1",
  lift: "M4 21V3h16v18ZM9 10l3-3 3 3M9 14l3 3 3-3",
  operations: "M2 18h5m4 0h11M2 6h11m4 0h5M2 12h3m4 0h13M13 4h4v4h-4zM5 10h4v4H5zM7 16h4v4H7z",
  configure: "M4 8h7m4 0h5M4 16h3m4 0h9M15 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 16a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  survey: "M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M4 13C-7 24 24 10 22 6q-.5-1-4 .4",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2",
  pause: "M8 5v14M16 5v14",
  full: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
  close: "M6 6l12 12m0-12L6 18",
  reset: "M4 10a8 8 0 1 1 1 7M4 4v6h6",
  arrow: "M3 12h17M14 6l6 6-6 6",
  check: "M4 12l5 5L20 6",
  signal: "M2 12h3l3-9 4 18 4-15 2 6h4",
  notebook: "M5 3h14v18H5zm-2 4h4m-4 5h4m-4 5h4m3-9h5m-5 4h5",
  chat: "M3 4h18v13H9l-6 4zM8 9h8m-8 4h5",
  tea: "M3 9h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zm14 1h2a3 3 0 1 1 0 6h-2M8 5 7 2m6 3-1-3",
  sound: "M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8m3-11q7 7 0 14",
  mute: "M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6",
  save: "M4 4h13l3 3v13H4zM8 4v6h7V4M8 20v-6h8v6",
  pin: "M12 21S4 14 4 9a8 8 0 1 1 16 0c0 5-8 12-8 12Zm3-12a3 3 0 1 0-6 0 3 3 0 0 0 6 0",
};

export type IconName = keyof typeof drawings;
export function Icon({ name }: { name: IconName }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={drawings[name]} />
  </svg>;
}
