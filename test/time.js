const assert = require('node:assert/strict')
const { test } = require('node:test')
const { time } = require('../')

test('time returns function to stop timer', t => {
  const called = []
  const handler = (...args) => called.push(args)

  process.on('time', handler)
  t.after(() => process.off('time', handler))

  time.start('timerName')()
  assert.deepStrictEqual(called, [['start', 'timerName'], ['end', 'timerName']])
})

test('time can run a sync callback', () => {
  const res = time.start('timerName', (...args) => {
    assert.deepStrictEqual(args, [], 'get no args')
    return 1
  })
  assert.equal(res, 1)
})

test('time can run an async callback', async () => {
  const res = await time.start('timerName', (...args) => {
    assert.deepStrictEqual(args, [], 'get no args')
    return Promise.resolve(1)
  })
  assert.equal(res, 1)
})

test('time can run an async callback that errors', async t => {
  const called = {}
  const handler = (level) => called[level] = true

  process.on('time', handler)
  t.after(() => process.off('time', handler))

  await assert.rejects(time.start('timerName', () => {
    return Promise.reject(new Error('not ok'))
  }), { message: 'not ok' })

  assert.ok(called.start)
  assert.ok(called.end)
})
