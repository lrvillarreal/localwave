import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
  plugins: [react(), VitePWA({
    strategies: 'injectManifest', srcDir: 'src', filename: 'sw.ts',
    registerType: 'prompt', injectRegister: false, manifest: false,
    injectManifest: { globPatterns: ['**/*.{js,css,html,png,svg,ico,webmanifest}'], maximumFileSizeToCacheInBytes: 4 * 1024 * 1024 },
    devOptions: { enabled: false },
  })],
});
