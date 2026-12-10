const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const procLog = require('../')

const expectedLevels = {
  output: ['standard', 'error', 'buffer', 'flush'],
  log: ['notice', 'error', 'warn', 'info', 'verbose', 'http', 'silly', 'timing', 'pause', 'resume'],
  time: ['start', 'end'],
  input: ['start', 'end', 'read'],
}

it('exports all known methods', () => {
  assert.deepStrictEqual(Object.keys(procLog), ['META', ...Object.keys(expectedLevels)])
  assert.equal(typeof procLog.META, 'symbol')
})

for (const [method, levels] of Object.entries(expectedLevels)) {
  describe(method, () => {
    const log = procLog[method]
    const { LEVELS, KEYS } = log

    it('has the expected levels and keys', () => {
      assert.deepStrictEqual(LEVELS, levels)
      assert.deepStrictEqual(KEYS, Object.fromEntries(levels.map(level => [level, level])))
      assert.deepStrictEqual(Object.keys(KEYS), LEVELS, 'all keys are in levels')
      assert.deepStrictEqual(Object.values(KEYS), LEVELS, 'all values are in levels')
    })

    describe(`all ${method}.LEVELS have a function in ${method}`, () => {
      for (const level of levels) {
        it(level, async t => {
          assert.equal(typeof log[level], 'function')

          const handler = t.mock.fn((actual, ...args) => {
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
                args[0]()
                break
              default:
                assert.deepStrictEqual(args, [1, 'two', [3], { 4: 4 }],
                  `got expected args ${method}.${level}`)
            }
          })

          process.once(method, handler)
          t.after(() => process.off(method, handler))

          await log[level](1, 'two', [3], { 4: 4 })
          assert.equal(handler.mock.callCount(), 1, 'emitted exactly one event')
        })
      }
    })

    it(`all ${method} functions are in ${method}.LEVELS`, () => {
      assert.deepStrictEqual(
        Object.keys(log).filter(key => key !== 'LEVELS' && key !== 'KEYS').sort(),
        [...LEVELS].sort(), `${method} functions match ${method}.LEVELS`)
    })
  })
}
