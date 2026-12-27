import com.sun.management.ThreadMXBean;
import java.lang.management.ManagementFactory;
import java.lang.reflect.Method;
import java.net.URL;
import java.net.URLClassLoader;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Gives One 3.26.3's frame loop and the change's the same random runs. With no keyboard the two do the same at each
 * refresh. With one, both hear the same reports, the change the keyboard's and the native views' in the order they happened, no refresh has two frames, no frame asked for comes
 * later than on main, with a delay or without, nor does a pager's move, and what follows the keyboard is off it in no picture. After late frames
 * each loop passes over refreshes of its own, so there the two are told beside each other in all. What each run allocates
 * is counted too, over the stand-ins both sides share.
 */
public final class Compare {
  private static final ThreadMXBean memory = (ThreadMXBean) ManagementFactory.getThreadMXBean();
  private static int failures;
  private static long allocated;

  public static void main(String[] arguments) throws Exception {
    Method main = side(arguments[0]), change = side(arguments[1]);
    int runs = Integer.parseInt(arguments[2]);
    for (boolean busy : new boolean[] {false, true}) for (boolean keyboards : new boolean[] {false, true}) {
      long[][] sums = new long[2][8];
      long later = 0, latest = 0;
      int[] outOfOrder = new int[2];
      long[] bytes = new long[2];
      for (long seed = 0; seed < runs; seed++) {
        Map<String, Object> on = play(main, seed, keyboards, busy);
        long mains = allocated;
        Map<String, Object> with = play(change, seed, keyboards, busy);
        // the first runs load classes
        if (seed >= 100) {
          bytes[0] += mains;
          bytes[1] += allocated;
        }
        String run = (keyboards ? "a keyboard" : "no keyboard") + (busy ? ", late frames" : "") + ", seed " + seed;
        for (String same : List.of("heard", "events", "sent", "sent events", "steps", "movements", "pager moves"))
          expect(on.get(same).equals(with.get(same)), run, "the sides differ in " + same);
        if (!keyboards) expect(on.equals(with), run, "the change does something else");
        for (Map<String, Object> each : List.of(on, with)) {
          String of = each == on ? "main: " : "the change: ";
          expect((int) each.get("most in a refresh") <= 1, run, of + each.get("most in a refresh") + " frames in a refresh");
          expect((int) each.get("lost") == 0, run, of + "a frame asked for never comes");
          expect((int) each.get("backwards") == 0, run, of + "a frame goes back in time");
          expect((int) each.get("forbidden") == 0, run, of + "a frame begins while none may");
          expect((boolean) each.get("rests"), run, of + "does not come to rest");
          expect((boolean) each.get("answers"), run, of + "an answer to an event is lost or told twice");
          if (!(boolean) each.get("in order")) outOfOrder[each == on ? 0 : 1]++;
          expect(((List<?>) each.get("heard")).size() == (int) each.get("sent"), run, of + "a report is lost or told twice");
          expect(((List<?>) each.get("events")).size() == (int) each.get("sent events"), run, of + "an event is lost or told twice");
        }
        expect((boolean) with.get("in order"), run, "the change: the page hears of things in another order than they happened");
        expect((int) with.get("off") == 0, run, "the change: what follows the keyboard is off it in " + with.get("off") + ", at " + with.get("off at"));
        if (!busy) expect((int) with.get("late caret") <= (int) on.get("late caret"), run, "the change: a frame asked for with a delay comes late at " + with.get("late caret") + " refreshes, on main at " + on.get("late caret"));
        if (!busy) expect((int) with.get("pager off") <= (int) on.get("pager off"), run, "the change: a pager's move comes later, at " + with.get("pager off at"));
        List<?> before = (List<?>) on.get("served"), after = (List<?>) with.get("served");
        for (int at = 0; at < before.size(); at++) {
          int by = (int) after.get(at) - (int) before.get(at);
          if (by > 0) later++;
          latest = Math.max(latest, by);
        }
        int column = 0;
        for (String each : List.of("frames", "off", "steps", "movements", "pager off", "pager moves", "late caret")) {
          sums[0][column] += (int) on.get(each);
          sums[1][column++] += (int) with.get(each);
        }
      }
      if (!busy) expect(later == 0, keyboards ? "a keyboard" : "no keyboard", later + " frames asked for come later, by " + latest);
      System.out.printf("%s%s, %d runs, main and the change: frames %d and %d; the keyboard's follower off it in %d and %d of %d steps, %d movements; a pager's in %d and %d of %d moves; a caret's frame missed at %d and %d refreshes; frames later than on main %d, by %d at most; runs told in another order than things happened %d and %d; bytes a run %d and %d%n",
          keyboards ? "a keyboard" : "no keyboard", busy ? ", late frames" : "", runs, sums[0][0], sums[1][0], sums[0][1], sums[1][1],
          sums[0][2], sums[0][3], sums[0][4], sums[1][4], sums[0][5], sums[0][6], sums[1][6], later, latest, outOfOrder[0], outOfOrder[1], bytes[0] / (runs - 100), bytes[1] / (runs - 100));
    }
    System.out.println(failures == 0 ? "each rule holds" : failures + " rules broken");
    if (failures > 0) System.exit(1);
  }

  private static final Map<String, Integer> told = new TreeMap<>();

  private static void expect(boolean holds, String run, String broken) {
    if (holds) return;
    failures++;
    if (told.merge(broken.replaceAll("[0-9]+", "n"), 1, Integer::sum) <= 3) System.out.println(run + ": " + broken);
  }

  private static Method side(String classes) throws Exception {
    URLClassLoader loader = new URLClassLoader(new URL[] {Path.of(classes).toUri().toURL()}, null);
    return loader.loadClass("dev.peach.core.Play").getMethod("run", long.class, boolean.class, boolean.class);
  }

  @SuppressWarnings("unchecked")
  private static Map<String, Object> play(Method side, long seed, boolean keyboards, boolean busy) throws Exception {
    long before = memory.getCurrentThreadAllocatedBytes();
    Map<String, Object> told = (Map<String, Object>) side.invoke(null, seed, keyboards, busy);
    allocated = memory.getCurrentThreadAllocatedBytes() - before;
    return told;
  }
}
