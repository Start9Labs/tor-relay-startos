import { i18n } from '../i18n'
import { networkJson } from '../fileModels/network.json'
import { sdk } from '../sdk'

export const networkComparison = sdk.Action.withoutInput(
  // id
  'network-comparison',

  // metadata: the name and text follow the current state
  async ({ effects }) => {
    const on =
      (await networkJson.read((n) => n.comparison).const(effects)) === 'on'

    return {
      name: on
        ? i18n('Disable network comparison')
        : i18n('Enable network comparison'),
      description: on
        ? i18n(
            "The dashboard compares this relay's consensus weight with the whole Tor network, from public relay data downloaded once a day. Run this action to stop the downloads and hide the comparison.",
          )
        : i18n(
            "Show this relay's share of the Tor network's consensus weight on the dashboard, compared with an average relay. Off until you turn it on.",
          ),
      warning: on
        ? null
        : i18n(
            "Once a day, this service downloads the public list of all running relays (about 1.3 MB) from onionoo.torproject.org and finds this relay in it locally. The request is the same for every relay operator and does not name this relay, but the Tor Project sees this server's IP address. Nothing is sent from this server.",
          ),
      allowedStatuses: 'any',
      group: null,
      visibility: 'enabled',
    }
  },

  // the execution function: only the setting changes, so Tor keeps running
  async ({ effects }) => {
    const state = await networkJson.read((n) => n.comparison).once()
    await networkJson.merge(effects, {
      comparison: state === 'on' ? 'off' : 'on',
    })
  },
)
