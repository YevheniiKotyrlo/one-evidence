const id = 'dev.one.repro.keyboard'

export default {
  app: { name: 'One keyboard', scheme: 'onespeed' },
  native: { app: { android: { applicationId: id }, ios: { bundleId: id } } },
  web: { defaultRenderMode: 'spa' },
}
