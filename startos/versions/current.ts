import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.4.9.17:3',
  releaseNotes: {
    en_US:
      'A public IPv6 enabled on the Tor ORPort interface is now advertised beside the IPv4, and a new IPv6 health check shows whether it is.',
    es_ES:
      'Una IPv6 pública activada en la interfaz Tor ORPort ahora se anuncia junto a la IPv4, y una nueva comprobación de estado IPv6 muestra si se anuncia.',
    de_DE:
      'Eine auf der Schnittstelle Tor ORPort aktivierte öffentliche IPv6 wird jetzt neben der IPv4 angekündigt, und eine neue IPv6-Statusprüfung zeigt, ob sie es wird.',
    pl_PL:
      'Publiczny adres IPv6 włączony na interfejsie Tor ORPort jest teraz ogłaszany obok IPv4, a nowa kontrola stanu IPv6 pokazuje, czy jest ogłaszany.',
    fr_FR:
      "Une IPv6 publique activée sur l'interface Tor ORPort est désormais annoncée à côté de l'IPv4, et une nouvelle vérification d'état IPv6 indique si elle l'est.",
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
