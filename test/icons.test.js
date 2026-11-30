import test from 'node:test';
import assert from 'node:assert/strict';

import { icon, iconElement } from '../src/ui/icons.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function fakeDocument() {
  return {
    createElementNS(namespaceURI, tagName) {
      return {
        namespaceURI,
        tagName,
        attrs: {},
        children: [],
        setAttribute(name, value) {
          this.attrs[name] = value;
        },
        append(...nodes) {
          this.children.push(...nodes);
        },
      };
    },
  };
}

test('the filled download icon paints with currentColor instead of an outline', () => {
  const svg = icon('downloadFilled');

  assert.match(svg, /fill="currentColor"/);
  assert.match(svg, /stroke="none"/);
});

test('stroke icons keep the outline and no fill', () => {
  const svg = icon('download');

  assert.match(svg, /fill="none"/);
  assert.match(svg, /stroke="currentColor"/);
});

test('iconElement builds SVG nodes in the SVG namespace without HTML strings', () => {
  const svg = iconElement('downloadFilled', fakeDocument());

  assert.equal(svg.tagName, 'svg');
  assert.equal(svg.namespaceURI, SVG_NS);
  assert.equal(svg.attrs.fill, 'currentColor');
  assert.equal(svg.attrs.stroke, 'none');
  assert.equal(svg.children.length, 1);
  assert.equal(svg.children[0].tagName, 'path');
  assert.ok(svg.children[0].attrs.d.startsWith('M12 2'));
});

test('iconElement falls back to the default download icon', () => {
  const svg = iconElement('does-not-exist', fakeDocument());
  assert.equal(svg.children[0].tagName, 'path');
  assert.match(svg.children[0].attrs.d, /M12 3/);
});
