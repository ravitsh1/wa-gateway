import type { BinaryNode } from 'baileys'

type StatusSocket = {
  ws: { on: (event: string, listener: (node: BinaryNode) => void) => unknown }
  sendMessageAck: (node: BinaryNode) => Promise<void>
}
type Log = { warn: (o: object, m?: string) => void }

/**
 * Contacts' statuses can reach a linked device as a top-level <status> stanza.
 * The library (7.0.0-rc14) does not answer it, and WhatsApp ends the connection
 * about 50 minutes after a stanza it got no answer to (close code 500, upstream
 * issue 2858). The gateway has no use for statuses: it confirms receipt, which is
 * all WhatsApp waits for, and drops the stanza without reading it.
 */
export function ackStatuses(sock: StatusSocket, log: Log) {
  sock.ws.on('CB:status', (node) => {
    void sock.sendMessageAck(node).catch((e) => log.warn({ err: e instanceof Error ? e.message : String(e) }, 'status ack failed'))
  })
}
