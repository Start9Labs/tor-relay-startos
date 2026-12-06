import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.4.9.18:1',
  releaseNotes: {
    en_US:
      "New on the dashboard: an optional network comparison. A Network share gauge beside the bandwidth gauge shows your relay's share of the Tor network's consensus weight and how it compares with an average relay. It is off until you run Enable Network Comparison; it then downloads the public relay list once a day, without naming your relay.",
    es_ES:
      'Novedad en el panel: una comparación opcional con la red. Un indicador de cuota de red junto al de ancho de banda muestra la parte del peso de consenso de la red Tor que tiene tu relé y cómo se compara con un relé medio. Está desactivada hasta que ejecutes Activar la comparación con la red; entonces descarga una vez al día la lista pública de relés, sin nombrar tu relé.',
    de_DE:
      'Neu im Dashboard: ein optionaler Netzwerkvergleich. Eine Anzeige zum Netzwerkanteil neben der Bandbreitenanzeige zeigt den Anteil Ihres Relays am Konsensgewicht des Tor-Netzwerks und den Vergleich mit einem durchschnittlichen Relay. Er ist aus, bis Sie „Netzwerkvergleich aktivieren“ ausführen; dann wird einmal täglich die öffentliche Relay-Liste heruntergeladen, ohne Ihr Relay zu nennen.',
    pl_PL:
      'Nowość w panelu: opcjonalne porównanie z siecią. Wskaźnik udziału w sieci obok wskaźnika przepustowości pokazuje udział Twojego przekaźnika w wadze konsensusu sieci Tor i porównanie ze średnim przekaźnikiem. Jest wyłączone, dopóki nie uruchomisz akcji Włącz porównanie z siecią; wtedy raz dziennie pobierana jest publiczna lista przekaźników, bez wskazywania Twojego przekaźnika.',
    fr_FR:
      "Nouveau sur le tableau de bord : une comparaison facultative avec le réseau. Une jauge de part du réseau à côté de celle de la bande passante montre la part du poids de consensus du réseau Tor détenue par votre relais et la compare à un relais moyen. Elle est désactivée tant que vous n'exécutez pas « Activer la comparaison avec le réseau » ; elle télécharge alors une fois par jour la liste publique des relais, sans nommer votre relais.",
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
