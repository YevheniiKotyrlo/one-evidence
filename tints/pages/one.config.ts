const id = 'dev.one.repro.tints'

export default {
  app: { name: 'One tints', scheme: 'onetints' },
  native: { app: { android: { applicationId: id }, ios: { bundleId: id } } },
  web: { defaultRenderMode: 'spa' },
}
