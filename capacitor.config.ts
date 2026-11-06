import type { CapacitorConfig } from '@capacitor/cli';

// Confirm this identifier in both developer accounts before the first upload.
const config: CapacitorConfig = {
  appId: 'com.msnventures.pipefitterfieldtool',
  appName: 'Pipefitter Field Tool',
  webDir: 'dist-mobile',
  backgroundColor: '#07101b',
  ios: { contentInset: 'automatic' },
  android: { allowMixedContent: false },
};

export default config;
