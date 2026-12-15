import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseStored, resolveTheme, CHOICES } from '../src/features/light-mode/logic';

test('only the three known choices are read back from storage', () => {
  for (const ok of CHOICES) assert.equal(parseStored(ok), ok);
  for (const junk of ['', 'Light', 'auto', 'blue', null, undefined, 0, {}, ['dark']]) {
    assert.equal(parseStored(junk), null, `junk ${JSON.stringify(junk)} must be ignored`);
  }
});

test('with nothing saved the site is dark, even when the device asks for light', () => {
  assert.equal(resolveTheme(null, false), 'dark');
  assert.equal(resolveTheme(null, true), 'dark');
});

test('Dark stays dark and Light stays light, whatever the device says', () => {
  assert.equal(resolveTheme('dark', true), 'dark');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme('light', false), 'light');
  assert.equal(resolveTheme('light', true), 'light');
});

test('System follows the device both ways', () => {
  assert.equal(resolveTheme('system', true), 'light');
  assert.equal(resolveTheme('system', false), 'dark');
});

test('junk in storage falls back to dark', () => {
  assert.equal(resolveTheme(parseStored('nonsense'), true), 'dark');
});
