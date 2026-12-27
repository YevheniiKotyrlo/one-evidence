package dev.peach.core;

import android.os.SystemClock;

/** What the frame loop asks of the display: its callback at the first refresh past a delay. */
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

  /** Whether a refresh has the callback among its own, which comes then whether it is cancelled meanwhile or not. */
  boolean due() {
    boolean due = at <= SystemClock.uptimeMillis();
    if (due) at = Double.NaN;
    return due;
  }

  void vsync(double time) { frame.render(time, Double.NaN, Double.NaN); }
}
