const { it } = require('node:test')
const assert = require('node:assert/strict')
const { META, output } = require('../')

// just to show how this would be implemented in consumers
const getMeta = (...args) => {
  let meta = {}
  const lastArg = args[args.length - 1]
  if (
    lastArg &&
    typeof lastArg === 'object' &&
    Object.prototype.hasOwnProperty.call(lastArg, META)
  ) {
    meta = args.pop()
  }
  return [meta, ...args]
}

// an example of wrapping a handler
const wrapMeta = (handler) => (level, ...args) => handler(level, ...getMeta(...args))

it('meta', t => {
  const handler = t.mock.fn((level, ...rawArgs) => {
    const [meta, ...args] = getMeta(...rawArgs)
    assert.equal(level, 'standard')
    assert.ok(meta.force)
    assert.deepStrictEqual(args, ['arg1', 'arg2'])
  })
  process.once('output', handler)
  t.after(() => process.off('output', handler))

  output.standard('arg1', 'arg2', { [META]: 0, force: true })
  assert.equal(handler.mock.callCount(), 1)
})

it('wrap handler', t => {
  const handler = t.mock.fn(wrapMeta((level, meta, ...args) => {
    assert.equal(level, 'standard')
    assert.ok(meta.force)
    assert.deepStrictEqual(args, ['arg1', { META: true }])
  }))
  process.once('output', handler)
  t.after(() => process.off('output', handler))

  output.standard('arg1', { META: true }, { [META]: null, force: true })
  assert.equal(handler.mock.callCount(), 1)
})
