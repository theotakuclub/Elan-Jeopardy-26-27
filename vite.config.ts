import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Hostnames the dev server will answer to besides localhost.
 *
 * Vite refuses a request whose Host header it does not recognise: without
 * that check, a page on any website the host visits could talk to this dev
 * server through their browser and read the project off disk. A tunnel's
 * hostname is exactly such a stranger, which is why showing the portal to
 * the committee over ngrok is blocked until the name is named here.
 *
 * A leading dot means "this domain and anything under it", so a free tunnel
 * can be restarted — and it hands out a new name every time — without
 * editing this file again. Only the tunnel providers are listed, not `true`,
 * which would answer to any name at all.
 *
 * Dev and preview only. The game-night build is a folder of files and serves
 * itself; nothing here reaches it.
 */
const TUNNEL_HOSTS = ['.ngrok-free.dev', '.ngrok-free.app', '.ngrok.app', '.ngrok.io', '.trycloudflare.com'];

export default defineConfig({
  plugins: [react()],
  // Relative base so the built site also works when opened from a sub-path.
  base: './',
  server: { allowedHosts: TUNNEL_HOSTS },
  preview: { allowedHosts: TUNNEL_HOSTS },
});
