# Security

- The receiver only listens on your local network (port 47811). Every request and response body is encrypted
  (ChaCha20-Poly1305) with the secret from the pairing QR code; requests with a wrong key are rejected.
- Treat the pairing QR code like a password. "Neu koppeln" in the app creates a new secret and invalidates the old one.
- Do not expose port 47811 to the internet.

Found a vulnerability? Please open a private security advisory on GitHub (Security tab → "Report a vulnerability") instead of a public issue.
