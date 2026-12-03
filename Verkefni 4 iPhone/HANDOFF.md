# iPhone Launch AR

- Goal: open the Kyogre WebXR project on iPhone through Variant Launch, with a desktop QR option.
- Project: `C:/Users/solvi/OneDrive/Documents/FORR3FV05EU/Verkefni 4 iPhone`.
- Original `Verkefni 4` files are unchanged.
- Connected `Solvi's Project`, Developer plan. Billing showed no paid subscription and no payment methods. Latest observed usage: 5 / 3000 monthly views on 2026-11-30.
- Authorized domain: `jnkv2md3-5500.eun1.devtunnels.ms`.
- Configured the project's SDK key locally in `launch-config.js`; credentials are intentionally omitted here.
- Files changed: `launch-config.js`, `qr.js`, `main.js`, `index.html`, `README.md`, this record.
- Verified in the real Edge session: authorized domain appears in dashboard; SDK initialization succeeds on the public page; QR generates an official Launch handoff link. Converted SDK v1's HTTP Launch link to HTTPS on the same official host.
- Earlier isolated fixture tests covered QR decoding, URL validation, SDK failure, initialization order, and mocked iOS handoff. Node syntax checks passed.
- No paid plan, payment method, extra usage, or auto-top-up enabled. Stop on exhausted or unverified free quota. Backups are in the Codex task's `work/launch-connect-backup-*`, `work/launch-qr-fix-*`, and `work/launch-phone-ui-*` directories; no credential-bearing reports were created.
- Remaining check: scan the Launch QR with the iPhone system Camera, open Launch, allow camera access, select Opna í AR, and place Kyogre using the hit-test ring. Physical iPhone AR, light estimation, and permissions are not verified.
- The dev tunnel must remain running. If its hostname changes, update `publicUrl` and authorize the new exact hostname before testing again.
