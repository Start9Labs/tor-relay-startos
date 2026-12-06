import { readFile, stat } from 'node:fs/promises'
import { sdk } from './sdk'
import { modeDir } from './utils'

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
  /** Estimated middle-hop probability; null without all four middle weights. */
  middle: number | null
}

/** Every relay keeps the microdescriptor consensus; the full one exists only with DirCache. */
const FILES = ['cached-microdesc-consensus', 'cached-consensus']

/** Hex fingerprint → the unpadded base64 identity on a consensus `r` line. */
const identity = (fingerprint: string) =>
  Buffer.from(fingerprint, 'hex').toString('base64').replace(/=+$/, '')

/** Flags and bandwidth weight from one Tor router-status entry. */
export function parseRelayStatus(text: string) {
  const flags = text.match(/^s (.*)$/m)
  const weight = text.match(/^w Bandwidth=(\d+)/m)
  return {
    flags: flags ? flags[1].trim().split(' ') : [],
    weight: weight ? Number(weight[1]) : null,
  }
}

const middleWeightKey = (flags: string[]) => {
  const exit = flags.includes('Exit') && !flags.includes('BadExit')
  if (flags.includes('Guard')) return exit ? 'Wmd' : 'Wmg'
  return exit ? 'Wme' : 'Wmm'
}

function parseMiddleWeights(text: string) {
  const line = text.match(/^bandwidth-weights (.+)$/m)?.[1] ?? ''
  const { Wmd, Wmg, Wme, Wmm } = Object.fromEntries(
    [...line.matchAll(/(?:^| )(\w+)=(\d+)(?= |$)/g)].map(
      ([, key, value]) => [key, Number(value)] as const,
    ),
  )
  if (Wmd == null || Wmg == null || Wme == null || Wmm == null) return null
  return { Wmd, Wmg, Wme, Wmm }
}

export function parseConsensus(
  text: string,
  fingerprint: string,
): NetworkShare | null {
  const validAfter = text.match(/^valid-after (.+)$/m)?.[1].trim()
  if (!validAfter) return null
  const [, ...entries] = text.split(/^r /m)
  const weights = parseMiddleWeights(text)
  const me = identity(fingerprint)
  let relays = 0
  let total = 0
  let middleTotal = 0
  let mine: { weight: number; middleWeight: number } | null = null
  for (const entry of entries) {
    const { flags, weight } = parseRelayStatus(entry)
    if (weight === null) continue
    const middleWeight = weights ? weight * weights[middleWeightKey(flags)] : 0
    relays++
    total += weight
    middleTotal += middleWeight
    if (entry.split(' ', 2)[1] === me) mine = { weight, middleWeight }
  }
  if (!relays) return null
  return {
    validAfter,
    relays,
    fraction: mine && total > 0 ? mine.weight / total : null,
    middle: mine && middleTotal > 0 ? mine.middleWeight / middleTotal : null,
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

  async read(relayFingerprint: string | null): Promise<NetworkShare | null> {
    if (!relayFingerprint) return null
    if (Date.now() - this.checked < 10 * 60_000) return this.last
    this.checked = Date.now()
    for (const name of FILES) {
      const path = sdk.volumes.main.subpath(`${modeDir('relay')}/${name}`)
      try {
        const m = (await stat(path)).mtimeMs
        if (path === this.file && m === this.mtime) return this.last
        const share = parseConsensus(
          await readFile(path, 'utf8'),
          relayFingerprint,
        )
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
