import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

/**
 * The opt-in network comparison, kept apart from store.json: main reads store.json reactively,
 * so a toggle stored there would restart Tor. Written by the toggle action and the `network`
 * check in main; read by the dashboard (/www/network.json links here).
 */
const shape = z.looseObject({
  /** `unset` until the user has chosen once (the dashboard explains the option), then on / off. */
  comparison: z.enum(['unset', 'on', 'off']).catch('unset'),
  /** ISO time of the last successful download, and of the last attempt. */
  updated: z.string().nullable().catch(null),
  attempted: z.string().nullable().catch(null),
  /** Running relays in that download. */
  relays: z.number().nullable().catch(null),
  /** This relay's entry; null when it was not in the download (new, or not running). */
  fraction: z.number().nullable().catch(null),
  middle: z.number().nullable().catch(null),
})

export const networkJson = FileHelper.json(
  { base: sdk.volumes.main, subpath: 'network.json' },
  shape,
)
