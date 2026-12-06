import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.4.9.18:1',
  releaseNotes: {
    en_US:
      "New on the dashboard in relay mode: a Network share gauge beside the bandwidth gauge shows your relay's share of the Tor network's consensus weight and how it compares with an average relay. It is worked out from the consensus Tor already holds, so nothing extra is downloaded, and it follows each new consensus.",
    es_ES:
      'Novedad en el panel en modo relé: un indicador de cuota de red junto al de ancho de banda muestra la parte del peso de consenso de la red Tor que tiene tu relé y cómo se compara con un relé medio. Se calcula a partir del consenso que Tor ya tiene, así que no se descarga nada más, y sigue cada nuevo consenso.',
    de_DE:
      'Neu im Dashboard im Relay-Modus: Eine Anzeige zum Netzwerkanteil neben der Bandbreitenanzeige zeigt den Anteil Ihres Relays am Konsensgewicht des Tor-Netzwerks und den Vergleich mit einem durchschnittlichen Relay. Er wird aus dem Konsens berechnet, den Tor ohnehin hat, es wird also nichts zusätzlich heruntergeladen, und er folgt jedem neuen Konsens.',
    pl_PL:
      'Nowość w panelu w trybie przekaźnika: wskaźnik udziału w sieci obok wskaźnika przepustowości pokazuje udział Twojego przekaźnika w wadze konsensusu sieci Tor i porównanie ze średnim przekaźnikiem. Jest obliczany z konsensusu, który Tor już ma, więc nic dodatkowego nie jest pobierane, i nadąża za każdym nowym konsensusem.',
    fr_FR:
      "Nouveau sur le tableau de bord en mode relais : une jauge de part du réseau à côté de celle de la bande passante montre la part du poids de consensus du réseau Tor détenue par votre relais et la compare à un relais moyen. Elle est calculée à partir du consensus que Tor possède déjà, donc rien de plus n'est téléchargé, et elle suit chaque nouveau consensus.",
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
