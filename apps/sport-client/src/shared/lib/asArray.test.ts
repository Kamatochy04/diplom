import { describe, expect, it } from 'vitest';

import { asArray } from './asArray';

describe('asArray', () => {
  it('returns arrays unchanged', () => {
    const value = [1, 2, 3];

    expect(asArray<number>(value)).toBe(value);
  });

  it('unwraps Strapi-like data arrays', () => {
    expect(asArray<string>({ data: ['football', 'basketball'] })).toEqual(['football', 'basketball']);
  });

  it('returns an empty array for non-array values', () => {
    expect(asArray(null)).toEqual([]);
    expect(asArray({ data: { id: 1 } })).toEqual([]);
    expect(asArray('not-array')).toEqual([]);
  });
});
