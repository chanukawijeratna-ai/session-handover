// Builds the README images as SVG. Run: node docs/images/build.js
// One file keeps every image on the same palette, texture, shadows and type.
const fs = require('fs');
const path = require('path');

const C = {
  bg: '#0B1E2D', // navy, panel background
  win: '#173650', // navy, windows and boxes
  bar: '#1D4060', // window title bars
  line: '#244A6B', // contour lines, lifelines, rules
  teal: '#3FB4A6',
  tealLight: '#7FD1C7',
  tealDim: '#2B7F78',
  amber: '#F4B860', // highlight: the handover, the key, things that need you
  text: '#EAF2F5',
  muted: '#9DB4C3',
};
const SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
const MONO = "'Cascadia Code', 'SF Mono', Consolas, Menlo, monospace";

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function t(x, y, str, o = {}) {
  const { size = 18, weight = 400, fill = C.text, anchor = 'start', mono = false, opacity = 1, italic = false } = o;
  return `<text x="${x}" y="${y}" font-family="${mono ? MONO : SANS}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${opacity < 1 ? ` opacity="${opacity}"` : ''}${italic ? ' font-style="italic"' : ''} style="white-space:pre">${esc(str)}</text>`;
}

// Mixed-style line: parts = [[text, {fill, weight}], ...]
function spans(x, y, parts, o = {}) {
  const { size = 18, mono = false } = o;
  const inner = parts
    .map(([s, p = {}]) => `<tspan fill="${p.fill || C.text}" font-weight="${p.weight || 400}">${esc(s)}</tspan>`)
    .join('');
  return `<text x="${x}" y="${y}" font-family="${mono ? MONO : SANS}" font-size="${size}" style="white-space:pre">${inner}</text>`;
}

function contours(w, h, seed, count = 10) {
  let out = '';
  for (let k = 0; k < count; k++) {
    const base = ((k + 0.5) * h) / count;
    let d = '';
    for (let x = -40; x <= w + 40; x += 12) {
      const y = base + 20 * Math.sin(x / 170 + k * 1.3 + seed) + 9 * Math.sin(x / 67 + k * 0.7 + seed * 2);
      d += `${d ? 'L' : 'M'}${x} ${y.toFixed(1)}`;
    }
    out += `<path d="${d}" fill="none" stroke="${C.line}" stroke-width="1.2" opacity="0.55"/>`;
  }
  return out;
}

function background(w, h, seed, glows) {
  return `
  <rect width="${w}" height="${h}" fill="${C.bg}"/>
  ${glows.map(([x, y, r, col, op]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" opacity="${op}" filter="url(#blur)"/>`).join('')}
  ${contours(w, h, seed)}
  <rect width="${w}" height="${h}" filter="url(#grain)" opacity="0.9"/>`;
}

function doc(w, h, body, { seed = 1, glows = [], css = '', title }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<defs>
  <clipPath id="panel"><rect width="${w}" height="${h}" rx="22"/></clipPath>
  <filter id="blur" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="70"/></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/>
    <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.22 0 0 0 -0.08"/>
  </filter>
  <filter id="shadow" x="-20%" y="-20%" width="140%" height="170%">
    <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#02080F" flood-opacity="0.35"/>
    <feDropShadow dx="0" dy="16" stdDeviation="20" flood-color="#02080F" flood-opacity="0.5"/>
  </filter>
  <marker id="ah-teal" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C.teal}"/></marker>
  <marker id="ah-muted" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C.muted}"/></marker>
  <marker id="ah-amber" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C.amber}"/></marker>
  <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="10" stroke="${C.line}" stroke-width="2"/></pattern>
  <style>
    ${css}
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
  </style>
</defs>
<g clip-path="url(#panel)">
${background(w, h, seed, glows)}
${body}
</g>
</svg>
`;
}

function box(x, y, w, h, o = {}) {
  const { fill = C.win, rx = 12, stroke = 'rgba(255,255,255,0.07)', shadow = true, opacity = 1 } = o;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}"${opacity < 1 ? ` fill-opacity="${opacity}"` : ''}${shadow ? ' filter="url(#shadow)"' : ''}/>`;
}

