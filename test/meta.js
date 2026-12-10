const assert = require('node:assert/strict')
const { test } = require('node:test')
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

test('meta', t => {
  t.plan(3)
  const handler = (level, ...rawArgs) => {
    const [meta, ...args] = getMeta(...rawArgs)
    t.assert.equal(level, 'standard')
    t.assert.ok(meta.force)
    t.assert.deepStrictEqual(args, ['arg1', 'arg2'])
  }
  process.once('output', handler)
  t.after(() => process.off('output', handler))

  output.standard('arg1', 'arg2', { [META]: 0, force: true })
})

test('wrap handler', t => {
  const events = []
  const handler = wrapMeta((...args) => events.push(args))
  process.once('output', handler)
  t.after(() => process.off('output', handler))

  output.standard('arg1', { META: true }, { [META]: null, force: true })
  assert.deepStrictEqual(events, [
    ['standard', { [META]: null, force: true }, 'arg1', { META: true }],
  ])
})
