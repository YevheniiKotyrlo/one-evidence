package dev.peach.core;

import android.graphics.Bitmap;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/** The core's drawings, each written as `svg`, 600 by 500, which count who holds them. */
final class PeachVector {
  static final List<String> addresses = new ArrayList<>();
  private static final List<Integer> holders = new ArrayList<>();

  private PeachVector() {}

  static void reset() { addresses.clear(); holders.clear(); }
  static int held() { return holders.stream().mapToInt(Integer::intValue).sum(); }

  static long decodeSvg(byte[] encoded, String address) {
    if (!"svg".equals(new String(encoded, StandardCharsets.UTF_8))) return 0;
    addresses.add(address);
    holders.add(1);
    return holders.size();
  }

  private static void hold(long svg, int more) {
    int now = holders.get((int) svg - 1) + more;
    if (now < 0 || (more > 0 && now == 1)) throw new AssertionError("a drawing is held after its last holder left it");
    holders.set((int) svg - 1, now);
  }

  static long retainSvg(long svg) { hold(svg, 1); return svg; }
  static void releaseSvg(long svg) { hold(svg, -1); }
  static int[] svgSize(long svg) { return new int[] {600, 500}; }
  static long rasterSvg(long svg, Bitmap bitmap) { return 0; }
}
