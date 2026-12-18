import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWavyArcPath, getStaggerDelay, getTabDirection } from './motion';

test('getTabDirection returns forward, backward, or 0 for tabs', () => {
  assert.equal(getTabDirection('quest', 'timer'), 1);
  assert.equal(getTabDirection('quest', 'explore'), 1);
  assert.equal(getTabDirection('explore', 'quest'), -1);
  assert.equal(getTabDirection('scrapbook', 'timer'), -1);
  assert.equal(getTabDirection('timer', 'timer'), 0);
});

test('getStaggerDelay steps by 30ms and caps cleanly', () => {
  assert.equal(getStaggerDelay(0), 0);
  assert.equal(getStaggerDelay(1), 0.03);
  assert.equal(getStaggerDelay(4), 0.12);
  assert.equal(getStaggerDelay(50), 0.36);
});

test('buildWavyArcPath returns empty string at zero progress and closed wavy loop at full progress', () => {
  assert.equal(buildWavyArcPath({ cx: 106, cy: 106, radius: 92, progress: 0 }), '');

  const halfA = buildWavyArcPath({
    cx: 106,
    cy: 106,
    radius: 92,
    progress: 0.5,
    amplitude: 3.5,
    phase: 0,
  });
  const halfB = buildWavyArcPath({
    cx: 106,
    cy: 106,
    radius: 92,
    progress: 0.5,
    amplitude: 3.5,
    phase: Math.PI / 2,
  });

  assert.ok(halfA.startsWith('M '));
  assert.ok(halfA.includes(' L '));
  assert.equal(halfA.endsWith('Z'), false);
  assert.notEqual(halfA, halfB);

  const full = buildWavyArcPath({
    cx: 106,
    cy: 106,
    radius: 92,
    progress: 1,
    amplitude: 3.5,
    phase: 1,
  });
  assert.ok(full.endsWith('Z'));
});