function windowFrame(x, y, w, h, title, right = '') {
  return `${box(x, y, w, h)}
  <path d="M${x} ${y + 12}a12 12 0 0 1 12 -12h${w - 24}a12 12 0 0 1 12 12v28h-${w}z" fill="${C.bar}"/>
  ${t(x + 18, y + 26, title, { size: 15, weight: 600, fill: C.muted })}
  ${right}`;
}

function tag(x, y, label, o = {}) {
  const { col = C.teal, size = 13 } = o;
  const w = label.length * size * 0.62 + 18;
  return `<rect x="${x}" y="${y}" width="${w.toFixed(0)}" height="${size + 11}" rx="5" fill="${col}" fill-opacity="0.16" stroke="${col}" stroke-opacity="0.6"/>
  ${t(x + 9, y + size + 4, label, { size, weight: 600, fill: col })}`;
}

function heading(x, title, sub) {
  return `${t(x, 70, title, { size: 30, weight: 700 })}${sub ? t(x, 102, sub, { size: 18, fill: C.muted }) : ''}`;
}

function dot(cx, cy, n, col = C.tealDim, txt = C.text) {
  return `<circle cx="${cx}" cy="${cy}" r="15" fill="${col}"/>${t(cx, cy + 6, n, { size: 16, weight: 700, fill: txt, anchor: 'middle' })}`;
}

// Small handover document chip, drawn around 0,0 so CSS offset-path can carry it.
const chip = `<g filter="url(#shadow)"><path d="M-15 -19h20l10 10v28h-30z" fill="${C.amber}"/><path d="M5 -19v10h10" fill="#D39A45"/>
  <path d="M-9 -4h18M-9 3h18M-9 10h12" stroke="#7A5420" stroke-width="2" stroke-linecap="round"/></g>`;

const travelCss = (cls, d, dur = 4.8) => `
  .${cls} { offset-path: path('${d}'); offset-rotate: 0deg; animation: ${cls} ${dur}s cubic-bezier(.45,0,.55,1) infinite; }
  @keyframes ${cls} { 0% { offset-distance: 0%; opacity: 0 } 12% { opacity: 1 } 70% { offset-distance: 100%; opacity: 1 } 82%, 100% { offset-distance: 100%; opacity: 0 } }
  @media (prefers-reduced-motion: reduce) { .${cls} { offset-distance: 50%; } }`;
const pulseCss = `.pulse { animation: pulse 2.6s ease-in-out infinite; } @keyframes pulse { 0%, 100% { opacity: 1 } 50% { opacity: 0.3 } }`;

const images = {};

