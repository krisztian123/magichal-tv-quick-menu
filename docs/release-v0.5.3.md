# Magichal TV Quick Menu v0.5.3

First hardware-validated working release candidate, based on the v0.5.2 package with the storage-path fix tested directly on the TV.

- Fix webOS service EACCES errors by storing settings under /media/internal/.magichal-haoverlay instead of the read-only installation directory.
- Start the bundled configuration server on port 8765 when the app is opened.
- Keep the existing password hashing, mandatory first password change, and Home Assistant configuration.
- No SSH or Linux required for a new installation on an already rooted TV with Homebrew Channel.

Tested by the project owner: LG OLED55A13LA (2021), webOS 6.6.0 build 2001, LG firmware 03.60.96, Node.js 8.12.0. The v0.5.2 package with the storage fix applied on-device passed the reported functional checks (web setup, HA connection, background operation and reopen after reboot). The newly built v0.5.3 IPK still needs a clean installation check; other models and firmware are not verified.

Home Assistant app remains 0.3.1. Open the TV app after a reboot to start the service. Older 0.4.x prototype installations may require manual migration. HTTP configuration is for a trusted LAN only; change admin/admin immediately and never expose port 8765 to the internet. This is not a security audit.
