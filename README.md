# Magichal TV Quick Menu

Home Assistant quick controls for rooted LG webOS TVs. TV app **0.5.3**, Home Assistant app **0.3.1**.

The first working hardware-tested configuration is the v0.5.2 package with the storage-path fix now included in v0.5.3. The final rebuilt v0.5.3 IPK still needs a clean installation check.

## Installation

1. On an already rooted LG TV with Homebrew Channel, add this repository:
   `https://raw.githubusercontent.com/krisztian123/magichal-tv-quick-menu/main/repo.json`
2. Install Magichal TV Quick Menu (v0.5.3 or later) and open it once.
3. On a phone or computer on the same trusted LAN, open `http://TV_IP:8765`. Sign in with `admin/admin`, change the password, enter the Home Assistant URL and long-lived access token, then save.
4. In Home Assistant OS/Supervisor, open Settings → Apps (Add-ons) → App store → Repositories and add:
   `https://github.com/krisztian123/magichal-tv-quick-menu`
5. Install and start Magichal TV Menu, open its web UI, select and arrange tiles, then save.

No Linux, SSH or console is required for a new installation. Rooted TV with Homebrew Channel and a Supervisor-managed HA installation are prerequisites. Home Assistant Container does not include the app store. Open the TV app after a reboot to start its configuration service. The TV interface shows controls; settings are managed in the browser.

## Tested environment

| Component | Tested environment |
| --- | --- |
| TV | LG OLED55A13LA (2021 A1 OLED) |
| webOS | 6.6.0 (build 2001) |
| LG firmware | 03.60.96 |
| Root method | SlopBro |
| Node.js on TV | 8.12.0 |
| Home Assistant | Supervisor-managed; exact version not recorded |

The project owner confirmed successful web configuration, HA operation, background service behavior and reopening after reboot with the v0.5.2 package and the storage-path fix applied on-device. v0.5.3 incorporates that fix without manual commands. A clean installation of the newly built IPK and other TV models/firmware remain to be verified.

## Security and migration

Port 8765 uses unencrypted HTTP. Use a trusted LAN only; never expose it to the internet. Change the default password immediately. Passwords are stored as salted PBKDF2-SHA256 hashes; the HA token is stored for use by the TV. The configuration is saved under /media/internal/.magichal-haoverlay in the service environment, with restrictive filesystem permissions. No default real HA credentials. The project is not security-audited.

The old 0.4.x prototype used a separate root-managed server and boot hook and may occupy port 8765; automatic migration is not implemented. Do not run both servers. Back up existing settings before upgrades. No automatic root boot hook is installed by 0.5.x.

## Development

GitHub Actions builds IPK and manifest. Developers can use the scripts in scripts/; end users do not need them. See [release notes](docs/release-v0.5.3.md) and [Hungarian instructions](docs/telepites.txt). No license has been selected yet.
