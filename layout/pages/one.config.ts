const id = 'dev.one.repro.speed'

export default {
  app: { name: 'One speed', scheme: 'onespeed' },
  native: { app: { android: { applicationId: id }, ios: { bundleId: id } } },
  web: { defaultRenderMode: 'spa' },
}
