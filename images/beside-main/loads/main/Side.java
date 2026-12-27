package dev.peach.core;

import java.nio.charset.StandardCharsets;
import java.util.function.Consumer;

/** main's way in: an address becomes a string, as NewStringUTF makes one. */
final class Side {
  private Side() {}

  private static String read(byte[] address) { return new String(address, StandardCharsets.UTF_8); }

  static void load(PeachImageLoader loader, int resource, byte[] address, Consumer<PeachImageLoader.LoadedPicture> loaded) {
    loader.load(resource, read(address), loaded);
  }

  static void prefetch(PeachImageLoader loader, byte[] address) { loader.prefetch(read(address)); }

  static void request(PeachImageLoader loader, int id, byte[] address, String headers, boolean prefetch) {
    loader.request(id, read(address), headers, prefetch);
  }

  static boolean isCached(PeachImageLoader loader, byte[] address) { return loader.isCached(read(address)); }
}
