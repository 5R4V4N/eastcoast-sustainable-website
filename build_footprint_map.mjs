// Builds the homepage "Where We Work" map: a dotted map of South and Southeast Asia
// (public/media/footprint-map.svg) plus the pins and routes, written into public/index.html
// between <!-- footprint-map:start --> and <!-- footprint-map:end -->.
//
//   npm install && npm run build:map
//
// To change a location or its label, edit PLACES below and run it again.

import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import * as d3 from 'd3-geo';
import * as topojson from 'topojson-client';

const require = createRequire(import.meta.url);
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const world = JSON.parse(fs.readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'));

// [lon, lat], label (always shown next to the pin), HQ or client pin, label on the left of the pin
const PLACES = [
    { at: [83.2185, 17.6868], name: 'Visakhapatnam', hq: true },
    { at: [80.7718, 7.8731], name: 'Sri Lanka' },
    { at: [84.1240, 28.3949], name: 'Nepal' },
    { at: [121.7740, 12.8797], name: 'Philippines', left: true },
];
const HIGHLIGHT = new Set(['356', '144', '524', '608']); // India, Sri Lanka, Nepal, Philippines (ISO numeric)

const W = 1000, STEP = 9, R = 2.9, R_HI = 3.3;
const EXTENT = { type: 'MultiPoint', coordinates: [[40, -10], [150, 42]] };
const projection = d3.geoMercator().fitWidth(W, EXTENT);
const [[, y0], [, y1]] = d3.geoPath(projection).bounds(EXTENT);
projection.translate([projection.translate()[0], projection.translate()[1] - y0]);
const H = Math.round(y1 - y0);

const land = topojson.feature(world, world.objects.land);
const countries = topojson.feature(world, world.objects.countries).features.filter(f => HIGHLIGHT.has(f.id));

// Cyan in the north-west to brand green in the south-east, as soft pastels on the light page
const C0 = [41, 171, 226], C1 = [57, 181, 74], BANDS = 10;
const mix = t => C0.map((c, i) => Math.round(c + (C1[i] - c) * t));
const bands = Array.from({ length: BANDS }, () => []);
const highlighted = [];

for (let y = STEP / 2; y < H; y += STEP) {
    for (let x = STEP / 2; x < W; x += STEP) {
        const p = projection.invert([x, y]);
        if (countries.some(c => d3.geoContains(c, p))) { highlighted.push([x, y]); continue; }
        if (!d3.geoContains(land, p)) continue;
        const t = Math.min(1, Math.max(0, (x / W) * 0.75 + (y / H) * 0.25));
        bands[Math.min(BANDS - 1, Math.floor(t * BANDS))].push([x, y]);
    }
}

const dots = (pts, r) => pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
    bands.map((pts, i) => pts.length ? `<g fill="rgb(${mix((i + .5) / BANDS)})" fill-opacity=".42">${dots(pts, R)}</g>` : '').join('') +
    `<g fill="#39B54A" fill-opacity=".78">${dots(highlighted, R_HI)}</g></svg>\n`;
fs.writeFileSync(path.join(ROOT, 'public/media/footprint-map.svg'), svg);

// Pins (positioned in % so they stay on their spot at any width) and routes from the HQ
const pct = (v, of) => (v / of * 100).toFixed(2) + '%';
const pts = PLACES.map(p => projection(p.at));
const hq = pts[PLACES.findIndex(p => p.hq)];
const route = ([x, y]) => {
    const mx = (hq[0] + x) / 2, my = (hq[1] + y) / 2, d = Math.hypot(x - hq[0], y - hq[1]);
    return `M${hq[0].toFixed(1)} ${hq[1].toFixed(1)}Q${mx.toFixed(1)} ${(my - d * 0.35).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
};
const pad = '                            ';
const markup = [
    `${pad}<div id="footprint-map" class="fp-map" style="aspect-ratio:${W}/${H};">`,
    `${pad}    <img class="fp-dots" src="media/footprint-map.svg" alt="" width="${W}" height="${H}" loading="lazy" decoding="async">`,
    `${pad}    <svg class="fp-arcs" viewBox="0 0 ${W} ${H}" aria-hidden="true">`,
    ...PLACES.map((p, i) => p.hq ? null :
        `${pad}        <path class="fp-arc" style="--i:${i}" d="${route(pts[i])}"/>`).filter(Boolean),
    `${pad}    </svg>`,
    ...PLACES.map((p, i) =>
        `${pad}    <div class="fp-pin${p.hq ? ' is-hq' : ''}${p.left ? ' fp-left' : ''}" tabindex="0" style="left:${pct(pts[i][0], W)};top:${pct(pts[i][1], H)};--i:${i};">` +
        `${p.hq ? '<i class="fp-ring"></i>' : ''}<span class="fp-drop"></span>` +
        `<span class="fp-label">${p.name}${p.hq ? ' <em>(HQ)</em>' : ''}</span></div>`),
    `${pad}</div>`,
].join('\n');

const indexFile = path.join(ROOT, 'public/index.html');
const html = fs.readFileSync(indexFile, 'utf8');
const re = /(<!-- footprint-map:start -->)[\s\S]*?(\s*<!-- footprint-map:end -->)/;
if (!re.test(html)) throw new Error('public/index.html: footprint-map markers not found');
fs.writeFileSync(indexFile, html.replace(re, `$1\n${markup}$2`));

const total = bands.reduce((n, b) => n + b.length, 0) + highlighted.length;
console.log(`footprint-map.svg: ${W}x${H}, ${total} dots (${highlighted.length} highlighted), ${(svg.length / 1024).toFixed(0)} KB`);
