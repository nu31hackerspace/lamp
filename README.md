# LAMP_NU31

Run npm install on a fresh checkout, then npm run dev. Open http://127.0.0.1:4173 on this computer. The server uses only Node built-ins, so npm start also works directly with a prebuilt dist folder. Run npm test to rebuild and check the WLED and service worker logic.

Choose **Scan for WLED devices** to check saved lamps, wled.local and their reported neighbors. Select **Add** on a result or use **Advanced → Enter IP manually** to enter an IP address or hostname. Then select the saved lamp. Allow local network access if prompted. Power and brightness apply globally. Swatches and scenes select a solid color on segment 0. The first swatch uses the dedicated white channel. Scenes are local shortcuts and do not overwrite WLED presets.

On your phone, open [LAMP_NU31](https://lamp.nu31.space/) once before going offline. Install from the browser menu or Add to Home Screen. The service worker caches only the app. The phone must still reach WLED over Wi-Fi. If the browser blocks HTTP access from HTTPS, use a trusted local HTTPS reverse proxy for WLED and enter its HTTPS origin. Keep the lamp private to your LAN.

API reference https://kno.wled.ge/interfaces/json-api/

For phone testing on trusted Wi-Fi, run npm run lan and open the printed URL on your phone. Anyone on that network can access the static app while it runs. Press Ctrl+C to stop. LAN HTTP is for testing controls only.

## Production

GitHub Actions builds and tests the PWA in Docker. Pushes to main publish a commit-tagged image to GHCR and deploy the lamp stack. Deployment uses organization Actions variables HOST and USERNAME and the repository secret LAMP_DEPLOY_KEY for the Swarm manager. Restrict its public key with the authorized_keys options `restrict,command="/bin/bash $HOME/.lamp/deploy-stack.sh"`. Install .github/deploy-stack.sh and docker-stack.yml in ~/.lamp on the manager and refresh these copies when changing the deployment configuration. SSH verifies the manager against .github/swarm_known_hosts. The runner forwards its temporary GHCR credentials for deployment. For later rescheduling on uncached nodes, provide persistent package read access or rerun the workflow.

Caddy in nu31hackerspace/infra routes lamp.nu31.space to lamp_app:8080 over infra_reverse-proxy. Cloudflare provides DNS and HTTPS. Only static files are served. WLED requests go from the browser directly to the local network.

## First setup after flashing

Open **Set up a new WLED controller** on the device list. The guide assumes the [standard WLED access point](https://kno.wled.ge/basics/getting-started/). Switch networks in system settings and enter home credentials directly in WLED. The PWA never receives them. After reconnecting, scan and add the lamp.

## Effects

The illustrated picker uses one catalog in `effects.js`. RGBW and RGBW+CCT lamps get Solid color, Candle, Fade, Fire flicker, Heartbeat and Juggles alongside the four color scenes. RGB-only devices keep their color scenes. Lamps reporting one logical LED, one segment and tunable white without RGB get the six WLED effects only.

The picker hides effects missing from the lamp’s `/json/eff` list. When that endpoint is unavailable it falls back to standard WLED IDs. Effects keep the current brightness and temperature and use the selected RGB color or white over black. Juggles responds to WLED audio input or its sound simulation. Color scenes set a solid color and brightness.
