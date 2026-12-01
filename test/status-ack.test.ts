import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { test } from 'node:test'
import type { BinaryNode } from 'baileys'
import { ackStatuses } from '../src/status-ack.js'

const status: BinaryNode = { tag: 'status', attrs: { id: '3A2069ED', from: '972500000000@s.whatsapp.net', type: 'media' } }
const tick = () => new Promise((resolve) => setTimeout(resolve, 5))

test('a status stanza is confirmed to whatsapp and nothing else is', async () => {
  const ws = new EventEmitter()
  const acked: BinaryNode[] = []
  const warned: object[] = []
  ackStatuses({ ws, sendMessageAck: async (node) => void acked.push(node) }, { warn: (o) => void warned.push(o) })

  ws.emit('CB:message', { tag: 'message', attrs: { id: 'M1' } })
  ws.emit('CB:status', status)
  await tick()

  assert.deepEqual(acked, [status])
  assert.deepEqual(warned, [])
})

test('a confirmation that cannot be sent is logged and does not throw', async () => {
  const ws = new EventEmitter()
  const warned: { err?: string }[] = []
  ackStatuses(
    {
      ws,
      sendMessageAck: async () => {
        throw new Error('connection closed')
      },
    },
    { warn: (o) => void warned.push(o) },
  )

  ws.emit('CB:status', status)
  await tick()

  assert.deepEqual(warned, [{ err: 'connection closed' }])
})
