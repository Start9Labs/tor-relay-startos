import type { HealthCheckResult } from '@start9labs/start-sdk/lib/health/checkFns/HealthCheckResult'
import { T } from '@start9labs/start-sdk'
import { networkJson } from './fileModels/network.json'

/**
 * Every running relay's consensus weight fraction. The request names no relay, so it is the
 * same for every operator; this relay is picked out of the answer locally (about 1.3 MB).
 */
const ONIONOO =
  'https://onionoo.torproject.org/details?running=true&type=relay&fields=fingerprint,consensus_weight_fraction,middle_probability'
/** At most one download per 20 hours; the check runs hourly, so a failure is retried an hour later. */
const EVERY_MS = 20 * 3600_000

type OnionooRelay = {
  fingerprint?: string
  consensus_weight_fraction?: number
  middle_probability?: number
}

/**
 * Runs as a hidden hourly check while Tor runs in relay mode. Does nothing unless the user has
 * turned the network comparison on; reads the setting on every run, so a toggle needs no restart.
 */
export async function refreshNetwork(
  effects: T.Effects,
  fingerprint: string | null,
): Promise<HealthCheckResult> {
  const n = await networkJson.read().once()
  if (n?.comparison !== 'on') return { result: 'disabled' }
  if (n.updated && Date.now() - Date.parse(n.updated) < EVERY_MS)
    return { result: 'success', message: null }
  if (!fingerprint) return { result: 'success', message: null }
  const attempted = new Date().toISOString()
  try {
    const res = await fetch(ONIONOO, { signal: AbortSignal.timeout(120_000) })
    if (!res.ok) throw new Error(`Onionoo answered ${res.status}`)
    const body = (await res.json()) as { relays?: OnionooRelay[] }
    const relays = Array.isArray(body.relays) ? body.relays : []
    if (!relays.length) throw new Error('Onionoo listed no relays')
    const me = relays.find((r) => r.fingerprint === fingerprint)
    await networkJson.merge(effects, {
      updated: attempted,
      attempted,
      relays: relays.length,
      fraction:
        typeof me?.consensus_weight_fraction === 'number'
          ? me.consensus_weight_fraction
          : null,
      middle:
        typeof me?.middle_probability === 'number'
          ? me.middle_probability
          : null,
    })
  } catch (e) {
    console.warn(
      `Network comparison: download failed, retrying in an hour (${e instanceof Error ? e.message : String(e)})`,
    )
    await networkJson.merge(effects, { attempted })
  }
  return { result: 'success', message: null }
}
