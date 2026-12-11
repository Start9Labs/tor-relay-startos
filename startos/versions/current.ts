import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.4.9.18:2',
  releaseNotes: {
    en_US:
      'Tor Relay stops without waiting for a running health check to finish.',
    es_ES:
      'Tor Relay se detiene sin esperar a que termine una comprobación de estado en curso.',
    de_DE:
      'Tor Relay wird beendet, ohne auf den Abschluss einer laufenden Statusprüfung zu warten.',
    pl_PL:
      'Tor Relay zatrzymuje się bez czekania na zakończenie trwającego sprawdzania stanu.',
    fr_FR:
      'Tor Relay s’arrête sans attendre la fin d’une vérification d’état en cours.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
