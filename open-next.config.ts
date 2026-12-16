// OpenNext Cloudflare adapter configuration.
// Install `@opennextjs/cloudflare` when deploying to Cloudflare Workers:
//   pnpm add -D @opennextjs/cloudflare wrangler
//   npx opennextjs-cloudflare build
const openNextConfig = {
  default: {
    override: {
      wrapper: "cloudflare-node",
      converter: "edge",
      incrementalCache: "dummy",
      tagCache: "dummy",
      queue: "dummy",
    },
  },
};

export default openNextConfig;
