import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.pathway.app',
  appName: 'Pathway',
  webDir: 'dist',
  android: {
    // Serve the app from https://localhost inside the WebView.
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
  plugins: {
    // Send fetch/XHR through native HTTP so the existing Railway backend
    // works without adding the app's origin to its CORS list.
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
