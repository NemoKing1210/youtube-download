import test from 'node:test';
import assert from 'node:assert/strict';

import { watchSlots } from '../src/ui/launcher.js';

test('watch pages with both bars get the action and controls buttons', () => {
  assert.deepEqual(
    watchSlots({ actionBar: true, controls: true, player: true }),
    ['action', 'controls'],
  );
});

test('a missing action bar keeps the player-controls button', () => {
  assert.deepEqual(
    watchSlots({ actionBar: false, controls: true, player: true }),
    ['controls'],
  );
});

test('a missing player controls bar keeps the action-bar button', () => {
  assert.deepEqual(watchSlots({ actionBar: true, controls: false }), ['action']);
});

test('the overlay is used only when both bars are missing', () => {
  assert.deepEqual(
    watchSlots({ actionBar: false, controls: false, player: true }),
    ['overlay'],
  );
});

test('nothing is mounted when there is no player and no bars', () => {
  assert.deepEqual(watchSlots(), []);
});
