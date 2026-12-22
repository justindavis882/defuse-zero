// js/seed-core.js — 100% deterministic, zero-server bomb generator
export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeed() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const pick = () => chars[Math.floor(Math.random() * chars.length)];
  return `${pick()}${pick()}${pick()}-${pick()}${pick()}${pick()}`;
}

export function getSeedFromURL() {
  const params = new URLSearchParams(window.location.search);
  return (params.get("seed") || "").toUpperCase().replace(/[^A-Z0-9-]/g, "") || randomSeed();
}

export function generateBombState(seed) {
  const rng = mulberry32(hashSeed(seed));
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const int = (min, max) => Math.floor(rng() * (max - min + 1)) + min;

  const serialLetters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const serial = `${pick(serialLetters)}${int(1, 9)}${pick(serialLetters)}-${int(10, 99)}${pick(serialLetters)}`;
  const batteries = int(1, 4);
  const indicators = {
    FRK: rng() > 0.45,
    CAR: rng() > 0.5,
    SIG: rng() > 0.5
  };

  // Module 01: Wires (5 wires)
  const wirePalette = ["RED", "BLUE", "YELLOW", "WHITE", "BLACK"];
  const wires = Array.from({ length: 5 }, () => pick(wirePalette));
  const wireCounts = wires.reduce((acc, c) => ((acc[c] = (acc[c] || 0) + 1), acc), {});
  const serialOdd = parseInt(serial[serial.length - 2], 10) % 2 === 1;
  let cutIndex = 0;
  if (wires[4] === "BLACK" && serialOdd) cutIndex = 3;
  else if ((wireCounts.RED || 0) === 1 && (wireCounts.YELLOW || 0) > 1) cutIndex = 0;
  else if ((wireCounts.BLACK || 0) === 0) cutIndex = 1;
  else cutIndex = 2;

  // Module 02: Keypad (4 glyphs ordered by master sequence)
  const masterGlyphs = ["Ω", "Ψ", "λ", "Ϟ", "Ж", "Φ", "ϗ", "Ѿ", "҂"];
  const pool = [...masterGlyphs];
  const chosenGlyphs = [];
  for (let i = 0; i < 4; i++) {
    const idx = Math.floor(rng() * pool.length);
    chosenGlyphs.push(pool.splice(idx, 1)[0]);
  }
  const keypadSolution = [...chosenGlyphs].sort(
    (a, b) => masterGlyphs.indexOf(a) - masterGlyphs.indexOf(b)
  );

  // Module 03: Code Screen (Caesar-shifted 4-letter word -> 4-digit PIN)
  const wordTable = {
    ZERO: "4821",
    APEX: "7390",
    BYTE: "1946",
    VOID: "6205",
    NODE: "3578",
    CORE: "8412"
  };
  const plainWord = pick(Object.keys(wordTable));
  const shift = (batteries % 4) + 1;
  const cipherWord = plainWord
    .split("")
    .map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + shift) % 26) + 65))
    .join("");

  // Module 04: Back Error Code + Safety Switches (A/B/C)
  const errorCodes = {
    "ERR-104": { A: true, B: false, C: true, note: "Power Rail Fault" },
    "ERR-209": { A: false, B: true, C: true, note: "Logic Desync" },
    "ERR-317": { A: true, B: true, C: false, note: "Thermal Overrun" },
    "ERR-482": { A: false, B: false, C: true, note: "Watchdog Loop" }
  };
  const errorCode = pick(Object.keys(errorCodes));
  const switchesSolution = errorCodes[errorCode];

  return {
    seed,
    edgework: { serial, batteries, indicators, errorCode },
    modules: {
      wires: { colors: wires, cutIndex },
      keypad: { glyphs: chosenGlyphs, solution: keypadSolution },
      code: { cipherWord, plainWord, shift, pin: wordTable[plainWord] },
      switches: { errorCode, solution: switchesSolution }
    }
  };
}