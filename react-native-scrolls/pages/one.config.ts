const id = 'dev.one.repro.speed'

export default {
  app: { name: 'One speed', scheme: 'onespeed' },
  native: { reactNative: true, app: { android: { applicationId: id }, ios: { bundleId: id } } },
}
