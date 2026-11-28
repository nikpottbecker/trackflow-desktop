# TRACKFLOW Desktop

Windows-/Desktop-Gegenstück zur TRACKFLOW-iPhone-App (Fotografen-Workstation für Motorsport, Presse, Events).

- **Receiver:** empfängt Fotos von der iPhone-App im LAN (verschlüsselt, fortsetzbar, Prüfsumme) – gleiches Protokoll wie der Mac-Receiver.
- **Sony-Tether:** Aufnahmen der Sony ZV-E10 im Modus *PC-Fernbedienung* (via Sonys Imaging Edge Desktop Remote) landen automatisch im Event-Ordner. Später direkt per Sony Camera Remote SDK (`docs/SONY-SDK.md`).

## Entwickeln
```bash
npm install
npm test        # Protokoll-Interop mit der iPhone-App (Krypto) + Upload Ende-zu-Ende
npm start       # Electron-App
npm run dist    # Windows-Installer + portable .exe (auf Windows bzw. per GitHub Actions)
```
Die `.exe` baut GitHub Actions (`.github/workflows/build-windows.yml`) bei jedem Push; bei einem Tag `v*` wird sie als Release angehängt.

## Koppeln
App starten → QR-Code im Fenster → iPhone: Transfers › Ziele › Receiver › QR scannen. Der Abgleich-Code (XXXX-XXXX-XXXX) muss auf beiden Seiten gleich sein.
Windows-Firewall: beim ersten Start „Zugriff im privaten Netzwerk erlauben“ (Port 47811).
