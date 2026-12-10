const { it } = require('node:test')
const assert = require('node:assert/strict')
const { time } = require('../')

it('time returns function to stop timer', t => {
  const called = []
  const handler = (actual, name) => {
    assert.equal(name, 'timerName')
    called.push(actual)
  }

  process.on('time', handler)
  t.after(() => process.off('time', handler))

  time.start('timerName')()
  assert.deepStrictEqual(called, ['start', 'end'])
})

it('time can run a sync callback', () => {
  const res = time.start('timerName', (...args) => {
    assert.deepStrictEqual(args, [], 'get no args')
    return 1
  })
  assert.equal(res, 1)
})

it('time can run an async callback', async () => {
  const res = await time.start('timerName', (...args) => {
    assert.deepStrictEqual(args, [], 'get no args')
    return Promise.resolve(1)
  })
  assert.equal(res, 1)
})

it('time can run an async callback that errors', async t => {
  const called = []
  const handler = (level) => called.push(level)

  process.on('time', handler)
  t.after(() => process.off('time', handler))

  await assert.rejects(time.start('timerName', () => {
    return Promise.reject(new Error('not ok'))
  }), { message: 'not ok' })

  assert.deepStrictEqual(called, ['start', 'end'])
})
