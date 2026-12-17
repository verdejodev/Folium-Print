export default {
  devIndicators: false,
  outputFileTracingRoot: process.cwd(),
  output: process.env.FOLIUM_STATIC === '1' ? 'export' : undefined,
}
