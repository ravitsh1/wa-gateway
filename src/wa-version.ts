import { fetchLatestWaWebVersion, type WAVersion } from 'baileys'

type Fetched = { version: WAVersion; isLatest: boolean; error?: unknown }
type Fetcher = (options?: RequestInit) => Promise<Fetched>

const FRESH_MS = 6 * 60 * 60 * 1000
const FRESH_AFTER_REFUSAL_MS = 10 * 60 * 1000
const TIMEOUT_MS = 10_000

/**
 * The WhatsApp Web version the gateway names when it connects.
 *
 * WhatsApp refuses a client that names a version it has retired (the connection
 * closes with code 405), and the library ships with a fixed one. So the current
 * version is read from WhatsApp's own web page before connecting. When that page
 * cannot be read, the last version it gave is used; with none at all the result
 * is undefined and the library falls back to the version it shipped with.
 */
export class WaVersion {
  private known: WAVersion | undefined
  private at = 0

  constructor(
    private fetcher: Fetcher = fetchLatestWaWebVersion,
    private now: () => number = Date.now,
  ) {}

  /** `refused` says the last attempt was turned away for its version, so an answer from a while ago is asked for again. */
  async get(refused = false): Promise<WAVersion | undefined> {
    const age = this.now() - this.at
    if (this.known && age < (refused ? FRESH_AFTER_REFUSAL_MS : FRESH_MS)) return this.known
    try {
      const got = await this.fetcher({ signal: AbortSignal.timeout(TIMEOUT_MS) })
      // isLatest false means the page could not be read and the library handed back its own fixed version
      if (got.isLatest) {
        this.known = got.version
        this.at = this.now()
      }
    } catch {
      // keep what is known
    }
    return this.known
  }
}
