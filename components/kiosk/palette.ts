/**
 * Every colour the WebGL scene uses. The first five are the CSS tokens from globals.css,
 * so the scene sits in the interface's palette; the rest are scene-only materials and
 * lights, kept here so no hex is scattered through the components. Cyan (`accent`) is
 * reserved for things you can click, as in the interface.
 */
export const k = {
  bg: "#05030c",
  indigo: "#2a1b5e",
  violet: "#6b3fa0",
  magenta: "#a6329b",
  accent: "#4dd8e8",

  // room
  wall: "#120f2a",
  wallDark: "#0b091a",
  trim: "#241d4a",
  carpet: "#0a0920",
  black: "#000000",
  white: "#ffffff",
  metal: "#55506b",
  chrome: "#a9a6c2",

  // neon
  neonPink: "#ff4fd8",
  neonViolet: "#9b6bff",
  neonYellow: "#ffd84a",
  neonOrange: "#ff8a3d",
  neonGreen: "#5dff9e",
  signLight: "#d13dc0",
  screenLight: "#7fb8ff",
  warmLight: "#ff9a4a",

  // cabinets: three body colours, cycled
  cabRed: "#4a1030",
  cabNavy: "#141a52",
  cabBlack: "#121019",
  bezel: "#060509",
  screenOff: "#06060c",
  button: "#ff3d6e",

  // jukebox, prize counter, change machine
  jukebox: "#3d1626",
  jukeboxGlass: "#ffb35c",
  counter: "#1c1640",
  glass: "#a8b8ff",
  prizeA: "#ff5577",
  prizeB: "#46d1ff",
  prizeC: "#ffd84a",
  ticket: "#ff8a3d",
  changer: "#2b2f45",

  floor: "#07050d",
  reflect: "#4c4862",
  dust: "#d8d0ff",
  ink: "#edeaf5",
  inkMuted: "#8b84a8",
  plateBg: "#0d0a18",
} as const;