// 1. Hero
{
  const W = 1200, H = 440;
  const arc = 'M800 82 C 835 14, 925 14, 960 82';
  const lines = (x, y, widths, op) => widths.map((w, i) => `<rect x="${x}" y="${y + i * 20}" width="${w}" height="8" rx="4" fill="${C.muted}" opacity="${op}"/>`).join('');
  images['hero.svg'] = doc(W, H, `
  ${tag(64, 86, 'Claude Code plugin', { size: 15 })}
  ${t(64, 196, 'session-handover', { size: 60, weight: 700 })}
  ${t(64, 246, 'Hand a long session’s work to a fresh one,', { size: 25, fill: C.muted })}
  ${t(64, 280, 'without compacting it away.', { size: 25, fill: C.muted })}
  ${box(64, 318, 452, 52, { rx: 9, fill: C.win, shadow: true })}
  ${spans(86, 351, [['/session-handover:retire', { fill: C.tealLight }], [' <key>', { fill: C.muted }]], { size: 20, mono: true })}

  ${windowFrame(590, 82, 240, 280, 'Retiring session')}
  ${lines(612, 140, [180, 150, 196, 120, 170, 186, 140, 160], 0.32)}
  ${t(612, 316, 'context', { size: 14, fill: C.muted })}
  <rect x="612" y="328" width="196" height="9" rx="4.5" fill="${C.line}"/><rect x="612" y="328" width="182" height="9" rx="4.5" fill="${C.muted}" opacity="0.8"/>

  ${windowFrame(930, 82, 240, 280, 'Pickup session', `<circle class="pulse" cx="1150" cy="102" r="6" fill="${C.teal}"/>`)}
  ${lines(952, 140, [150, 110], 0.32)}
  <rect x="952" y="196" width="196" height="40" rx="8" fill="${C.teal}" fill-opacity="0.14" stroke="${C.teal}" stroke-opacity="0.5"/>
  ${t(968, 222, 'handover.md', { size: 16, weight: 600, fill: C.tealLight })}
  ${t(952, 316, 'context', { size: 14, fill: C.muted })}
  <rect x="952" y="328" width="196" height="9" rx="4.5" fill="${C.line}"/><rect x="952" y="328" width="26" height="9" rx="4.5" fill="${C.teal}"/>

  <path d="${arc}" fill="none" stroke="${C.amber}" stroke-width="3" stroke-linecap="round" marker-end="url(#ah-amber)"/>
  <path d="M960 362 C 925 406, 835 406, 800 362" fill="none" stroke="${C.teal}" stroke-width="2" stroke-dasharray="6 7" marker-end="url(#ah-teal)"/>
  ${t(880, 424, 'questions', { size: 14, fill: C.muted, anchor: 'middle' })}
  <g class="doc">${chip}</g>`, {
    seed: 0.4,
    title: 'session-handover: hand a long Claude Code session’s work to a fresh one, without compacting it away.',
    glows: [[980, 120, 220, C.teal, 0.22], [180, 420, 200, C.tealDim, 0.25]],
    css: travelCss('doc', arc) + pulseCss,
  });
}

