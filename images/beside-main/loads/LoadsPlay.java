package dev.peach.core;

import android.content.Context;
import android.graphics.ImageDecoder;
import android.graphics.drawable.Drawable;
import android.os.CancellationSignal;
import android.os.Handler;
import com.sun.management.ThreadMXBean;
import java.lang.management.ManagementFactory;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

/**
 * Plays random loads of images against a build's own PeachImageLoader: elements that show an image and leave, prefetches,
 * size requests, drawables of native views, threads that end in any order and a loader that closes. Side.java is the
 * build's way in. Prints a line a run: its seed, then all the loader told, decoded and kept, in order.
 */
public final class LoadsPlay {
  private static final ThreadMXBean memory = (ThreadMXBean) ManagementFactory.getThreadMXBean();
  private static final int SHORT = 0, LONG = 1;
  private static final long[] bytes = new long[2];
  private static final int[] loads = new int[2];

  private final Random random;
  private final StringBuilder told = new StringBuilder();
  private final List<String> addresses = new ArrayList<>();
  private final List<CancellationSignal> signals = new ArrayList<>();
  private final PeachImageLoader loader = new PeachImageLoader(new Context(),
      (request, width, height, error) -> tell("size " + request + " " + width + "x" + height + (error == null ? "" : " " + error)));

  private LoadsPlay(long seed, boolean wide) {
    random = new Random(seed);
    String[] pictures = {"400x300", "1200x900", "1500x1100", "2600x1700", "svg", "broken"};
    for (int at = 0; at < 12; at++) {
      // two long ones may differ in a letter that no hash of some letters reads
      char[] rest = new char[random.nextInt(3) == 0 ? 60_000 + random.nextInt(2) : random.nextInt(40)];
      Arrays.fill(rest, 'a');
      if (rest.length > 0) rest[random.nextInt(rest.length)] = (char) ('b' + random.nextInt(3));
      String name = wide ? "\u00e9\u6f22" + "\u00e9".repeat(random.nextInt(3) * 20_000) : "";
      addresses.add("data:image/any;name=" + name + new String(rest) + "," + pictures[random.nextInt(pictures.length)]);
    }
  }

  private void tell(String line) { told.append(line).append('\n'); }

  private String address() { return addresses.get(random.nextInt(addresses.size())); }

  private static byte[] bytesOf(String address) { return address.getBytes(StandardCharsets.UTF_8); }

  private void show(int element, String address) {
    byte[] crossed = bytesOf(address);
    int kind = crossed.length < 200 ? SHORT : LONG;
    long before = memory.getCurrentThreadAllocatedBytes();
    Side.load(loader, element, crossed, image -> tell("shows " + element + " " + (image == null ? "none" :
        (image.picture == null ? "no picture" : image.picture.width + "x" + image.picture.height + (image.picture.bitmap == null ? "" : " bitmap"))
        + (image.encoded == null ? "" : " " + image.encoded.length + " bytes") + (image.svg == 0 ? "" : " svg " + image.svg))));
    bytes[kind] += memory.getCurrentThreadAllocatedBytes() - before;
    loads[kind]++;
  }

  private void step() {
    String address = address();
    int element = 1 + random.nextInt(8);
    switch (random.nextInt(12)) {
      case 0, 1, 2 -> show(element, address);
      case 3 -> loader.cancelLoad(element);
      case 4 -> Side.prefetch(loader, bytesOf(address));
      case 5 -> Side.request(loader, element, bytesOf(address), random.nextInt(4) == 0 ? "{\"a\":\"b\"}" : "{}", random.nextBoolean());
      case 6 -> loader.abort(element);
      case 7 -> {
        signals.add(loader.loadDrawable(address, drawable -> tell("drawable " + size(drawable))));
        if (random.nextInt(3) == 0) signals.get(random.nextInt(signals.size())).cancel();
      }
      case 8 -> tell("cached " + Side.isCached(loader, bytesOf(address)));
      case 9, 10 -> Executors.runOne(random);
      default -> {
        Runnable work = Handler.posted.poll();
        if (work != null) work.run();
      }
    }
  }

  private static String size(Drawable drawable) {
    return drawable == null ? "none" : drawable.getIntrinsicWidth() + "x" + drawable.getIntrinsicHeight();
  }

  private String play() {
    ImageDecoder.decodes.clear();
    PeachVector.reset();
    for (int step = 0; step < 160; step++) step();
    boolean settles = random.nextInt(4) != 0;
    if (!settles) loader.close();
    while (Executors.runOne(random) || !Handler.posted.isEmpty())
      for (Runnable work; (work = Handler.posted.poll()) != null;) work.run();
    for (String address : addresses) tell("holds " + Side.isCached(loader, bytesOf(address)));
    if (settles) loader.close();
    tell("decoded " + ImageDecoder.decodes + " drawings " + PeachVector.addresses.hashCode() + " still held " + PeachVector.held());
    return told.toString();
  }

  public static void main(String[] arguments) {
    long first = Long.parseLong(arguments[0]), runs = Long.parseLong(arguments[1]);
    boolean wide = arguments[2].equals("wide");
    for (long seed = first; seed < first + runs; seed++) System.out.println(seed + " " + new LoadsPlay(seed, wide).play().replace("\n", "; "));
    for (int kind = SHORT; kind <= LONG; kind++)
      System.err.println((kind == SHORT ? "a short address: " : "a long one: ") + bytes[kind] / Math.max(1, loads[kind]) + " bytes a load on the main thread, " + loads[kind] + " loads");
  }
}
