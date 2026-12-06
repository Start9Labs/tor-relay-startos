import { readFile, stat } from 'node:fs/promises'
import { sdk } from './sdk'
import { Mode, modeDir } from './utils'

/**
 * This relay's place in the consensus Tor already holds: the same figures Onionoo publishes
 * (consensus_weight_fraction, middle_probability), worked out locally, so nothing is fetched.
 */
export type NetworkShare = {
  /** `valid-after` of the consensus the figures come from (UTC, `YYYY-MM-DD hh:mm:ss`). */
  validAfter: string
  /** Relays in that consensus. */
  relays: number
  /** This relay's `w Bandwidth=` ÷ the sum over all relays; null when it is not listed. */
  fraction: number | null
  /** Chance of being picked as a middle hop, from the consensus's bandwidth-weights. */
  middle: number | null
}

/** Every relay keeps the microdescriptor consensus; the full one exists only with DirCache. */
const FILES = ['cached-microdesc-consensus', 'cached-consensus']

/** Hex fingerprint → the unpadded base64 identity on a consensus `r` line. */
const identity = (fingerprint: string) =>
  Buffer.from(fingerprint, 'hex').toString('base64').replace(/=+$/, '')

/** Middle-position weight for a relay's flags (dir-spec: Wmd / Wmg / Wme / Wmm). */
const middleWeight = (flags: string[], w: Record<string, number>) => {
  const guard = flags.includes('Guard')
  const exit = flags.includes('Exit') && !flags.includes('BadExit')
  return (guard && exit ? w.Wmd : guard ? w.Wmg : exit ? w.Wme : w.Wmm) ?? 10000
}

export function parseConsensus(
  text: string,
  fingerprint: string,
): NetworkShare | null {
  const me = identity(fingerprint)
  const relays: { id: string; flags: string[]; weight: number | null }[] = []
  const weights: Record<string, number> = {}
  let validAfter: string | null = null
  for (const line of text.split('\n')) {
    if (line.startsWith('r ')) {
      relays.push({ id: line.split(' ')[2] ?? '', flags: [], weight: null })
    } else if (line.startsWith('s ') && relays.length) {
      relays[relays.length - 1].flags = line.slice(2).trim().split(' ')
    } else if (line.startsWith('w ') && relays.length) {
      const m = line.match(/Bandwidth=(\d+)/)
      relays[relays.length - 1].weight = m ? Number(m[1]) : null
    } else if (line.startsWith('valid-after ')) {
      validAfter = line.slice(12).trim()
    } else if (line.startsWith('bandwidth-weights ')) {
      for (const kv of line.slice(18).trim().split(' ')) {
        const [k, v] = kv.split('=')
        if (k && /^-?\d+$/.test(v ?? '')) weights[k] = Number(v)
      }
    }
  }
  const listed = relays.filter((r) => r.weight !== null)
  if (!validAfter || !listed.length) return null
  const total = listed.reduce((s, r) => s + r.weight!, 0)
  const middleTotal = listed.reduce(
    (s, r) => s + r.weight! * middleWeight(r.flags, weights),
    0,
  )
  const mine = listed.find((r) => r.id === me)
  return {
    validAfter,
    relays: listed.length,
    fraction: mine && total ? mine.weight! / total : null,
    middle:
      mine && middleTotal && Object.keys(weights).length
        ? (mine.weight! * middleWeight(mine.flags, weights)) / middleTotal
        : null,
  }
}

/**
 * Re-reads the consensus only when Tor has written a new one (it changes hourly) and at most
 * every 10 minutes; in between it returns the last result.
 */
export class NetworkShareReader {
  private last: NetworkShare | null = null
  private checked = 0
  private mtime = 0
  private file = ''

  constructor(private readonly mode: Mode) {}

  async read(fingerprint: string | null): Promise<NetworkShare | null> {
    if (this.mode !== 'relay' || !fingerprint) return null
    if (Date.now() - this.checked < 10 * 60_000) return this.last
    this.checked = Date.now()
    for (const name of FILES) {
      const path = sdk.volumes.main.subpath(`${modeDir(this.mode)}/${name}`)
      try {
        const m = (await stat(path)).mtimeMs
        if (path === this.file && m === this.mtime) return this.last
        const share = parseConsensus(await readFile(path, 'utf8'), fingerprint)
        if (!share) continue
        this.file = path
        this.mtime = m
        this.last = share
        return share
      } catch {
        // not written yet (or unreadable): try the other file
      }
    }
    return this.last
  }
}
