import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { WAVersion } from 'baileys'
import { WaVersion } from '../src/wa-version.js'

const HOUR = 60 * 60 * 1000
const MINUTE = 60 * 1000

function setup() {
  const s = { calls: 0, clock: 1_000_000, answer: [2, 3000, 111] as WAVersion, isLatest: true, throws: false }
  const version = new WaVersion(
    async () => {
      s.calls++
      if (s.throws) throw new Error('offline')
      return { version: s.answer, isLatest: s.isLatest }
    },
    () => s.clock,
  )
  return { s, version }
}

test('the current whatsapp web version is asked for once and then kept for a while', async () => {
  const { s, version } = setup()
  assert.deepEqual(await version.get(), [2, 3000, 111])
  s.answer = [2, 3000, 222]
  s.clock += 5 * HOUR
  assert.deepEqual(await version.get(), [2, 3000, 111])
  assert.equal(s.calls, 1)
  s.clock += 2 * HOUR
  assert.deepEqual(await version.get(), [2, 3000, 222])
  assert.equal(s.calls, 2)
})

test('after whatsapp refuses the version it is asked for again, but not on every retry', async () => {
  const { s, version } = setup()
  await version.get()
  s.answer = [2, 3000, 222]
  s.clock += 2 * MINUTE
  assert.deepEqual(await version.get(true), [2, 3000, 111])
  assert.equal(s.calls, 1)
  s.clock += 9 * MINUTE
  assert.deepEqual(await version.get(true), [2, 3000, 222])
  assert.equal(s.calls, 2)
})

test('when the page cannot be read the last known version is used, and none at all leaves it to the library', async () => {
  const { s, version } = setup()
  s.throws = true
  assert.equal(await version.get(), undefined)
  s.throws = false
  s.isLatest = false
  assert.equal(await version.get(), undefined)
  s.isLatest = true
  assert.deepEqual(await version.get(), [2, 3000, 111])
  s.clock += 7 * HOUR
  s.throws = true
  assert.deepEqual(await version.get(), [2, 3000, 111])
  s.throws = false
  s.isLatest = false
  s.answer = [2, 3000, 1]
  assert.deepEqual(await version.get(), [2, 3000, 111])
})
