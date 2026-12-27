package dev.peach.core;

import android.os.Handler;
import android.view.View;

/** How PeachActivity of One 3.26.3 joins the keyboard, the native views and the frame loop. */
final class Side extends Wiring {
  private final Handler main = new Handler(null);
  private final PeachContainerEvents events = new PeachContainerEvents(() -> true, main::post,
      (node, name, payload, inFrame) -> page.event((int) node), () -> loop.schedule(0));

  Side(Page page, double refresh) {
    super(page, refresh);
    new PeachKeyboard(new View(), (phase, height, progress, duration, target) -> {
      main.post(() -> {
        page.keyboard(phase, height);
        loop.schedule(0);
      });
    }, () -> {});
  }

  @Override void event(int number) { events.send(number, "event", "{}"); }

  @Override void settles() {}

  @Override void deliverInFrame() { events.deliver(true); }
}
