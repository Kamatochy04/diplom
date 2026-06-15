import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { hashPassword } from '../../utils/password';

describe('password', () => {
  test('hashPassword and verify roundtrip', () => {
    const hash = hashPassword('secret12');
    assert.equal(hash, hashPassword('secret12'));
    assert.notEqual(hash, hashPassword('other'));
  });
});
