// GitHub Pages keeps its existing repository subpath. Standalone hosting and
// the managed browser preview explicitly opt into the domain root.
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...config.experiments,
    baseUrl: process.env.CQ_WEB_BASE_URL ?? config.experiments?.baseUrl ?? '',
  },
});