// 2. Flow (sequence)
{
  const W = 1200, H = 830;
  const X = { you: 230, old: 620, neu: 1000 };
  const head = (x, label, sub, col) => `${box(x - 120, 130, 240, 62, { rx: 11 })}
    <circle cx="${x - 92}" cy="161" r="7" fill="${col}"/>
    ${t(x - 74, 158, label, { size: 19, weight: 600 })}${t(x - 74, 179, sub, { size: 13, fill: C.muted })}`;
  const arrow = (y, from, to, label, o = {}) => {
    const { col = C.muted, marker = 'ah-muted', width = 2, dash = '', both = false, bold = false } = o;
    const dir = Math.sign(to - from);
    const x1 = from + dir * 8, x2 = to - dir * 8;
    return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${col}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''} marker-end="url(#${marker})"${both ? ` marker-start="url(#${marker})"` : ''}/>
      ${t((from + to) / 2, y - 12, label, { size: 17, anchor: 'middle', fill: bold ? C.amber : C.text, weight: bold ? 700 : 400 })}`;
  };
  const self = (x, y, w, h, l1, l2) => `${box(x - w / 2, y, w, h, { rx: 10, fill: C.win })}
    ${t(x, y + (l2 ? 28 : 28), l1, { size: 17, anchor: 'middle' })}${l2 ? t(x, y + 52, l2, { size: 15, anchor: 'middle', fill: C.muted }) : ''}`;
  const rows = [250, 312, 374, 436, 498, 600, 662, 724, 786];
  const handover = `M${X.old + 8} 600 L${X.neu - 8} 600`;
  images['flow.svg'] = doc(W, H, `
  ${heading(64, 'How a handover runs', 'One message carries the work across. The old session stays to answer questions.')}
  ${[X.you, X.old, X.neu].map((x) => `<line x1="${x}" y1="192" x2="${x}" y2="${H - 20}" stroke="${C.line}" stroke-width="2" stroke-dasharray="3 7"/>`).join('')}
  ${head(X.you, 'You', 'at the keyboard, or away', C.text)}
  ${head(X.old, 'Retiring session', 'long, near its limit', C.muted)}
  ${head(X.neu, 'Pickup session', 'fresh, same project folder', C.teal)}
  ${rows.map((y, i) => dot(70, y - 5, String(i + 1), i === 5 ? C.amber : C.tealDim, i === 5 ? C.bg : C.text)).join('')}
  ${arrow(rows[0], X.you, X.neu, 'Start it with /session-handover:pickup-auto')}
  ${arrow(rows[1], X.neu, X.you, 'It shows its key and checks your setup', { col: C.teal, marker: 'ah-teal' })}
  ${arrow(rows[2], X.you, X.old, 'Run /session-handover:retire <key>')}
  ${arrow(rows[3], X.old, X.you, 'Agree when: now, checkpoint, task done or a time', { both: true })}
  ${self(X.old, rows[4] - 22, 330, 70, 'Updates memory, writes handover.md', 'at the agreed moment, without asking you')}
  <line x1="${X.old + 8}" y1="600" x2="${X.neu - 8}" y2="600" stroke="${C.amber}" stroke-width="4" marker-end="url(#ah-amber)"/>
  ${t((X.old + X.neu) / 2, 570, 'Handover message', { size: 18, weight: 700, fill: C.amber, anchor: 'middle' })}
  <g class="doc">${chip}</g>
  ${arrow(rows[6], X.neu, X.old, '“received”', { col: C.teal, marker: 'ah-teal' })}
  ${arrow(rows[7], X.neu, X.old, 'Questions and answers, as needed', { col: C.teal, marker: 'ah-teal', dash: '6 7', both: true })}
  ${self(X.neu, rows[8] - 28, 260, 44, 'Carries on with the work')}`, {
    seed: 1.7,
    title: 'Sequence of a handover between you, the retiring session and the pickup session.',
    glows: [[1000, 600, 240, C.teal, 0.16], [200, 120, 200, C.tealDim, 0.2]],
    css: travelCss('doc', handover, 4.2),
  });
}

// 3. Modes matrix
{
  const W = 1200, H = 620;
  const gx = 290, gy = 140, cw = 430, ch = 190, gap = 18;
  const icon = {
    bolt: `<path d="M4 -14 L-8 3 H1 L-3 15 L9 -2 H0 Z" fill="none" stroke="${C.tealLight}" stroke-width="2.2" stroke-linejoin="round"/>`,
    moon: `<path d="M5 -13 A13 13 0 1 0 13 6 A10 10 0 1 1 5 -13 Z" fill="none" stroke="${C.tealLight}" stroke-width="2.2" stroke-linejoin="round"/>`,
    chat: `<path d="M-13 -10 h26 a4 4 0 0 1 4 4 v12 a4 4 0 0 1 -4 4 h-14 l-8 7 v-7 h-4 a4 4 0 0 1 -4 -4 v-12 a4 4 0 0 1 4 -4 z" fill="none" stroke="${C.tealLight}" stroke-width="2.2" stroke-linejoin="round"/>`,
  };
  const cell = (cx, cy, name, cmd, l1, l2, ic) => `${box(cx, cy, cw, ch, { rx: 14 })}
    <circle cx="${cx + cw - 44}" cy="${cy + 44}" r="24" fill="${C.teal}" fill-opacity="0.14"/><g transform="translate(${cx + cw - 44} ${cy + 44})">${icon[ic]}</g>
    ${t(cx + 28, cy + 56, name, { size: 30, weight: 700 })}
    ${t(cx + 28, cy + 86, cmd, { size: 15, mono: true, fill: C.tealLight })}
    ${t(cx + 28, cy + 128, l1, { size: 18 })}
    ${t(cx + 28, cy + 156, l2, { size: 18, fill: C.muted })}`;
  images['modes.svg'] = doc(W, H, `
  ${heading(64, 'Three ways to pick up', 'They differ in two things: does the new session read the old thread, and does it ask you?')}
  ${t(gx - 26, gy + 88, 'Asks you,', { size: 18, weight: 600, anchor: 'end' })}${t(gx - 26, gy + 112, 'only if gaps remain', { size: 16, fill: C.muted, anchor: 'end' })}
  ${t(gx - 26, gy + ch + gap + 100, 'Never asks you', { size: 18, weight: 600, anchor: 'end' })}
  <rect x="${gx}" y="${gy}" width="${cw}" height="${ch}" rx="14" fill="url(#hatch)" opacity="0.6"/>
  <rect x="${gx}" y="${gy}" width="${cw}" height="${ch}" rx="14" fill="none" stroke="${C.line}" stroke-dasharray="5 6"/>
  ${t(gx + cw / 2, gy + ch / 2 + 6, 'Not offered', { size: 18, fill: C.muted, anchor: 'middle', italic: true })}
  ${cell(gx + cw + gap, gy, 'Assisted', '/session-handover:pickup-assisted', 'Fills gaps, then asks you once.', 'For when you are at the keyboard.', 'chat')}
  ${cell(gx, gy + ch + gap, 'Quick', '/session-handover:pickup-quick', 'Starts at once from the handover.', 'For work the document fully covers.', 'bolt')}
  ${cell(gx + cw + gap, gy + ch + gap, 'Auto', '/session-handover:pickup-auto', 'Fills gaps itself, logs its choices.', 'For when you are away.', 'moon')}
  ${t(gx + cw / 2, gy + 2 * ch + gap + 46, 'Doesn’t read the old thread', { size: 18, weight: 600, anchor: 'middle' })}
  ${t(gx + cw * 1.5 + gap, gy + 2 * ch + gap + 46, 'Reads the old thread', { size: 18, weight: 600, anchor: 'middle' })}`, {
    seed: 2.9,
    title: 'Pickup modes: quick reads no thread and never asks; auto reads the thread and never asks; assisted reads the thread and asks only if gaps remain.',
    glows: [[1050, 520, 230, C.teal, 0.18], [150, 150, 180, C.tealDim, 0.2]],
  });
}

// 4. Gap-filling ladder
{
  const W = 1200, H = 640, base = 590, sw = 192, sg = 14, x0 = 150;
  const steps = [
    [['The handover', 'and memory'], 'always read first', 150, ['all modes'], 0.16],
    [['Ask the old', 'session'], 'if it is still open', 195, ['auto', 'assisted'], 0.24],
    [['Search the old', 'thread'], 'facts, with thread.js', 240, ['auto', 'assisted'], 0.32],
    [['Revive the old', 'session'], 'if closed, reloads all', 290, ['auto', 'assisted'], 0.42],
    [['Ask you'], 'once, 4 questions max', 340, ['assisted'], 0, true],
  ];
  const body = steps.map(([label, sub, h, modes, op, you], i) => {
    const x = x0 + i * (sw + sg), y = base - h;
    let tx = x + 18;
    const tags = modes.map((m) => { const s = tag(tx, base - 40, m, { col: you ? C.amber : C.tealLight }); tx += m.length * 13 * 0.62 + 26; return s; }).join('');
    const fill = you
      ? `<rect x="${x}" y="${y}" width="${sw}" height="${h}" rx="12" fill="${C.amber}" fill-opacity="0.1" stroke="${C.amber}" stroke-opacity="0.55"/>`
      : `<rect x="${x}" y="${y}" width="${sw}" height="${h}" rx="12" fill="${C.teal}" fill-opacity="${op}"/>`;
    return `${box(x, y, sw, h, { rx: 12, fill: C.win })}${fill}
      ${label.map((l, k) => t(x + 18, y + 34 + k * 22, l, { size: 17, weight: 700, fill: you ? C.amber : C.text })).join('')}
      ${t(x + 18, y + 34 + label.length * 22 + 6, sub, { size: 14, fill: C.muted })}
      ${tags}`;
  }).join('');
  images['gap-ladder.svg'] = doc(W, H, `
  ${heading(64, 'How the new session fills gaps', 'It starts with the cheapest source and climbs only when it must.')}
  <line x1="104" y1="${base}" x2="104" y2="214" stroke="${C.muted}" stroke-width="2" marker-end="url(#ah-muted)"/>
  ${t(96, base - 4, 'low', { size: 14, fill: C.muted, anchor: 'end' })}${t(96, 232, 'high', { size: 14, fill: C.muted, anchor: 'end' })}
  <text transform="translate(80 ${(base + 214) / 2}) rotate(-90)" font-family="${SANS}" font-size="16" font-weight="600" fill="${C.text}" text-anchor="middle">Cost to fill a gap</text>
  ${body}
  <line x1="${x0}" y1="${base}" x2="${x0 + 5 * (sw + sg) - sg}" y2="${base}" stroke="${C.line}" stroke-width="2"/>
  ${t(x0, base + 34, 'Quick mode stops at the first step. The last step costs your time, not tokens.', { size: 15, fill: C.muted })}`, {
    seed: 4.2,
    title: 'Gap filling order: handover and memory, ask the old session, search the old thread, revive the old session, then ask you (assisted only).',
    glows: [[1000, 260, 230, C.amber, 0.08], [300, 560, 220, C.teal, 0.16]],
  });
}

// 5. Message delivery grid
{
  const W = 1200, H = 600, gx = 330, gy = 196, cw = 270, ch = 136, g = 14;
  const tick = (x, y) => `<circle cx="${x}" cy="${y}" r="18" fill="${C.teal}" fill-opacity="0.18"/><path d="M${x - 8} ${y} l6 6 l11 -12" fill="none" stroke="${C.tealLight}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  const clock = (x, y) => `<circle cx="${x}" cy="${y}" r="18" fill="${C.amber}" fill-opacity="0.18"/><circle cx="${x}" cy="${y}" r="10" fill="none" stroke="${C.amber}" stroke-width="2.4"/><path d="M${x} ${y - 6} v6 l4 3" fill="none" stroke="${C.amber}" stroke-width="2.4" stroke-linecap="round"/>`;
  const ok = (x, y) => `${box(x, y, cw, ch, { rx: 12 })}${tick(x + 44, y + 58)}${t(x + 74, y + 64, 'Delivered', { size: 21, weight: 700, fill: C.tealLight })}${t(x + 74, y + 90, 'same kind of mode', { size: 15, fill: C.muted })}`;
  const held = (x, y) => `${box(x, y, cw, ch, { rx: 12 })}${clock(x + 44, y + 58)}${t(x + 74, y + 64, 'Held for approval', { size: 21, weight: 700, fill: C.amber })}${t(x + 74, y + 90, 'dropped after 5 minutes', { size: 15, fill: C.muted })}`;
  images['delivery.svg'] = doc(W, H, `
  ${heading(64, 'Will the message get through?', 'By default it depends on both sessions’ permission modes.')}
  ${t(gx + cw / 2, gy - 44, 'Receiver: prompting mode', { size: 17, weight: 600, anchor: 'middle' })}${t(gx + cw / 2, gy - 20, 'default, acceptEdits, auto', { size: 14, fill: C.muted, anchor: 'middle' })}
  ${t(gx + cw * 1.5 + g, gy - 44, 'Receiver: bypass permissions', { size: 17, weight: 600, anchor: 'middle' })}
  ${t(gx - 24, gy + 62, 'Sender: prompting mode', { size: 17, weight: 600, anchor: 'end' })}${t(gx - 24, gy + 86, 'default, acceptEdits, auto', { size: 14, fill: C.muted, anchor: 'end' })}
  ${t(gx - 24, gy + ch + g + 70, 'Sender: bypass permissions', { size: 17, weight: 600, anchor: 'end' })}
  ${ok(gx, gy)}${held(gx + cw + g, gy)}
  ${held(gx, gy + ch + g)}${ok(gx + cw + g, gy + ch + g)}
  ${box(910, gy, 250, 2 * ch + g, { rx: 12, fill: C.win })}
  ${t(932, gy + 40, 'Or accept all', { size: 19, weight: 700 })}${t(932, gy + 64, 'local messages', { size: 19, weight: 700 })}
  ${t(932, gy + 98, 'In ~/.claude/settings.json:', { size: 15, fill: C.muted })}
  <rect x="932" y="${gy + 114}" width="206" height="66" rx="8" fill="${C.bg}" fill-opacity="0.7"/>
  ${t(946, gy + 141, '"crossSessionInbound":', { size: 14, mono: true, fill: C.tealLight })}${t(946, gy + 164, '  "accept"', { size: 14, mono: true, fill: C.amber })}
  ${t(932, gy + 214, 'A message can never', { size: 15, fill: C.muted })}${t(932, gy + 236, 'approve a permission.', { size: 15, fill: C.muted })}
  ${t(64, H - 40, 'This applies both ways: to the handover and to the questions the new session sends back.', { size: 15, fill: C.muted })}`, {
    seed: 5.6,
    title: 'Cross-session message delivery: delivered when both sessions use the same kind of permission mode, held for approval otherwise, unless crossSessionInbound is set to accept.',
    glows: [[1040, 420, 220, C.teal, 0.16], [200, 520, 200, C.tealDim, 0.2]],
  });
}

