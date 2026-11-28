# Third-party notices

TRACKFLOW Desktop is built on open-source software. Each component is used under its own license (all MIT):

| Component | Version | License | Source |
|---|---|---|---|
| Electron (incl. Chromium, Node.js, FFmpeg) | 33.x | MIT (+ bundled third-party licenses) | https://github.com/electron/electron |
| bonjour-service | 1.4.x | MIT | https://github.com/onlxltd/bonjour-service |
| qrcode | 1.5.x | MIT | https://github.com/soldair/node-qrcode |
| electron-builder (build tool only) | 25.x | MIT | https://github.com/electron-userland/electron-builder |

The packaged application contains the complete license texts of Electron and Chromium (`LICENSE`, `LICENSES.chromium.html`)
next to the executable. Transitive npm dependencies and their licenses are listed in `package-lock.json`.

**Not included:** the Sony *Camera Remote SDK*. It is licensed by Sony under its own terms, may not be redistributed and is
therefore never part of this repository or its releases (see `docs/SONY-SDK.md`).
