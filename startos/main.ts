import type { HealthCheckResult } from '@start9labs/start-sdk/lib/health/checkFns/HealthCheckResult'
import { statusFile, torrcFile } from './fileModels/torrc'
import { storeJson } from './fileModels/store.json'
import { HistoryRecorder } from './fileModels/history.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import { dataMount, modeDir, orHostId, uiPort } from './utils'
import { NodeStatus, probe } from './control'
import { obfs4Exposure, orExposure } from './utils'
import { blocker } from './utils'
import { renderTorrc } from './fileModels/torrc'
import { NetworkShare, NetworkShareReader } from './consensus'

/** Tor first warns of an unreachable ORPort this long after starting. */
const SELF_TEST_MS = 20 * 60_000
/** Tor drops an unreachable IPv6 ORPort only at a later 20-minute check, after IPv4 passes. */
const SELF_TEST_WITH_IPV6_MS = 45 * 60_000

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Tor Relay!'))

  const store = await storeJson.read().const(effects)
  const or = await orExposure(effects).const()
  const obfs4 =
    store?.mode === 'bridge' ? await obfs4Exposure(effects).const() : null

  const sub = sdk.SubContainer.of(
    effects,
    { imageId: 'tor' },
    sdk.Mounts.of().mountVolume({
      volume: sdk.volumes.main,
      subpath: null,
      mountpoint: dataMount,
      readonly: false,
    }),
    'tor-sub',
  )

  const writeStatus = (
    status: NodeStatus | null,
    block: string | null,
    network: NetworkShare | null = null,
    signal?: AbortSignal,
  ) =>
    statusFile.update(effects, () => {
      // A stopped probe cannot overwrite the next run's status.
      if (signal?.aborted) return null
      return JSON.stringify({
        updated: new Date().toISOString(),
        mode: store?.mode ?? null,
        nickname: store?.nickname ?? null,
        address: store?.confirmedIp ?? null,
        blocked: block,
        /** KBytes/s per direction, as in the torrc. */
        bandwidthRate: store?.bandwidthRate ?? null,
        bandwidthBurst: store?.bandwidthBurst ?? null,
        tor: status,
        /** This relay's share of the consensus weight (relay mode); see consensus.ts. */
        network,
      })
    })

  const daemons = sdk.Daemons.of(effects).addDaemon('dashboard', {
    subcontainer: sub,
    exec: {
      command: [
        'busybox-extras',
        'httpd',
        '-f',
        '-p',
        String(uiPort),
        '-h',
        '/www',
        '-u',
        'nobody',
      ],
    },
    ready: {
      display: i18n('Dashboard'),
      fn: () =>
        sdk.healthCheck.checkPortListening(effects, uiPort, {
          successMessage: i18n('The dashboard is ready'),
          errorMessage: i18n('The dashboard is not ready'),
        }),
    },
    requires: [],
  })

  const block = blocker(store, or, obfs4)
  // The dashboard can serve status before Tor's first probe.
  await writeStatus(null, block)
  if (block || !store?.nickname || !store.confirmedIp) {
    return daemons.addHealthCheck('setup', {
      ready: {
        display: i18n('Node Setup'),
        // The result only changes when main restarts, so check once.
        gracePeriod: 0,
        trigger: async function* () {
          yield
        },
        fn: async (): Promise<HealthCheckResult> => ({
          result: 'failure',
          message: block ?? i18n('Run Configure Node first.'),
        }),
      },
      requires: [],
    })
  }

  const mode = store.mode
  const ip = store.confirmedIp
  const ipv6 = or?.ipv6.length === 1 ? or.ipv6[0] : null
  await torrcFile.write(
    effects,
    renderTorrc({
      mode,
      nickname: store.nickname,
      contactInfo: store.contactInfo,
      bandwidthRate: store.bandwidthRate,
      bandwidthBurst: store.bandwidthBurst,
      accountingMax: store.accountingMax,
      address: ip,
      assignedOrPort: or?.assignedPort ?? null,
      ipv6,
    }),
  )

  const dir = `${dataMount}/${modeDir(mode)}`
  let latest: NodeStatus | null = null
  const history = new HistoryRecorder(effects)
  const shares = new NetworkShareReader()
  let unreachableSince: number | null = null

  return daemons
    .addOneshot('prepare', {
      subcontainer: sub,
      exec: {
        command: [
          'sh',
          '-c',
          `mkdir -p ${dir} && chown -R tor:tor ${dir} && chmod 700 ${dir} && chmod 644 ${dataMount}/torrc`,
        ],
        user: 'root',
      },
      requires: [],
    })
    .addDaemon('tor', {
      subcontainer: sub,
      exec: { command: ['tor', '-f', `${dataMount}/torrc`], user: 'tor' },
      ready: {
        display: i18n('Tor'),
        fn: async (signal): Promise<HealthCheckResult> => {
          const snapshot = await probe(mode, signal)
          signal.throwIfAborted()
          const network = await shares.read(snapshot?.relayFingerprint ?? null)
          signal.throwIfAborted()
          const status = snapshot?.status ?? null
          latest = status
          await writeStatus(status, null, network, signal)
          if (status)
            await history.sample(status.bytesRead, status.bytesWritten, signal)
          if (!status)
            return { result: 'starting', message: i18n('Waiting for Tor') }
          if ((status.bootstrap ?? 0) < 100)
            return {
              result: 'loading',
              message: i18n('Bootstrapping ${pct}%', {
                pct: status.bootstrap ?? 0,
              }),
            }
          return {
            result: 'success',
            message: i18n('Connected to the Tor network'),
          }
        },
        trigger: sdk.trigger.statusTrigger(30_000, {
          starting: 2_000,
          loading: 2_000,
          failure: 5_000,
        }),
      },
      requires: ['prepare'],
    })
    .addHealthCheck('reachability', {
      ready: {
        display: i18n('Reachability'),
        fn: async (): Promise<HealthCheckResult> => {
          if (!latest)
            return { result: 'loading', message: i18n('Waiting for Tor') }
          if (latest.reachable && latest.published) {
            unreachableSince = null
            return {
              result: 'success',
              message: i18n('Reachable at ${ip} and published', { ip }),
            }
          }
          unreachableSince ??= Date.now()
          if (
            Date.now() - unreachableSince <
            (ipv6 ? SELF_TEST_WITH_IPV6_MS : SELF_TEST_MS)
          )
            return {
              result: 'loading',
              message: i18n(
                'Tor is testing whether the ORPort is reachable from the internet',
              ),
            }
          return {
            result: 'failure',
            message: i18n(
              'Tor could not reach ${ip} from the internet. Check the port forward on your gateway.',
              { ip },
            ),
          }
        },
        trigger: sdk.trigger.cooldownTrigger(30_000),
      },
      requires: ['tor'],
    })
    .addHealthCheck('ipv6', {
      ready: {
        display: i18n('IPv6'),
        gracePeriod: 0,
        trigger: async function* () {
          yield
        },
        fn: async (): Promise<HealthCheckResult> => {
          if (ipv6)
            return {
              result: 'success',
              message: i18n('Tor publishes ${ip} beside its IPv4.', {
                ip: ipv6,
              }),
            }
          if (or?.ipv6.length)
            return {
              result: 'failure',
              message: i18n(
                'More than one public IPv6 is enabled on the Tor ORPort interface (${ips}). Tor publishes only its IPv4 until you keep one.',
                { ips: or.ipv6.join(', ') },
              ),
            }
          if (or?.otherIpv6.length)
            return {
              result: 'failure',
              message: i18n(
                'The public IPv6 enabled on the Tor ORPort interface (${ips}) is on a different gateway than ${ip}. Tor publishes only its IPv4.',
                { ips: or.otherIpv6.join(', '), ip },
              ),
            }
          return { result: 'disabled' }
        },
      },
      requires: ['tor'],
    })
    .addHealthCheck('gateway-match', {
      ready: {
        display: i18n('Outbound Gateway'),
        fn: async (): Promise<HealthCheckResult> => {
          const ips = [
            ...((await torrcFile.read().once()) ?? '').matchAll(
              /^Address (\S+)/gm,
            ),
          ].map((m) => m[1])
          if (!ips.length) return { result: 'disabled' }
          const { outbound, addresses } = await sdk.host.getAddressGateways(
            effects,
            orHostId,
            ips,
          )
          return addresses.every((a) => a.gateway === outbound)
            ? {
                result: 'success',
                message: i18n(
                  'Tor connects to other relays through the gateway its address is published on.',
                ),
              }
            : {
                result: 'failure',
                message: i18n(
                  "Tor connects to other relays from a different address than the one it publishes, which links the two. Send Tor Relay's outbound traffic through the gateway its address is published on.",
                ),
              }
        },
        trigger: sdk.trigger.cooldownTrigger(30_000),
      },
      requires: ['tor'],
    })
})