// 6 and 7. Terminal mockups with annotations
function terminal(W, H, title, lines, notes, seed, alt) {
  const tx = 60, ty = 56, tw = 780, th = H - 112, lh = 29;
  const body = lines.map((ln, i) => (ln ? spans(tx + 28, ty + 82 + i * lh, ln, { size: 17, mono: true }) : '')).join('');
  const ann = notes.map(([row, n, l1, l2], i) => {
    const y = ty + 76 + row * lh, ny = 120 + i * 120;
    return `<path d="M${tx + tw - 16} ${y} C ${tx + tw + 30} ${y}, ${tx + tw + 20} ${ny}, 880 ${ny}" fill="none" stroke="${C.amber}" stroke-width="1.6" opacity="0.8"/>
      <circle cx="${tx + tw - 16}" cy="${y}" r="4" fill="${C.amber}"/>
      ${dot(900, ny, n, C.amber, C.bg)}
      ${t(926, ny - 4, l1, { size: 17, weight: 600 })}${t(926, ny + 20, l2, { size: 15, fill: C.muted })}`;
  }).join('');
  return doc(W, H, `${windowFrame(tx, ty, tw, th, title)}${body}${ann}`, {
    seed, title: alt, glows: [[1000, 150, 220, C.teal, 0.14], [300, H, 220, C.tealDim, 0.2]],
  });
}
const P = C.tealLight, M = C.muted, A = C.amber;
images['ui-pickup.svg'] = terminal(1200, 470, 'New session  ·  my-app', [
  [['> ', { fill: P }], ['/session-handover:pickup-auto', { fill: C.text }]],
  null,
  [['Waiting for a handover (mode: auto).']],
  [['Your key: '], ['3749107b-851f-4344-8b84-e181bef592e5', { fill: A, weight: 700 }]],
  [['In the session you are retiring, run:', { fill: M }]],
  [['/session-handover:retire 3749107b-851f-4344-8b84-…', { fill: P }]],
  null,
  [['Setup check: ', { fill: A }], ['crossSessionInbound is not set.']],
  [['Delivery needs both sessions in the same kind', { fill: M }]],
  [['of permission mode.', { fill: M }]],
], [
  [3, '1', 'This is the key', 'the new session’s ID'],
  [5, '2', 'Paste this line', 'into the session you are retiring'],
  [7, '3', 'Setup check', 'it warns, it never changes settings'],
], 6.3, 'The pickup session waiting: it shows its key, the retire command to paste, and a setup warning.');

images['ui-retire.svg'] = terminal(1200, 520, 'Old session  ·  my-app', [
  [['> ', { fill: P }], ['/session-handover:retire 3749107b-851f-…', { fill: C.text }]],
  null,
  [['Found the pickup session my-app-2 in this folder.']],
  null,
  [['When should this session hand over?', { weight: 700 }]],
  [['> 1. At the next checkpoint (Recommended)', { fill: A, weight: 700 }]],
  [['     Migration tests pass and are committed.', { fill: M }]],
  [['  2. Now']],
  [['  3. When the current task is done']],
  [['  4. At a clock time']],
  [['  5. Type your own timing', { fill: M }]],
], [
  [5, '1', 'Real work, not steps', 'options name what it is doing'],
  [9, '2', 'A clock time', 'fires while this session is open'],
  [10, '3', 'Your own timing', 'anything you agree on works'],
], 7.1, 'The retiring session asks when to hand over: at the next checkpoint, now, when the task is done, or at a clock time.');

for (const [name, svg] of Object.entries(images)) fs.writeFileSync(path.join(__dirname, name), svg);
console.log(Object.keys(images).join('\n'));
