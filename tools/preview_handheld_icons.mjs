// Reproducible inspection sheet for the same native/web vector path registry.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { HANDHELD_ICONS } from '../src/data/handheldIcons.js';

const target = new URL('../assets/illustrated/ui-icons/', import.meta.url);
mkdirSync(target, { recursive: true });
const escape = (s) => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const attr = (key) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
function svgShape({ type, children, ...props }) {
  return `<${type} ${Object.entries(props).map(([key, value]) => `${attr(key)}="${escape(value)}"`).join(' ')}>${(children || []).map(svgShape).join('')}</${type}>`;
}
const columns = 6;
const cardWidth = 180;
const cardHeight = 150;
const entries = Object.entries(HANDHELD_ICONS);
const width = columns * cardWidth + 40;
const height = Math.ceil(entries.length / columns) * cardHeight + 90;
let sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<rect width="100%" height="100%" fill="#e7f1ef"/>
<text x="24" y="34" font-family="sans-serif" font-size="22" font-weight="700" fill="#203e52">Companion Quest · handheld object redraws</text>
<text x="24" y="58" font-family="sans-serif" font-size="12" fill="#286b74">Original vector contours, cel highlights and preserved item forms · 64 / 40 / 24 px</text>`;
entries.forEach(([key, icon], index) => {
  const x = 20 + (index % columns) * cardWidth;
  const y = 75 + Math.floor(index / columns) * cardHeight;
  sheet += `<g transform="translate(${x} ${y})"><rect x="3" y="3" width="170" height="140" rx="10" fill="#fff6db" stroke="#83afb5"/>
    <text x="12" y="23" font-family="sans-serif" font-size="11" font-weight="600" fill="#203e52">${escape(icon.label)}</text>`;
  [[64, 10, 39], [40, 84, 63], [24, 136, 79]].forEach(([size, left, top]) => {
    sheet += `<g transform="translate(${left} ${top}) scale(${size / 64})">${icon.shapes.map(svgShape).join('')}</g>`;
  });
  sheet += `<text x="12" y="128" font-family="sans-serif" font-size="9" fill="#286b74">${escape(key)}</text></g>`;
});
sheet += '</svg>';
const path = new URL('preview.svg', target);
writeFileSync(path, sheet);
console.log(fileURLToPath(path));
