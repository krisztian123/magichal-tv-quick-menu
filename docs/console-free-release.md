# Console-free release design

Target: next experimental release (0.5.0). This is a specification, not a claim of implementation.

- One Git repository serves the HA app store via root repository.yaml and a Homebrew feed via a separately hosted HTTPS JSON index and release manifests/IPKs.
- GitHub Actions builds release artifacts; consumers never need Linux, SSH, SCP, compilation, or manual scripts.
- Package a dedicated Node.js webOS JS service with the TV app, with matching service registration metadata. First app launch requests a narrowly scoped start operation. Prefer no privileged shell execution. Use the supported activity/subscription lifecycle to maintain the service while required; do not assume hidden web apps execute indefinitely. Ensure a single listener on 8765; report errors and restart on launch. No boot hook requirement for the initial release.
- Service owns persistent configuration and salted password hashes; do not store tokens in installed executable source files. Limit configuration access to the owning application; validate Luna caller/access policy and do not expose credentials over unauthenticated HTTP. Preserve data on upgrade.
- Default admin/admin with mandatory first password change before HA credentials can be saved; rate limiting, CSRF and host validation, no reflected token. LAN-only HTTP with clear security notice; evaluate HTTPS or a protected first-use pairing flow.
- TV setup UI: first-run setup address and service status only; normal overlay has device tiles without settings buttons. Browser handles HA address/token, connection test and TV display settings. HA app handles entity selection, tile order and style through authenticated ingress.
- HA repository-based install must work with a non-local Supervisor slug; avoid hardcoded local_magichal_tv_menu links.
- Release gate: inspect for secrets; test fresh Homebrew install and upgrade without SSH, first-run password change, token save, HA connection, background server after hiding/closing overlay, restart/reopen behavior, LAN access, HA repo installation and data persistence. Verify on real webOS 6 hardware before advertising compatibility. No public install feed until the IPK and tests are ready.
