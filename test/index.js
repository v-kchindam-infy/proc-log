const assert = require('node:assert/strict')
const { test } = require('node:test')
const procLog = require('../')

const expectedLevels = {
  output: ['standard', 'error', 'buffer', 'flush'],
  log: ['notice', 'error', 'warn', 'info', 'verbose', 'http', 'silly', 'timing', 'pause', 'resume'],
  time: ['start', 'end'],
  input: ['start', 'end', 'read'],
}

test('exports all known methods', () => {
  assert.deepStrictEqual(Object.keys(procLog), ['META', ...Object.keys(expectedLevels)])
})

for (const method in procLog) {
  if (method === 'META') {
    test(method, () => {
      assert.equal(typeof procLog[method], 'symbol')
    })
    continue
  }

  test(method, async t => {
    const log = procLog[method]
    const { LEVELS, KEYS } = log

    assert.deepStrictEqual(LEVELS, expectedLevels[method], `${method} levels`)
    assert.deepStrictEqual(KEYS, Object.fromEntries(
      expectedLevels[method].map(level => [level, level])
    ), `${method} keys`)

    assert.deepStrictEqual(Object.keys(KEYS), LEVELS, 'all keys are in levels')
    assert.deepStrictEqual(Object.values(KEYS), LEVELS, 'all values are in levels')

    await t.test(`all ${method}.LEVELS have a function in ${method}`, async t => {
      for (const level of LEVELS) {
        await t.test(level, t => {
          assert.equal(typeof log[level], 'function')

          const events = []
          const handler = (...args) => events.push(args)
          process.on(method, handler)
          t.after(() => process.off(method, handler))

          log[level](1, 'two', [3], { 4: 4 })

          assert.equal(events.length, 1, 'emitted exactly one event')
          const [[actual, ...args]] = events
          assert.equal(actual, level, `emitted ${method} with expected level`)

          switch (`${method}.${level}`) {
            case 'time.start':
            case 'time.end':
              assert.deepStrictEqual(args, [1], 'single arg')
              break
            case 'log.pause':
            case 'log.resume':
              assert.deepStrictEqual(args, [], 'no args')
              break
            case 'input.read':
              assert.equal(typeof args[0], 'function', 'input gets resolve')
              assert.equal(typeof args[1], 'function', 'input gets reject')
              assert.deepStrictEqual(args.slice(2), [1, 'two', [3], { 4: 4 }], 'got expected args')
              break
            default:
              assert.deepStrictEqual(args, [1, 'two', [3], { 4: 4 }],
                `got expected args ${method}.${level}`)
          }
        })
      }
    })

    await t.test(`all ${method} functions are in ${method}.LEVELS`, () => {
      const functions = Object.keys(log).filter(fn => fn !== 'LEVELS' && fn !== 'KEYS')
      assert.deepStrictEqual(functions.sort(), [...LEVELS].sort())
    })
  })
}
