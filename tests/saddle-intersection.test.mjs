import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

// Execute the exact saddle calculation shipped to the app, not a reimplementation.
const source = readFileSync(new URL('../public/saddle.js', import.meta.url), 'utf8');
const context = vm.createContext({});
vm.runInContext(source, context, { filename: 'public/saddle.js' });
const build = context.saddleBuildAngledIntersectionPoints;
assert.equal(typeof build, 'function');

function pattern(degrees, allowance = 0) {
  const R = 3.0; // 6-inch OD header (geometry test units: inches)
  const r = 1.0; // 2-inch OD branch
  return build(R, r, degrees * Math.PI / 180, 16, 2 * Math.PI * r, allowance);
}

test('90-degree centered intersection remains symmetric', () => {
  const points = pattern(90);
  for (let i = 1; i < 16; i++) {
    assert.ok(Math.abs(points[i].cut - points[16 - i].cut) < 1e-9);
  }
});

for (const angle of [30, 45, 60, 90]) {
  test(`${angle}-degree intersection produces finite nonnegative wrapped ordinates`, () => {
    const points = pattern(angle);
    assert.equal(points.length, 16);
    assert.ok(points.every(p => Number.isFinite(p.cut) && p.cut >= -1e-9));
    assert.ok(Math.abs(Math.min(...points.map(p => p.cut))) < 1e-9);
    assert.equal(points[0].wrap, 0);
    assert.ok(points.every((p, i) => i === 0 || p.wrap > points[i - 1].wrap));
  });
}

test('45-degree intersection is not a mirrored normal saddle', () => {
  const points = pattern(45);
  assert.ok(Math.abs(points[4].cut - points[12].cut) > 0.1);
});

test('cutback allowance adds a constant to each ordinate', () => {
  const without = pattern(45);
  const withAllowance = pattern(45, 0.125);
  without.forEach((p, i) => {
    assert.ok(Math.abs(withAllowance[i].cut - p.cut - 0.125) < 1e-9);
  });
});
