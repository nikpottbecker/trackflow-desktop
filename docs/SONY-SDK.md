# Sony-Tether: Stufen

**Stufe 1 (fertig):** Ordner-Watcher. Sonys kostenlose Software „Imaging Edge Desktop – Remote“ steuert die ZV-E10
im USB-Modus *PC-Fernbedienung* und speichert jede Aufnahme in einen Ordner. TRACKFLOW Desktop beobachtet diesen Ordner und
legt neue Fotos im Event-Ordner ab (Original bleibt liegen).

**Stufe 2 (später):** Eigener Tether-Helfer mit dem *Sony Camera Remote SDK* (C++, Windows/macOS/Linux), damit TRACKFLOW
die Kamera selbst ansteuert (Auslösen, Live-View, Einstellungen), ohne Imaging Edge Desktop.
- Das SDK muss bei Sony selbst heruntergeladen werden (Lizenzvereinbarung) und darf **nicht** in dieses Repo (siehe `.gitignore`).
- Plan: kleiner `sony-tether.exe` (Sample `RemoteCli` als Basis) schreibt Aufnahmen in den Tether-Ordner und meldet Ereignisse als JSON-Zeilen
  an die Electron-App.
