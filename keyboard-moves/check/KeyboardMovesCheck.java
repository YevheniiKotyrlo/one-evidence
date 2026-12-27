package dev.peach.core;

import android.os.Handler;
import android.view.View;
import android.view.animation.AnimationUtils;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsAnimationCompat;
import androidx.core.view.WindowInsetsCompat;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public class KeyboardMovesCheck {
  private static final int REFRESH = 8;
  private static final int TALL = 900;
  private static final int LASTS = 35;

  /** Where a refresh has the keyboard's step: a finger's comes as input, and before Android 11 it is one of the display's callbacks. */
  private enum Step { AFTER_THE_CALLBACKS, AMONG_THE_CALLBACKS, AS_INPUT }

  public static void main(String[] args) {
    for (Step step : Step.values()) {
      alone(step);
      besideAnAnimation(step);
      atOnce(step);
      for (long seed = 0; seed < 5_000; seed++) anyOrder(step, seed);
    }
    heldStill();
    besideALaterFrame();
    attachedMeanwhile();
    turnedAround(Step.AMONG_THE_CALLBACKS);
    turnedAround(Step.AFTER_THE_CALLBACKS);
    letGo(Step.AMONG_THE_CALLBACKS);
    letGo(Step.AFTER_THE_CALLBACKS);
    System.out.println("what follows the keyboard is placed in the frame that shows its step");
  }

  private static void alone(Step step) {
    Window window = new Window(step);
    for (int height : new int[] {TALL, 0, TALL}) {
      window.move(height, LASTS);
      window.refreshes(1);
      window.takes(LASTS, LASTS, "the keyboard's steps");
      window.rest(height);
    }
  }

  private static void besideAnAnimation(Step step) {
    Window window = new Window(step);
    window.animate(true);
    window.refreshes(5);
    window.move(TALL, LASTS);
    window.takes(60, 60, "an animation beside the keyboard");
    window.animate(false);
    window.rest(TALL);
  }

  // a finger that drags the keyboard and stops leaves the window with no step to wait for
  private static void heldStill() {
    Window window = new Window(Step.AS_INPUT);
    window.animate(true);
    window.move(TALL, LASTS);
    window.refreshes(10);
    window.still = true;
    window.ahead = true;
    window.takes(20, 20, "an animation beside a keyboard held still");
    window.ahead = false;
    window.animate(false);
    window.refreshes(2);
    window.takes(20, 0, "a keyboard held still");
    window.still = false;
    window.rest(TALL);
  }

  // a frame wanted later, as for a caret that blinks, comes when it is due
  private static void besideALaterFrame() {
    Window window = new Window(Step.AS_INPUT);
    window.move(TALL, LASTS);
    window.refreshes(10);
    window.still = true;
    window.blink(5 * REFRESH);
    window.takes(50, 10, "a caret beside a keyboard held still");
    window.blink(0);
    window.still = false;
    window.rest(TALL);
    window.blink(5 * REFRESH);
    window.refreshes(3);
    window.move(0, LASTS);
    window.start = null;
    window.takes(2, 1, "a caret as a movement is prepared that never starts");
    window.blink(0);
    window.rest(TALL);
  }

  // the app's first frame comes amid the layout, while the display's waits for a step
  private static void attachedMeanwhile() {
    Window window = new Window(Step.AS_INPUT);
    window.animate(true);
    window.move(TALL, LASTS);
    window.refreshes(1);
    window.still = true;
    window.attaches = true;
    window.takes(1, 1, "an app that attaches to its window as a finger holds the keyboard");
    window.still = false;
    window.animate(false);
    window.rest(TALL);
  }

  private static void turnedAround(Step step) {
    Window window = new Window(step);
    window.move(TALL, LASTS);
    window.refreshes(10);
    window.animate(true);
    window.move(0, LASTS);
    window.ahead = true;
    window.refreshes(1);
    window.ahead = false;
    window.animate(false);
    window.takes(LASTS, LASTS, "a keyboard turned around");
    window.rest(0);
  }

  // as the finger goes, the keyboard goes the rest of its way by itself
  private static void letGo(Step step) {
    Window window = new Window(Step.AS_INPUT);
    window.move(TALL, LASTS);
    window.refreshes(10);
    window.still = true;
    window.refreshes(10);
    window.still = false;
    window.loop.startSteps();
    window.order = step;
    window.takes(10, 10, "a keyboard let go");
    window.rest(TALL);
  }

  // with the phone's animations off a movement starts and ends amid one draw
  private static void atOnce(Step step) {
    Window window = new Window(step);
    for (int height : new int[] {TALL, 0}) {
      window.show(height);
      window.rest(height);
      window.move(TALL - height, 0);
      window.rest(TALL - height);
      window.move(height, 0);
      window.rest(height);
    }
  }

  private static void anyOrder(Step step, long seed) {
    Random random = new Random(seed);
    Window window = new Window(step);
    int height = 0;
    for (int turn = 0; turn < 200; turn++) {
      if (random.nextInt(10) == 0) window.animate(!window.animating);
      if (step == Step.AS_INPUT && random.nextInt(12) == 0) window.still = !window.still;
      if (random.nextInt(40) == 0) window.see(!window.seen);
      if (random.nextInt(30) == 0) window.hold(!window.held);
      if (random.nextInt(4) == 0) window.loop.schedule(0);
      if (random.nextInt(4) == 0) window.tell(random.nextBoolean());
      if (random.nextInt(25) == 0 && window.start == null)
        window.move(height = random.nextInt(TALL), random.nextInt(6) == 0 ? 0 : LASTS);
      window.inputs = 1 + random.nextInt(3);
      window.refreshes(1);
    }
    window.still = false;
    window.see(true);
    window.hold(false);
    window.animate(false);
    window.rest(height);
  }

  /** The window's refreshes: input, the display's callbacks and the keyboard's step, the draw, then what was posted. */
  private static final class Window {
    private static final int VIEW = 3;
    private final List<Integer> sent = new ArrayList<>(), heard = new ArrayList<>();
    private final Handler main = new Handler(null);
    final PeachFrameLoop loop = new PeachFrameLoop(View::new, () -> REFRESH, (vsync, refresh, shown) -> frame(vsync), null);
    private final PeachReports reports = new PeachReports(() -> true, main::post, () -> loop.schedule(0));
    private WindowInsetsAnimationCompat movement;
    private int from, to, taken;
    private int shows, hears, follower, frames;
    private double last;
    private boolean drawing, over, moved, framing;
    private double blinks;
    Step order;
    Runnable start;
    int inputs = 1;
    boolean animating, still, held, attaches, ahead, seen = true;

    Window(Step order) {
      this.order = order;
      Handler.reset();
      new PeachKeyboard(new View(), reports, loop, (phase, height, progress, duration, target, inFrame) -> {
        hear(phase, inFrame);
        if (phase != 0) hears = Math.round(height);
      }, () -> {});
      loop.setVisible(true);
    }

    private void frame(double vsync) {
      if (!seen || held) throw new AssertionError("a frame begins while none may");
      if (drawing) throw new AssertionError("a frame begins amid the draw");
      if (ahead && over) throw new AssertionError("a frame begins once its refresh is over");
      if (vsync < last) throw new AssertionError("a frame goes back in time");
      last = vsync;
      frames++;
      framing = true;
      if (moved) reports.deliver(true);
      framing = moved = false;
      follower = hears;
      loop.schedule(animating ? 0 : blinks > 0 ? blinks : Double.NaN);
    }

    void animate(boolean next) {
      animating = next;
      if (next) loop.schedule(0);
    }

    void blink(double every) {
      blinks = every;
      loop.schedule(every > 0 ? every : Double.NaN);
    }

    void see(boolean next) { loop.setVisible(seen = next); }

    void hold(boolean next) {
      held = next;
      if (next) loop.hold();
      else loop.release();
    }

    // a native view's own report, in line with the keyboard's. one that moves asks the frame to tell the page of it
    void tell(boolean moves) {
      sent.add(VIEW);
      reports.add(inFrame -> hear(VIEW, inFrame));
      if (!moves) return;
      moved = true;
      loop.schedule(0);
    }

    private void hear(int report, boolean inFrame) {
      if (inFrame != framing) throw new AssertionError("a report takes a turn of the runtime's inside a frame, or none outside");
      heard.add(report);
    }

    // one that turns the keyboard around is prepared before the one before it ends
    void move(int height, int lasts) {
      WindowInsetsAnimationCompat before = movement, next = new WindowInsetsAnimationCompat(lasts * REFRESH);
      movement = null;
      ViewCompat.animation.onPrepare(next);
      if (before != null) ViewCompat.animation.onEnd(before);
      ViewCompat.insets.onApplyWindowInsets(null, new WindowInsetsCompat(height));
      start = () -> {
        sent.addAll(lasts == 0 ? List.of(0, 1, 2) : List.of(0, 1));
        ViewCompat.animation.onStart(next, new WindowInsetsAnimationCompat.BoundsCompat());
        from = shows;
        to = height;
        taken = 0;
        if (lasts == 0) shows = height;
        ViewCompat.animation.onProgress(new WindowInsetsCompat(shows), List.of(next));
        if (lasts == 0) ViewCompat.animation.onEnd(next);
        else movement = next;
      };
    }

    void show(int height) {
      if (shows != height) sent.addAll(List.of(0, 1, 2));
      shows = height;
      ViewCompat.insets.onApplyWindowInsets(null, new WindowInsetsCompat(height));
    }

    private boolean step() {
      if (movement == null || still) return false;
      taken++;
      sent.addAll(taken < LASTS ? List.of(1) : List.of(1, 2));
      shows = from + (to - from) * taken / LASTS;
      ViewCompat.animation.onProgress(new WindowInsetsCompat(shows), List.of(movement));
      if (taken < LASTS) return true;
      WindowInsetsAnimationCompat over = movement;
      movement = null;
      ViewCompat.animation.onEnd(over);
      return true;
    }

    private void refresh() {
      AnimationUtils.now += REFRESH;
      int before = frames;
      boolean stepped = false;
      if (order == Step.AS_INPUT) for (int at = 0; at < inputs; at++) stepped |= step();
      PeachDisplayLink display = PeachDisplayLink.display;
      boolean due = display.due();
      if (order == Step.AMONG_THE_CALLBACKS) stepped = step();
      if (due) display.vsync(AnimationUtils.now);
      if (order == Step.AFTER_THE_CALLBACKS) stepped = step();
      if (stepped && seen && !held && follower != shows)
        throw new AssertionError("a picture shows the keyboard at " + shows + " and what follows it at " + follower);
      if (attaches) loop.runNow((AnimationUtils.now + 1) * 1_000_000L);
      attaches = false;
      drawing = true;
      if (start != null) start.run();
      start = null;
      drawing = false;
      over = true;
      Handler.runMessages();
      over = false;
      if (frames > before + 1) throw new AssertionError("a refresh has " + (frames - before) + " frames");
    }

    void refreshes(int count) {
      for (int at = 0; at < count; at++) refresh();
    }

    void takes(int refreshes, int expected, String what) {
      int before = frames;
      refreshes(refreshes);
      if (frames != before + expected) throw new AssertionError(what + ": " + (frames - before) + " frames in " + refreshes + " refreshes, not " + expected);
    }

    void rest(int height) {
      inputs = 1;
      refreshes(LASTS + 6);
      if (shows != height || follower != height)
        throw new AssertionError("the keyboard rests at " + shows + " of " + height + ", what follows it at " + follower);
      if (!heard.equals(sent)) throw new AssertionError("the page hears " + heard + " of " + sent);
      if (PeachDisplayLink.display.asked() || !Handler.idle()) throw new AssertionError("frames go on once the keyboard rests");
    }
  }
}
