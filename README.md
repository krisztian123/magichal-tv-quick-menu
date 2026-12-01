# Magichal TV Quick Menu

Experimental Home Assistant quick menu for rooted LG webOS TVs. Compact overlay, live entity states, and a Home Assistant app (add-on) to edit the tile layout. TV web configuration runs on port 8765.

## Versions

- TV app: 0.4.1
- Home Assistant app: 0.3.0

## Build and install

On Linux with GNU tar, ar, SSH and SCP:

```sh
sh scripts/build-ipk.sh
sh scripts/install-tv.sh TV_IP
```

Replace `TV_IP` with the actual IPv4 address. Configure Home Assistant URL and token on the TV's configuration page. The default HA address is `http://homeassistant.local:8123`. See [Hungarian installation notes](docs/telepites.txt). New installations require changing the initial admin/admin password. Upgrades keep existing credentials.

The Home Assistant app can be installed from the local apps directory, or from the GitHub repository URL once published and accessible to Supervisor. A repository installation is distinct from an existing local app installation; do not run both editors simultaneously.

## Security and status

Experimental software, not production-audited. Rooted TV required; do not expose port 8765 to the internet. HTTP is unencrypted; use a trusted network or SSH tunnel. The default config contains no token. Never commit device configuration, credentials or runtime files. The boot hook and privilege boundaries should receive a security review before public distribution. Actual webOS installation and boot behavior require hardware testing.

No license has been selected yet. Public redistribution terms will be decided by the project owner.
