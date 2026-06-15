import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { HttpError } from '../../utils/httpError';
import { mapMysqlDuplicateToHttpError } from '../../utils/mapMysqlError';

describe('mapMysqlError', () => {
  test('maps users.email duplicate to 409', () => {
    const err = mapMysqlDuplicateToHttpError({
      code: 'ER_DUP_ENTRY',
      errno: 1062,
      sqlMessage: "Duplicate entry 'x' for key 'users.email'",
    });
    assert.ok(err instanceof HttpError);
    assert.equal(err.statusCode, 409);
    assert.match(err.message, /email/i);
  });

  test('maps generic duplicate to 409', () => {
    const err = mapMysqlDuplicateToHttpError({
      code: 'ER_DUP_ENTRY',
      errno: 1062,
      sqlMessage: 'Duplicate entry',
    });
    assert.ok(err instanceof HttpError);
    assert.equal(err.statusCode, 409);
  });

  test('returns null for non-duplicate errors', () => {
    assert.equal(mapMysqlDuplicateToHttpError({ code: 'OTHER' }), null);
    assert.equal(mapMysqlDuplicateToHttpError(null), null);
  });
});
