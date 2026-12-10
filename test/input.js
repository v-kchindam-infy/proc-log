const assert = require('node:assert/strict')
const { test } = require('node:test')
const { input } = require('../')

test('read', async t => {
  await t.test('will await promise', async t => {
    const handler = (level, resolve, reject, ...args) => {
      assert.equal(level, 'read')
      assert.deepStrictEqual(args, [1, 2, 3])
      setTimeout(() => resolve('done'), 100)
    }
    process.once('input', handler)
    t.after(() => process.off('input', handler))

    assert.equal(await input.read(1, 2, 3), 'done')
  })

  await t.test('can reject promise', async t => {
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

test('start and end', async t => {
  await t.test('returns function to stop', t => {
    const called = []
    const handler = (...args) => called.push(args)

    process.on('input', handler)
    t.after(() => process.off('input', handler))

    input.start()()
    assert.deepStrictEqual(called, [['start'], ['end']])
  })

  await t.test('sync callback', () => {
    const res = input.start((...args) => {
      assert.deepStrictEqual(args, [], 'get no args')
      return 1
    })
    assert.equal(res, 1)
  })

  await t.test('async callback', async () => {
    const res = await input.start((...args) => {
      assert.deepStrictEqual(args, [], 'get no args')
      return Promise.resolve(1)
    })
    assert.equal(res, 1)
  })

  await t.test('async callback that errors', async t => {
    const called = {}
    const handler = (level) => called[level] = true

    process.on('input', handler)
    t.after(() => process.off('input', handler))

    await assert.rejects(input.start(() => {
      return Promise.reject(new Error('not ok'))
    }), { message: 'not ok' })

    assert.ok(called.start)
    assert.ok(called.end)
  })

  await t.test('sync no callback but args', t => {
    const called = []
    const handler = (...args) => called.push(args)

    process.on('input', handler)
    t.after(() => process.off('input', handler))

    const end = input.start({ silent: true })
    end()
    assert.deepStrictEqual(called, [
      ['start', { silent: true }],
      ['end', { silent: true }],
    ])
  })

  await t.test('async no callback but args', async t => {
    const called = []
    const handler = (...args) => called.push(args)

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
