const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { input } = require('../')

describe('read', () => {
  it('will await promise', async t => {
    const handler = (level, resolve, reject, ...args) => {
      assert.equal(level, 'read')
      assert.deepStrictEqual(args, [1, 2, 3])
      setTimeout(() => resolve('done'), 100)
    }
    process.once('input', handler)
    t.after(() => process.off('input', handler))

    assert.equal(await input.read(1, 2, 3), 'done')
  })

  it('can reject promise', async t => {
    const handler = (level, resolve, reject, ...args) => {
      assert.equal(level, 'read')
      assert.deepStrictEqual(args, [1, 2, 3])
      setTimeout(() => reject(new Error('not ok')), 100)
    }
    process.once('input', handler)
    t.after(() => process.off('input', handler))

    await assert.rejects(input.read(1, 2, 3), { message: 'not ok' })
  })
})

describe('start and end', () => {
  it('returns function to stop', t => {
    const called = []
    const handler = (level) => called.push(level)

    process.on('input', handler)
    t.after(() => process.off('input', handler))

    input.start()()
    assert.deepStrictEqual(called, ['start', 'end'])
  })

  it('sync callback', () => {
    const res = input.start((...args) => {
      assert.deepStrictEqual(args, [], 'get no args')
      return 1
    })
    assert.equal(res, 1)
  })

  it('async callback', async () => {
    const res = await input.start((...args) => {
      assert.deepStrictEqual(args, [], 'get no args')
      return Promise.resolve(1)
    })
    assert.equal(res, 1)
  })

  it('async callback that errors', async t => {
    const called = []
    const handler = (level) => called.push(level)

    process.on('input', handler)
    t.after(() => process.off('input', handler))

    await assert.rejects(input.start(() => {
      return Promise.reject(new Error('not ok'))
    }), { message: 'not ok' })

    assert.deepStrictEqual(called, ['start', 'end'])
  })

  it('sync no callback but args', t => {
    const called = []
    const handler = (level, ...args) => called.push([level, ...args])

    process.on('input', handler)
    t.after(() => process.off('input', handler))

    const end = input.start({ silent: true })
    end()
    assert.deepStrictEqual(called, [
      ['start', { silent: true }],
      ['end', { silent: true }],
    ])
  })

  it('async no callback but args', async t => {
    const called = []
    const handler = (level, ...args) => called.push([level, ...args])

    process.on('input', handler)
    t.after(() => process.off('input', handler))

    const end = await input.start({ silent: true })
    end()
    assert.deepStrictEqual(called, [
      ['start', { silent: true }],
      ['end', { silent: true }],
    ])
  })
})
