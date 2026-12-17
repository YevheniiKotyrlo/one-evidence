# onejs/one#1440: One's CLI, builds and tools on Windows

[`stress.ts`](stress.ts) runs each fix against the program it replaces or the host's own reader, with the base's code beside it where the defect shows on the host. Each check draws its cases from `--seed` and its own name, so every host runs the same ones:

```sh
bun stress.ts --source <onejs/one>/source/packages --out <folder> [--seed 1] [--only W1,A7] \
  [--java <JDK bin>] [--chrome <executable>] [--corpus <folder>]... \
  [--nitro <react-native-nitro-modules>] [--gradle-cache <folder>]
```

[`compare.ts`](compare.ts) times each step a fix puts on an Android build's path against what the base runs in its place, and a starter's web build by two `one` commands. Each round runs the base, the head and the base again in a rotated order; the base against itself is the noise floor:

```sh
bun compare.ts --source <onejs/one>/source/packages --out <folder> --corpus <folder>... \
  --nitro <react-native-nitro-modules> --gradle <Gradle home> --java <JDK bin> \
  --one-base <one> --one-head <one> --app <starter> [--rounds 15] [--only <measure>,...]
```
