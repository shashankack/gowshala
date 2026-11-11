import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { cdnAdapter } from "@vinext/cloudflare/cache/cdn-adapter";
import { imagesOptimizer } from "@vinext/cloudflare/images/images-optimizer";

export default defineConfig({
  plugins: [
    vinext({
      cache: { cdn: cdnAdapter() },
      images: { optimizer: imagesOptimizer() },
    }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
  server: {
    // Cloudflare quick tunnels (cloudflared --url) use *.trycloudflare.com
    allowedHosts: [".trycloudflare.com"],
    watch: {
      // Nested Next package under /web is separate; watching it on Windows
      // can throw EBUSY and kill the vinext process.
      ignored: ["**/web/**", "**/dist/**", "**/.wrangler/**"],
      usePolling: false,
    },
  },
});
