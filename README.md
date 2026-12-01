# Magichal TV Quick Menu

Experimental **0.5.0** console-free installation candidate for rooted LG webOS TVs. HA app 0.3.1. Not hardware-tested; do not advertise the repository as ready until a release is verified.

## Target user setup

1. In Homebrew Channel, add `https://raw.githubusercontent.com/krisztian123/magichal-tv-quick-menu/main/repo.json` (requires a published release with IPK and manifest).
2. Install and open Magichal TV Quick Menu. The bundled JS service starts its HTTP server; the overlay displays the configuration address if no token is saved.
3. Open `http://TV_IP:8765` on a trusted LAN. Sign in with `admin/admin`, change the password, set the HA URL and long-lived access token, save.
4. In HA OS Settings → Apps → App store → Repositories, add `https://github.com/krisztian123/magichal-tv-quick-menu`. Install/start Magichal TV Menu; open Ingress, add tiles and save.

No Linux or console on the end-user side. HA OS/Supervisor and an already rooted TV with Homebrew Channel are required. The JS service keeps an activity alive; behavior on real hardware must be verified. After a reboot, open the app again. No automatic root boot hook is installed.

## Tested environment / compatibility

The earlier 0.4.x prototype was tested on the following physical TV:

| Component | Tested environment |
| --- | --- |
| TV | LG OLED55A13LA (2021 A1 OLED) |
| webOS | 6.6.0 (build 2001) |
| LG firmware | 03.60.96 |
| Root method | SlopBro |
| Node.js on TV | 8.12.0 |
| Home Assistant | Supervisor-managed Home Assistant with app/add-on support; exact version not recorded |

The previous overlay and HTTP configuration server were exercised on this TV. Version 0.5.0 introduces a different bundled webOS JavaScript service and has not yet been validated on physical hardware. A successful CI build is not a hardware compatibility test. Other TV models, firmware versions and webOS releases are currently unverified.

## Important security and migration notes

Port 8765 uses HTTP. Never expose it to the internet; use a trusted network. Credentials are stored in the service's private home directory with restrictive permissions; the web password is salted PBKDF2-SHA256. The HA token is stored for use by the TV and is not returned through the HTTP UI. The service checks Luna sender identity before providing configuration; verify this and filesystem isolation on the target TV. The prototype 0.4.x used a different root-managed background process and boot hook: it is NOT automatically migrated. It may occupy port 8765; test clean installations first. Do not claim that upgrade from 0.4.x is console-free until a migration has been tested. New 0.5.x installs must be tested for data retention on upgrades. No default real HA credentials.

## Development / publication

GitHub Actions builds test IPK and manifest. After actual hardware testing, create a release and attach both assets with their original file names. Do not publish untested builds as stable. Homebrew feed resolves the latest published release. Developers can also run `sh scripts/build-ipk.sh` and `python3 scripts/manifest.py`; end users never need these commands. No license selected yet.
