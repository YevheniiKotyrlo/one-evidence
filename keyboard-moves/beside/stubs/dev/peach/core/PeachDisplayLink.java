package dev.peach.core;

import android.os.SystemClock;

/** The display's callback at the first refresh past the delay it is asked with. */
final class PeachDisplayLink {
  interface Frame { void render(double vsync, double deadline, double shown); }

  static PeachDisplayLink display;

  private final Frame frame;
  private double at = Double.NaN;

  PeachDisplayLink(Frame frame) {
    this.frame = frame;
    display = this;
  }

  void schedule(double delay) { at = SystemClock.uptimeMillis() + delay; }

  void cancel() { at = Double.NaN; }

  boolean asked() { return !Double.isNaN(at); }

  /** One due goes ahead whether it is cancelled meanwhile or not. */
  boolean due() {
    boolean due = at <= SystemClock.uptimeMillis();
    if (due) at = Double.NaN;
    return due;
  }

  void vsync(double time, double refresh) { frame.render(time, time + 2 * refresh, time + 3 * refresh); }
}
