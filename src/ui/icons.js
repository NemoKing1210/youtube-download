/**
 * Inline SVG icons. Stroke-based by default, 24×24, inherit currentColor.
 *
 * `icon(name)` returns markup for tests and static use; `iconElement(name)`
 * builds real DOM nodes. The UI uses the latter because YouTube enforces
 * Trusted Types, which forbids assigning HTML strings to `innerHTML`.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const SHAPES = {
  download: [
    [
      'path',
      {
        d: 'M12 3v11m0 0 4.2-4.2M12 14 7.8 9.8M5 16.5V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2.5',
      },
    ],
  ],
  // Same silhouette as YouTube's own download icon, for the action bar.
  downloadFilled: [
    [
      'path',
      {
        d: 'M12 2a1 1 0 0 0-1 1v11.586L6.707 10.293a1 1 0 1 0-1.414 1.414L12 18.414l6.707-6.707a1 1 0 1 0-1.414-1.414L13 14.586V3a1 1 0 0 0-1-1Zm7 18H5a1 1 0 0 0 0 2h14a1 1 0 0 0 0-2Z',
      },
    ],
  ],
  image: [
    ['rect', { x: '3', y: '4', width: '18', height: '16', rx: '2' }],
    ['circle', { cx: '8.5', cy: '9.5', r: '1.5' }],
    ['path', { d: 'm21 15-5-5L5 20' }],
  ],
  copy: [
    ['rect', { x: '9', y: '9', width: '11', height: '11', rx: '2' }],
    ['path', { d: 'M15 5H6a2 2 0 0 0-2 2v9' }],
  ],
  video: [
    ['rect', { x: '3', y: '5', width: '18', height: '14', rx: '2' }],
    ['path', { d: 'm10 9 5 3-5 3z' }],
  ],
  audio: [
    ['path', { d: 'M9 18V5l10-2v13' }],
    ['circle', { cx: '6.5', cy: '18', r: '2.5' }],
    ['circle', { cx: '16.5', cy: '16', r: '2.5' }],
  ],
  gear: [
    ['circle', { cx: '12', cy: '12', r: '3' }],
    [
      'path',
      {
        d: 'M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.64 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.07.23.18.44.34.62H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.38Z',
      },
    ],
  ],
  close: [['path', { d: 'M6 6l12 12M18 6 6 18' }]],
  back: [['path', { d: 'M15 18l-6-6 6-6' }]],
  chevron: [['path', { d: 'm6 9 6 6 6-6' }]],
  globe: [
    ['circle', { cx: '12', cy: '12', r: '9' }],
    ['path', { d: 'M3 12h18' }],
    [
      'path',
      {
        d: 'M12 3c2.5 2.5 4 5.6 4 9s-1.5 6.5-4 9c-2.5-2.5-4-5.6-4-9s1.5-6.5 4-9Z',
      },
    ],
  ],
  check: [['path', { d: 'm5 13 4 4L19 7' }]],
  error: [
    ['circle', { cx: '12', cy: '12', r: '9' }],
    ['path', { d: 'M12 8v5M12 16h.01' }],
  ],
  spinner: [
    ['circle', { cx: '12', cy: '12', r: '9', opacity: '.25' }],
    ['path', { d: 'M21 12a9 9 0 0 0-9-9' }],
  ],
};

const FILLED = new Set(['downloadFilled']);

function resolve(name) {
  return SHAPES[name] ? name : 'download';
}

function paintFor(name) {
  return FILLED.has(name)
    ? { fill: 'currentColor', stroke: 'none' }
    : {
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1.8',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      };
}

/** Markup form, kept for tests and static contexts. */
export function icon(name) {
  const key = resolve(name);
  const shapes = SHAPES[key]
    .map(([tag, attrs]) => {
      const rendered = Object.entries(attrs)
        .map(([attr, value]) => `${attr}="${value}"`)
        .join(' ');
      return `<${tag} ${rendered}/>`;
    })
    .join('');

  const paint = Object.entries(paintFor(key))
    .map(([attr, value]) => `${attr}="${value}"`)
    .join(' ');

  return `<svg xmlns="${SVG_NS}" viewBox="0 0 24 24" ${paint} aria-hidden="true" focusable="false">${shapes}</svg>`;
}

/** A fresh SVG element for the UI. Never touches innerHTML. */
export function iconElement(name, doc = document) {
  const key = resolve(name);
  const svg = doc.createElementNS(SVG_NS, 'svg');

  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (const [attr, value] of Object.entries(paintFor(key))) {
    svg.setAttribute(attr, value);
  }

  for (const [tag, attrs] of SHAPES[key]) {
    const shape = doc.createElementNS(SVG_NS, tag);
    for (const [attr, value] of Object.entries(attrs)) {
      shape.setAttribute(attr, value);
    }
    svg.append(shape);
  }

  return svg;
}

export const iconNames = Object.freeze(Object.keys(SHAPES));
