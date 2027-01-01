# LAMP_NU31

Run npm install on a fresh checkout, then npm run dev. Open http://127.0.0.1:4173 on this computer. The server uses only Node built-ins, so npm start also works directly with a prebuilt dist folder. Run npm test to rebuild and check the WLED and service worker logic.

Choose **Scan for WLED devices** to check saved lamps, wled.local and their reported neighbors. Select **Add** on a result or use **Advanced → Enter IP manually** to enter an IP address or hostname. Then select the saved lamp. Allow local network access if prompted. Power and brightness apply globally. Swatches select a solid color on segment 0. The first swatch uses the dedicated white channel.

For workshop QR codes, use `https://lamp.nu31.space/?add_lamp=wled-42.local`. Supply a hostname without a protocol or path. Students can name the lamp and confirm **Add device**. A saved HTTP address opens its controls directly.

On your phone, open [LAMP_NU31](https://lamp.nu31.space/) once before going offline. Install from the browser menu or Add to Home Screen. The service worker caches only the app. The phone must still reach WLED over Wi-Fi. If the browser blocks HTTP access from HTTPS, use a trusted local HTTPS reverse proxy for WLED and enter its HTTPS origin. Keep the lamp private to your LAN.

API reference https://kno.wled.ge/interfaces/json-api/

For phone testing on trusted Wi-Fi, run npm run lan and open the printed URL on your phone. Anyone on that network can access the static app while it runs. Press Ctrl+C to stop. LAN HTTP is for testing controls only.

## Production

GitHub Actions builds and tests the PWA in Docker. Pushes to main publish a commit-tagged image to GHCR and deploy the lamp stack. Deployment uses organization Actions variables HOST and USERNAME and the repository secret LAMP_DEPLOY_KEY for the Swarm manager. Restrict its public key with the authorized_keys options `restrict,command="/bin/bash $HOME/.lamp/deploy-stack.sh"`. Install .github/deploy-stack.sh and docker-stack.yml in ~/.lamp on the manager and refresh these copies when changing the deployment configuration. SSH verifies the manager against .github/swarm_known_hosts. The runner forwards its temporary GHCR credentials for deployment. For later rescheduling on uncached nodes, provide persistent package read access or rerun the workflow.

Caddy in nu31hackerspace/infra routes lamp.nu31.space to lamp_app:8080 over infra_reverse-proxy. Cloudflare provides DNS and HTTPS. Only static files are served. WLED requests go from the browser directly to the local network.

## Effects

The [main catalog](effects.js) includes 28 audio-reactive effects for the RGBW rings or nine for a single-output CCT bar. On RGB lamps, choosing a color in the main card switches to solid light and turns off Live audio when available. White-only bars retain the Solid color card. The rings use segment 0 as a single strip.

Expand **other** for the lamp’s remaining effects. The PWA reads names from `/json/eff` and controls, defaults and compatibility from `/json/fxdata`. It skips reserved slots, main catalog IDs and matrix-only modes. If metadata is missing, unmarked modes default to strip compatibility and may lack controls. Without an effect list the main section still works.

Color-based effects depend on the controller converting RGB to white. The bar uses white over black and keeps its color temperature. RGBW effects start with the selected color or white over black. Switching effects applies the new defaults and preserves brightness. Tap the active effect again or use Customize to adjust it. Changing colors there keeps the effect and audio mode intact.

On lamps reporting WLED AudioReactive state and an I2S digital input, **Live audio** toggles the audio module for the whole lamp. When audio is off and WLED omits the source, the app checks `/json/cfg` for a digital microphone with sound sync disabled. Switching it off keeps the selected effect running with simulated sound. A quiet live microphone can still produce little movement. The firmware must include the listed modes, including 1D particle support for PS effects. Palette names come from `/json/pal`.
