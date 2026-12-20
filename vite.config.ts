import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  let releaseMeta = {
    version: '2.6.0',
    minSupportedVersion: '2.6.0',
    forceUpdate: true,
    maintenanceMode: false,
    maintenanceMessageBn: 'অ্যাপটিতে নতুন আপডেট চলছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
    maintenanceMessageEn: 'We are applying an update. Please check back shortly.',
    notesBn: ['নতুন ফিচার ও নিরাপত্তা আপগ্রেড'],
    notesEn: ['New features and security improvements'],
  };
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, 'app-release.json'), 'utf8');
    releaseMeta = {...releaseMeta, ...JSON.parse(raw)};
  } catch {
    // use defaults if release file missing
  }
  const releasedAtIso = new Date().toISOString();
  const buildId = process.env.APP_BUILD_ID || `${releaseMeta.version}-${Date.now().toString(36)}`;

  return {
    define: {
      __APP_VERSION__: JSON.stringify(releaseMeta.version),
      __APP_BUILD_ID__: JSON.stringify(buildId),
      __APP_RELEASED_AT__: JSON.stringify(releasedAtIso),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          if (fs.existsSync(distDir)) {
            fs.writeFileSync(
              path.join(distDir, 'version.json'),
              JSON.stringify(
                {
                  ...releaseMeta,
                  buildId,
                  releasedAtIso,
                },
                null,
                2
              ),
              'utf8'
            );
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
