# Magichal TV Quick Menu

Home Assistant quick menu for rooted LG webOS TVs.

**Development status:** experimental. The console-free installation flow below is the target for the next release, not an available release yet. Hardware testing is required.

## End-user installation (planned)

### LG webOS TV

1. Open Homebrew Channel on a rooted TV.
2. Add the Magichal Homebrew repository (feed URL to be published with the first tested release).
3. Install Magichal TV Quick Menu.
4. Open the application once. It starts its bundled background HTTP service and shows the setup address if it is not configured.
5. On a phone or computer on the same trusted LAN, open `http://TV_IP:8765`.
6. Sign in as `admin` with password `admin`, then change the password before configuring anything else.
7. Enter the Home Assistant URL and a long-lived access token, test the connection, and save.

The overlay is for device controls only. All settings are in the browser. Closing or hiding the overlay should not interrupt the configuration service during its intended background lifetime. Reopening the app must restart the service if necessary.

### Home Assistant OS

1. Open Settings → Apps (Add-ons) → App store → Repositories.
2. Add `https://github.com/krisztian123/magichal-tv-quick-menu`.
3. Install and start Magichal TV Menu.
4. Open its web UI and select, arrange and style the tiles.

This repository installation is planned; the app files must be published before it works. Home Assistant Container does not provide the Supervisor app store.

## Security

Rooted TV and Homebrew Channel are prerequisites. Do not expose port 8765 to the internet. HTTP is unencrypted. Use a trusted LAN; first-use default credentials are public, so change them immediately. Store credentials using salted password hashing and keep runtime configuration and HA tokens out of the repository. Never return the saved token in browser configuration responses. Avoid a general-purpose root execution endpoint in the new design. The project is not production-audited.

## Development

Previous prototype: TV 0.4.1 / HA app 0.3.0. Developer build scripts are not end-user requirements. See [console-free release design](docs/console-free-release.md).

No license has been selected yet.
