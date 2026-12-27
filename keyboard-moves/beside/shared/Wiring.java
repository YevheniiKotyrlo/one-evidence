package dev.peach.core;

import android.view.View;

abstract class Wiring {
  interface Page {
    void keyboard(int phase, float height);
    void event(int number);
    void frame(double vsync);
  }

  final Page page;
  final PeachFrameLoop loop;

  Wiring(Page page, double refresh) {
    this.page = page;
    loop = new PeachFrameLoop(View::new, () -> refresh, (vsync, interval, shown) -> page.frame(vsync), null);
  }

  abstract void event(int number);

  /** The finger that dragged the keyboard is gone. */
  abstract void settles();

  abstract void deliverInFrame();
}
