// Génère seed-media/demo.pdf : un petit PDF de démonstration écrit « à la main », sans dépendance.
// Usage (depuis backend/) : node seed-media/generate-demo-pdf.js
//
// Rappel de la structure d'un PDF :
//   %PDF-1.4                    en-tête
//   1 0 obj ... endobj          objets numérotés (catalogue, pages, page, police, contenu)
//   xref                        table des positions (en octets) de chaque objet dans le fichier
//   trailer + startxref + %%EOF indique l'objet racine et la position de la table xref
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUTPUT = fileURLToPath(new URL('./demo.pdf', import.meta.url));

// Texte PDF : les caractères ( ) et \ doivent être échappés.
function pdfText(text) {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

// Une ligne de texte à la position (x, y) — l'origine est en bas à gauche de la page.
function line(x, y, size, text, bold = false) {
  return `BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x} ${y} Td (${pdfText(text)}) Tj ET`;
}

// Contenu de la page (format A4 : 595 x 842 points).
const content = [
  '0.06 0.09 0.16 rg 0 762 595 80 re f', // bandeau bleu nuit en haut
  '1 1 1 rg',
  line(50, 805, 22, 'TradeAcademy', true),
  line(50, 782, 13, 'Support de démonstration'),
  '0.1 0.1 0.1 rg',
  line(50, 720, 16, "Fiche : anatomie d'une bougie japonaise", true),
  line(50, 690, 11, "Corps : écart entre le prix d'ouverture et le prix de clôture."),
  line(50, 670, 11, 'Mèche haute : plus haut atteint pendant la période.'),
  line(50, 650, 11, 'Mèche basse : plus bas atteint pendant la période.'),
  line(50, 630, 11, "Bougie verte : clôture au-dessus de l'ouverture (hausse)."),
  line(50, 610, 11, "Bougie rouge : clôture en dessous de l'ouverture (baisse)."),
  // Deux bougies dessinées : un trait (mèche) et un rectangle (corps).
  '0.13 0.7 0.4 RG 0.13 0.7 0.4 rg 2 w 150 430 m 150 570 l S 130 460 40 80 re f',
  '0.86 0.2 0.27 RG 0.86 0.2 0.27 rg 250 410 m 250 560 l S 230 440 40 90 re f',
  '0.4 0.4 0.4 rg',
  line(128, 390, 10, 'Hausse'),
  line(232, 390, 10, 'Baisse'),
  line(50, 120, 9, 'Document fictif créé pour la démonstration de la plateforme TradeAcademy.'),
  line(50, 105, 9, 'Aucune donnée réelle. Libre de droits (CC0 1.0, domaine public).'),
].join('\n');

// latin1 : les accents sont écrits sur un octet, comme l'attend l'encodage WinAnsi des polices.
const contentBytes = Buffer.from(content, 'latin1');

const objects = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] ' +
    '/Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  `<< /Length ${contentBytes.length} >>\nstream\n${content}\nendstream`,
];

// Assemblage en mémorisant la position (offset) de chaque objet pour la table xref.
let pdf = '%PDF-1.4\n';
const offsets = [];
objects.forEach((body, index) => {
  offsets.push(Buffer.byteLength(pdf, 'latin1'));
  pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
});

const xrefOffset = Buffer.byteLength(pdf, 'latin1');
pdf += `xref\n0 ${objects.length + 1}\n`;
pdf += '0000000000 65535 f \n'; // entrée 0 obligatoire (objet libre)
for (const offset of offsets) {
  pdf += `${String(offset).padStart(10, '0')} 00000 n \n`; // chaque entrée fait exactement 20 octets
}
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

fs.writeFileSync(OUTPUT, Buffer.from(pdf, 'latin1'));
console.log(`PDF de démonstration écrit : ${OUTPUT} (${Buffer.byteLength(pdf, 'latin1')} octets)`);
