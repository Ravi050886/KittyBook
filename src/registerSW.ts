import { registerSW } from 'virtual:pwa-register';

// Register the PWA service worker and listen for updates
const updateSW = registerSW({
  onNeedRefresh() {
    if (confirm('A new version of KittyBook is available. Tap OK to refresh and update.')) {
      updateSW(true);
    }
  },
  onOfflineReady() {
    console.log('KittyBook is now ready to work offline.');
  },
});
