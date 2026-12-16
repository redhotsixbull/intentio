import { version } from 'react';
import { describe, expect, it } from 'vitest';

// CI runs the suite once per React in its matrix and sets
// EXPECT_REACT_MAJOR for the legs that swap React in. Without this, a broken
// swap step would leave a "react 18" leg quietly testing whatever the lockfile
// pins — and the floor it exists to check would go unchecked.
describe('the React under test', () => {
  const expected = process.env.EXPECT_REACT_MAJOR;

  it.runIf(Boolean(expected))('is the major this CI leg claims to test', () => {
    expect(version.split('.')[0]).toBe(expected);
  });

  it('is at least the peerDependencies floor', () => {
    expect(Number(version.split('.')[0])).toBeGreaterThanOrEqual(18);
  });
});
