import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.genomeatlas.app",
  appName: "GenomeAtlas",
  webDir: ".next-static",
  bundledWebRuntime: false,
  backgroundColor: "#060b16",
  ios: {
    contentInset: "automatic",
    preferredContentMode: "mobile",
  },
};

export default config;
