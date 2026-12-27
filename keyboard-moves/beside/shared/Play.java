package dev.peach.core;

import android.os.Handler;
import android.os.SystemClock;
import android.view.SurfaceControl;
import android.view.View;
import android.view.ViewTreeObserver;
import android.view.animation.AnimationUtils;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsAnimationCompat;
import androidx.core.view.WindowInsetsCompat;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

/**
 * One random run of an app's window over one side's loop. What happens is drawn from the seed alone, never from what the
 * side does, so both sides are given the same run. A refresh is input, the display's callbacks, the keyboard's step, the
 * draw, then the messages.
 */
public final class Play implements Wiring.Page {
  // the number of a page's answer to an event
  private static final int ANSWERS = 1_000_000;
  private static final int REFRESH = 8, REFRESHES = Integer.getInteger("refreshes", 240), REST = 80, LASTS = 35;

  private final Random random;
  private final boolean keyboards, busy;
  private final Side side;
  private final List<Integer> frames = new ArrayList<>(), heard = new ArrayList<>(), events = new ArrayList<>();
  private final List<Integer> trace = new ArrayList<>(), served = new ArrayList<>(), pending = new ArrayList<>();
  // the keyboard's phases and the native views' events, in one line
  private final List<Integer> happened = new ArrayList<>(), told = new ArrayList<>(), answers = new ArrayList<>();
  private final List<Integer> offs = new ArrayList<>(), pagerOffs = new ArrayList<>();
  private final List<Runnable> commits = new ArrayList<>();
  private final List<Integer> commitsAt = new ArrayList<>();
  private int refresh, inRefresh, most, off, steps, movements, sentReports, sentEvents, sentAnswers, asks, backwards, forbidden;
  private int shows, hears, follower, from, to, taken, pager, pagerHeard, pagerFollower, pagerOff, pagerMoves;
  private int order, caret, visible;
  // nothing asks for a frame but the keyboard and the caret
  private final boolean finger, quiet;
  private double last;
  // ms the caret's next frame is due at, NaN while none is, and the refreshes it was missed at
  private double blinks = Double.NaN;
  private int lateCaret;
  private boolean moved, animating, still, held, seen = true, drawing, calling;
  private WindowInsetsAnimationCompat movement;
  private Runnable start;

  private Play(long seed, boolean keyboards, boolean busy) {
    random = new Random(seed);
    this.keyboards = keyboards;
    this.busy = busy;
    Handler.reset();
    AnimationUtils.now = SystemClock.now = 1000;
    View.surface = this::commitLater;
    order = (int) (seed % 3);
    finger = order == 2;
    quiet = seed / 3 % 4 == 0;
    side = new Side(this, REFRESH);
    side.loop.setVisible(true);
  }

  public static Map<String, Object> run(long seed, boolean keyboards, boolean busy) {
    Play play = new Play(seed, keyboards, busy);
    for (int at = 0; at < REFRESHES; at++) play.turn();
    play.rest();
    Map<String, Object> told = new HashMap<>();
    told.put("trace", play.trace);
    told.put("heard", play.heard);
    told.put("events", play.events);
    told.put("served", play.served);
    told.put("in order", play.told.equals(play.happened));
    told.put("answers", play.answers.size() == play.sentAnswers);
    told.put("frames", play.frames.size());
    told.put("most in a refresh", play.most);
    told.put("off", play.off);
    told.put("off at", play.offs);
    told.put("pager off at", play.pagerOffs);
    told.put("steps", play.steps);
    told.put("movements", play.movements);
    told.put("pager off", play.pagerOff);
    told.put("pager moves", play.pagerMoves);
    told.put("backwards", play.backwards);
    told.put("forbidden", play.forbidden);
    told.put("lost", play.pending.size());
    told.put("sent", play.sentReports);
    told.put("late caret", play.lateCaret);
    told.put("sent events", play.sentEvents);
    told.put("rests", play.follower == play.shows && play.pagerFollower == play.pager
        && !PeachDisplayLink.display.asked() && Handler.idle());
    return told;
  }

  @Override public void keyboard(int phase, float height) {
    heard.add(3 * Math.round(height) + phase);
    told.add(phase);
    if (phase != 0) hears = Math.round(height);
  }

  // a page's answer to an event can have a native view tell of another
  @Override public void event(int number) {
    told.add(3 + number);
    trace.add(-2 - number);
    if (number >= ANSWERS) {
      answers.add(number);
      return;
    }
    events.add(number);
    if (number % 11 == 0) {
      sentAnswers++;
      tell(ANSWERS + number);
    }
    if (number == pager) pagerHeard = number;
  }

  private void tell(int number) {
    happened.add(3 + number);
    side.event(number);
  }

  @Override public void frame(double vsync) {
    if (!seen || held) forbidden++;
    if (vsync < last) backwards++;
    last = vsync;
    inRefresh++;
    if (moved) side.deliverInFrame();
    moved = false;
    frames.add(refresh);
    trace.add((int) vsync);
    for (int ask : pending) served.set(ask, visible);
    pending.clear();
    follower = hears;
    pagerFollower = pagerHeard;
    blinks = !animating && caret > 0 ? SystemClock.now + caret : Double.NaN;
    side.loop.schedule(animating ? 0 : caret > 0 ? caret : Double.NaN);
  }

  private boolean commitLater(SurfaceControl.Transaction transaction) {
    commits.add(transaction.committed::onTransactionCommitted);
    commitsAt.add(refresh + 1 + refresh * 7 % 4);
    return true;
  }

