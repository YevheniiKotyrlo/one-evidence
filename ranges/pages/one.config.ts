const id = 'dev.one.repro.ranges'

export default {
  app: { name: 'One ranges', scheme: 'oneranges' },
  native: { app: { android: { applicationId: id }, ios: { bundleId: id } } },
  web: { defaultRenderMode: 'spa' },
}
