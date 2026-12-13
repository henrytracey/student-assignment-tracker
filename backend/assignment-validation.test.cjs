const test = require('node:test');
const assert = require('node:assert/strict');
const { isValidTitle } = require('./assignment-validation.cjs');

test('rejects a title containing only spaces', () => {
  assert.equal(isValidTitle('   '), false);
});

test('accepts a title with text', () => {
  assert.equal(isValidTitle('Cloud project'), true);
});
