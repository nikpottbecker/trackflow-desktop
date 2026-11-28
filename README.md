<div align="center">

# TRACKFLOW Desktop

**Fotos vom iPhone empfangen und Sony-Kamera-Aufnahmen direkt ins Event legen.**
Das Windows- und macOS-Gegenstück zur TRACKFLOW-App für Motorsport-, Sport-, Presse- und Event-Fotografen.

[![Build Windows](https://img.shields.io/github/actions/workflow/status/nikpottbecker/trackflow-desktop/build.yml?branch=main&label=Build&logo=github&style=for-the-badge)](https://github.com/nikpottbecker/trackflow-desktop/actions/workflows/build.yml)
[![Release](https://img.shields.io/github/v/release/nikpottbecker/trackflow-desktop?include_prereleases&style=for-the-badge&label=Download)](https://github.com/nikpottbecker/trackflow-desktop/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)](LICENSE)

![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?logo=windows&logoColor=white)
![macOS](https://img.shields.io/badge/macOS-12%2B-000000?logo=apple&logoColor=white)
![Electron](https://img.shields.io/badge/Electron-33-47848F?logo=electron&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![Local only](https://img.shields.io/badge/Daten-nur%20lokal-success)
![No tracking](https://img.shields.io/badge/Tracking-keins-success)
![Encrypted](https://img.shields.io/badge/LAN-ChaCha20--Poly1305-informational)

</div>

---

## Was es kann

| | |
|---|---|
| **iPhone-Receiver** | Empfängt Fotos von der TRACKFLOW-iPhone-App im WLAN – verschlüsselt, in Teilen fortsetzbar, mit SHA-256-Prüfung. Vorhandene Dateien werden nie überschrieben. |
| **Sony-Tether** | Aufnahmen der Sony ZV-E10 (USB-Modus *PC-Fernbedienung*, z. B. über Sonys „Imaging Edge Desktop – Remote“) landen automatisch im Event-Ordner. |
| **Privat** | Kein Konto, keine Cloud, kein Tracking. Alles bleibt auf deinem Rechner und in deinem Netzwerk. |
| **Einfach** | Installer oder portable `.exe` (Windows), `.dmg` (macOS), QR-Code scannen, fertig. |

## Installieren

**Windows:** `TRACKFLOW Desktop Setup …exe` (Installer) oder `TRACKFLOW Desktop …exe` (portable) aus den [**Releases**](https://github.com/nikpottbecker/trackflow-desktop/releases) laden. Beim ersten Start „Privates Netzwerk“ erlauben. SmartScreen warnt, weil die App (noch) nicht signiert ist: „Weitere Informationen“, dann „Trotzdem ausführen“.

**macOS:** `TRACKFLOW-Desktop-…-mac-arm64.dmg` (Apple Silicon) oder `…-x64.dmg` (Intel) laden, in „Programme“ ziehen. Die App ist nicht notarisiert: beim ersten Start Rechtsklick auf die App, „Öffnen“, bestätigen (oder in Systemeinstellungen › Datenschutz & Sicherheit „Trotzdem öffnen“).

## iPhone koppeln

1. TRACKFLOW Desktop starten – im Fenster erscheint ein **QR-Code**.
2. iPhone-App: **Transfers › Ziele › Receiver** → QR scannen.
3. Der **Abgleich-Code** (`XXXX-XXXX-XXXX`) muss auf beiden Geräten gleich sein.

## Sony ZV-E10 tethern

1. Kamera: *MENU › Setup › USB › USB-Verbindung* → **PC-Fernbedienung**.
2. In Sonys „Imaging Edge Desktop – Remote“ den Speicherordner auf den **Tether-Ordner** von TRACKFLOW Desktop stellen.
3. Event-Namen eintragen – neue Aufnahmen werden in `Bilder/TRACKFLOW/<Event>/` abgelegt (Original bleibt im Tether-Ordner).

> Eine direkte Steuerung über das Sony Camera Remote SDK ist geplant, siehe [docs/SONY-SDK.md](docs/SONY-SDK.md).

## Entwickeln

```bash
npm install
npm test        # Krypto-Interop mit der iPhone-App, Upload Ende-zu-Ende, Tether
npm start       # Electron-App starten
npm run dist    # Windows-Installer + portable .exe
npm run dist:mac # macOS .dmg (arm64 + Intel)
```

Die Installer baut GitHub Actions bei jedem Push ([Workflow](.github/workflows/build.yml)); bei einem Tag `v*` wird sie als Release veröffentlicht.

## Sicherheit & Datenschutz

Die App sammelt keine Daten und sendet nichts ins Internet. Der Receiver lauscht nur im lokalen Netz (Port 47811), jede Nachricht ist verschlüsselt. Details: [SECURITY.md](SECURITY.md) · [Datenschutz](https://trackflow.nikpottbecker.de/datenschutz/) · [Privacy](https://trackflow.nikpottbecker.de/privacy/)

## Rechtliches

- Lizenz: [MIT](LICENSE) · Drittanbieter-Software: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
- Anbieter/Verantwortlicher: Nik Pottbecker – [Impressum](https://trackflow.nikpottbecker.de/impressum/)
- *Sony*, *Imaging Edge*, *ZV-E10* sind Marken der Sony Group Corporation; *Apple*, *iPhone* Marken der Apple Inc.; *Windows* eine Marke der Microsoft Corporation. TRACKFLOW ist ein unabhängiges Projekt und steht in keiner Verbindung zu diesen Unternehmen und wird von ihnen weder unterstützt noch empfohlen. Das Sony Camera Remote SDK ist nicht Bestandteil dieses Repositorys.
- Bereitstellung ohne Gewähr („as is“); die Nutzung geschieht auf eigene Verantwortung. Dies ist keine Rechtsberatung.
