import test from 'node:test';
import assert from 'node:assert/strict';

test('the menu module loads without a DOM and exposes its API', async () => {
  const menu = await import('../src/ui/menu.js');

  assert.equal(typeof menu.openMenu, 'function');
  assert.equal(typeof menu.closeMenu, 'function');
  assert.equal(typeof menu.toggleMenu, 'function');
  assert.equal(typeof menu.isMenuOpen, 'function');
  assert.equal(menu.isMenuOpen(), false);
});

test('closing a menu that was never opened is a no-op', async () => {
  const { closeMenu, isMenuOpen } = await import('../src/ui/menu.js');
  assert.doesNotThrow(() => closeMenu());
  assert.equal(isMenuOpen(), false);
});

test('the launcher module loads and exposes startLauncher', async () => {
  const launcher = await import('../src/ui/launcher.js');
  assert.equal(typeof launcher.startLauncher, 'function');
});

test('the feature registry has the expected shape', async () => {
  const { features } = await import('../src/features/index.js');
  assert.deepEqual(
    features.map((feature) => feature.id),
    ['frame', 'thumbnail', 'video'],
  );

  for (const feature of features) {
    assert.equal(typeof feature.titleKey, 'string');
    assert.equal(typeof feature.buildItems, 'function');
  }
});
