const test = require('node:test')
const assert = require('node:assert/strict')
const { pageParameters, positiveInteger, email } = require('../api/lib/validation')

test('pagination rejects invalid and excessive values', () => {
  assert.deepEqual(pageParameters({ page: '2', limit: '50' }), { page: 2, limit: 50 })
  assert.equal(pageParameters({ page: '-1' }), null)
  assert.equal(pageParameters({ limit: '101' }), null)
  assert.equal(positiveInteger('abc', 1), null)
})

test('email is normalized and validated', () => {
  assert.equal(email(' Person@Example.com '), 'person@example.com')
  assert.equal(email('not-an-email'), null)
})
