package dev.peach.core;

import java.util.function.Consumer;

/** The change's way in: an address is copied into Java's bytes, as javaBytes does. */
final class Side {
  private Side() {}

  private static PeachImageLoader.Address read(byte[] address) { return new PeachImageLoader.Address(address.clone()); }

  static void load(PeachImageLoader loader, int resource, byte[] address, Consumer<PeachImageLoader.LoadedPicture> loaded) {
    loader.load(resource, read(address), loaded);
  }

  static void prefetch(PeachImageLoader loader, byte[] address) { loader.prefetch(read(address)); }

  static void request(PeachImageLoader loader, int id, byte[] address, String headers, boolean prefetch) {
    loader.request(id, read(address), headers, prefetch);
  }

  static boolean isCached(PeachImageLoader loader, byte[] address) { return loader.isCached(read(address)); }
}
