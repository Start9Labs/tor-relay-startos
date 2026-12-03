import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.4.9.18:0',
  releaseNotes: {
    en_US:
      'Updated Tor to 0.4.9.18. Strengthens relays against DDoS: busy relays drain incoming connections faster and the out-of-memory handler accounts for circuit memory, so relays are less likely to drop out of consensus under load. Also fixes a client-triggerable memory leak and a TLS key-negotiation security issue, and adds the new sekhmet directory authority. Full notes: https://gitlab.torproject.org/tpo/core/tor/-/raw/release-0.4.9/ReleaseNotes',
    es_ES:
      'Tor actualizado a 0.4.9.18. Refuerza los relés frente a ataques DDoS: los relés con mucha carga atienden antes las conexiones entrantes y el gestor de falta de memoria tiene en cuenta la memoria de los circuitos, por lo que es menos probable que un relé salga del consenso bajo carga. También corrige una fuga de memoria que un cliente podía provocar y un problema de seguridad en la negociación de claves TLS, y añade la nueva autoridad de directorio sekhmet. Notas completas: https://gitlab.torproject.org/tpo/core/tor/-/raw/release-0.4.9/ReleaseNotes',
    de_DE:
      'Tor auf 0.4.9.18 aktualisiert. Macht Relays widerstandsfähiger gegen DDoS: Stark ausgelastete Relays nehmen eingehende Verbindungen schneller an und die Behandlung von Speichermangel berücksichtigt den Speicher der Circuits, sodass Relays unter Last seltener aus dem Konsens fallen. Behebt außerdem ein von Clients auslösbares Speicherleck und ein Sicherheitsproblem bei der TLS-Schlüsselaushandlung und fügt die neue Verzeichnisautorität sekhmet hinzu. Vollständige Hinweise: https://gitlab.torproject.org/tpo/core/tor/-/raw/release-0.4.9/ReleaseNotes',
    pl_PL:
      'Zaktualizowano Tor do 0.4.9.18. Wzmacnia przekaźniki przed atakami DDoS: obciążone przekaźniki szybciej przyjmują połączenia przychodzące, a obsługa braku pamięci uwzględnia pamięć obwodów, więc przekaźniki rzadziej wypadają z konsensusu pod obciążeniem. Naprawia też wyciek pamięci, który mógł wywołać klient, oraz problem bezpieczeństwa w negocjacji kluczy TLS, i dodaje nowy urząd katalogowy sekhmet. Pełne informacje: https://gitlab.torproject.org/tpo/core/tor/-/raw/release-0.4.9/ReleaseNotes',
    fr_FR:
      "Tor mis à jour vers 0.4.9.18. Renforce les relais face aux attaques DDoS : les relais chargés acceptent plus vite les connexions entrantes et le gestionnaire de manque de mémoire tient compte de la mémoire des circuits, ce qui rend moins probable qu'un relais sorte du consensus sous forte charge. Corrige aussi une fuite de mémoire déclenchable par un client et un problème de sécurité dans la négociation des clés TLS, et ajoute la nouvelle autorité d'annuaire sekhmet. Notes complètes : https://gitlab.torproject.org/tpo/core/tor/-/raw/release-0.4.9/ReleaseNotes",
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