  private void ask() {
    pending.add(asks++);
    served.add(-1);
    side.loop.schedule(0);
  }

  private void turn() {
    boolean once = random.nextInt(4) == 0, later = random.nextInt(6) == 0, tells = random.nextInt(5) == 0;
    boolean drags = random.nextInt(3) == 0, attaches = random.nextInt(150) == 0, letsGo = random.nextInt(40) == 0;
    boolean there = seen && !held;
    if (quiet) once = later = tells = drags = false;
    if (random.nextInt(12) == 0) animating = !animating && !quiet;
    if (random.nextInt(20) == 0) caret = caret == 0 ? 40 : 0;
    if (random.nextInt(12) == 0) still = !still;
    if (random.nextInt(40) == 0) side.loop.setVisible(seen = !seen);
    if (random.nextInt(30) == 0) {
      held = !held;
      if (held) side.loop.hold();
      else side.loop.release();
    }
    // a finger that drags the keyboard moves on once the app is there again
    if (!there || !seen || held) still = false;
    // main starts the wait anew as the app is there again
    if (!there && !Double.isNaN(blinks)) blinks = SystemClock.now + caret;
    int late = random.nextInt(9) == 0 ? 1 + random.nextInt(4) : 0;
    if (random.nextInt(25) == 0 && keyboards && start == null) move(random.nextInt(900), random.nextInt(6) == 0 ? 0 : LASTS);
    if (letsGo && order == 2 && movement != null) {
      order = refresh % 2;
      side.settles();
    }
    if (once || animating) ask();
    refresh(busy ? late : 0, 1 + random.nextInt(3), tells, drags, attaches);
    if (later) ask();
  }

  private void refresh(int late, int inputs, boolean tells, boolean drags, boolean attaches) {
    refresh++;
    if (seen && !held) visible++;
    inRefresh = 0;
    AnimationUtils.now += REFRESH;
    SystemClock.now = AnimationUtils.now;
    for (int at = commits.size() - 1; at >= 0; at--) if (commitsAt.get(at) <= refresh) {
      commitsAt.remove(at);
      commits.remove(at).run();
    }
    AnimationUtils.now += late * REFRESH;
    SystemClock.now = AnimationUtils.now + late;
    ViewTreeObserver.drew = refresh % 5 != 0;
    boolean stepped = false;
    if (tells) tell(sentEvents++);
    if (order == 2) for (int at = 0; at < inputs; at++) stepped |= step();
    if (drags) {
      pagerMoves++;
      pager = sentEvents++;
      tell(pager);
      moved = true;
      side.loop.schedule(0);
    }
    PeachDisplayLink display = PeachDisplayLink.display;
    boolean due = display.due();
    if (order == 1) stepped = step();
    if (due) display.vsync(AnimationUtils.now, REFRESH);
    if (order == 0) stepped = step();
    if (seen && !held && stepped) {
      steps++;
      if (follower != shows) {
        off++;
        offs.add(refresh);
      }
    }
    if (seen && !held && drags && pagerFollower < pager) {
      pagerOff++;
      pagerOffs.add(refresh * 100 + order * 10 + (movement == null ? 0 : 1));
    }
    if (attaches && seen && !held) {
      int before = inRefresh;
      side.loop.runNow((AnimationUtils.now + 1) * 1_000_000L);
      inRefresh = before;
    }
    if (seen && !held && inRefresh == 0 && blinks <= AnimationUtils.now) lateCaret++;
    if (start != null) start.run();
    start = null;
    Handler.runMessages();
    most = Math.max(most, inRefresh);
  }

  private void move(int height, int lasts) {
    movements++;
    if (finger) order = 2;
    WindowInsetsAnimationCompat before = movement, next = new WindowInsetsAnimationCompat(lasts * REFRESH);
    movement = null;
    ViewCompat.animation.onPrepare(next);
    if (before != null) ViewCompat.animation.onEnd(before);
    ViewCompat.insets.onApplyWindowInsets(null, new WindowInsetsCompat(height));
    start = () -> {
      sentReports += lasts == 0 ? 3 : 2;
      happened.add(0);
      ViewCompat.animation.onStart(next, new WindowInsetsAnimationCompat.BoundsCompat());
      from = shows;
      to = height;
      taken = 0;
      if (lasts == 0) shows = height;
      happened.add(1);
      ViewCompat.animation.onProgress(new WindowInsetsCompat(shows), List.of(next));
      if (lasts == 0) {
        happened.add(2);
        ViewCompat.animation.onEnd(next);
      } else movement = next;
    };
  }

  private boolean step() {
    if (movement == null || still && order == 2 && taken > 0) return false;
    taken++;
    sentReports += taken < LASTS ? 1 : 2;
    shows = from + (to - from) * taken / LASTS;
    happened.add(1);
    ViewCompat.animation.onProgress(new WindowInsetsCompat(shows), List.of(movement));
    if (taken < LASTS) return true;
    WindowInsetsAnimationCompat over = movement;
    movement = null;
    happened.add(2);
    ViewCompat.animation.onEnd(over);
    return true;
  }

  private void rest() {
    still = animating = held = false;
    caret = 0;
    side.loop.release();
    side.loop.setVisible(seen = true);
    ask();
    for (int at = 0; at < REST; at++) refresh(0, 1, false, false, false);
  }
}
