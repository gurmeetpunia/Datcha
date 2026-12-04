// Generates the placeholder photos for the 20 seed profiles: public/seed/NN-K.svg (K = 1..3).
// They're abstract illustrations in the Datcha palette, clearly labelled as samples: no real
// people. Run with `node scripts/generate-seed-photos.mjs` after changing the seed names.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const names = [
  "Aanya", "Meera", "Ishita", "Sana", "Kavya", "Riya", "Zoya", "Priya", "Tara", "Ananya",
  "Nisha", "Leela", "Arjun", "Kabir", "Rohan", "Vikram", "Aditya", "Sameer", "Ira", "Neel",
];

// [background, shape, accent, text] pairs that keep AA contrast for the label.
const palettes = [
  ["#C76E52", "#F0C7AE", "#642D3A", "#FFFDF9"],
  ["#642D3A", "#C76E52", "#F0C7AE", "#FFFDF9"],
  ["#69745A", "#E6D4B8", "#352720", "#FFFDF9"],
  ["#352720", "#C76E52", "#E6D4B8", "#FFFDF9"],
  ["#A85A41", "#E6D4B8", "#352720", "#FFFDF9"],
];

const W = 1200;
const H = 1500;

function label(name, text) {
  return `<g font-family="Arial, Helvetica, sans-serif" fill="${text}">
    <rect x="60" y="1340" width="${W - 120}" height="100" rx="50" fill="#000" fill-opacity="0.28"/>
    <text x="${W / 2}" y="1405" font-size="44" text-anchor="middle" letter-spacing="2">Sample profile · ${name}</text>
  </g>`;
}

function portrait(name, [bg, shape, accent, text]) {
  return `<rect width="${W}" height="${H}" fill="${bg}"/>
  <circle cx="${W / 2}" cy="640" r="380" fill="${shape}"/>
  <circle cx="${W / 2}" cy="640" r="380" fill="none" stroke="${accent}" stroke-width="6" stroke-dasharray="4 18"/>
  <text x="${W / 2}" y="800" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="460" text-anchor="middle" fill="${accent}">${name[0]}</text>
  ${label(name, text)}`;
}

function landscape(name, [bg, shape, accent, text]) {
  return `<rect width="${W}" height="${H}" fill="${shape}"/>
  <circle cx="820" cy="520" r="200" fill="${bg}"/>
  <path d="M0 1050 L320 700 L560 930 L820 620 L1200 1010 L1200 1500 L0 1500 Z" fill="${accent}"/>
  <path d="M0 1180 C300 1100 500 1260 800 1170 S1100 1120 1200 1160 L1200 1500 L0 1500 Z" fill="${bg}"/>
  ${label(name, text)}`;
}

function pattern(name, [bg, shape, accent, text]) {
  const dots = [];
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 5; col++) {
      const r = 34 + ((row * 5 + col + name.length) % 4) * 14;
      dots.push(`<circle cx="${150 + col * 225}" cy="${150 + row * 180}" r="${r}" fill="${(row + col) % 3 === 0 ? accent : shape}"/>`);
    }
  }
  return `<rect width="${W}" height="${H}" fill="${bg}"/>
  ${dots.join("\n  ")}
  ${label(name, text)}`;
}

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "seed");
mkdirSync(out, { recursive: true });

names.forEach((name, i) => {
  const n = String(i + 1).padStart(2, "0");
  const palette = palettes[i % palettes.length];
  const shifted = palettes[(i + 2) % palettes.length];
  [portrait(name, palette), landscape(name, shifted), pattern(name, palette)].forEach((body, k) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Illustrated placeholder for sample profile ${name}">
  ${body}
</svg>
`;
    writeFileSync(join(out, `${n}-${k + 1}.svg`), svg);
  });
});

console.log(`Wrote ${names.length * 3} seed photos to ${out}`);
