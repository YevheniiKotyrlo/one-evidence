package dev.peach.core;

import android.os.Handler;
import android.view.View;

/** How PeachActivity of the change joins the keyboard, the native views and the frame loop. */
final class Side extends Wiring {
  private final Handler main = new Handler(null);
  private final PeachReports reports = new PeachReports(() -> true, main::post, () -> loop.schedule(0));
  private final PeachEditText.EventListener events = (node, name, payload) -> reports.add(
      inFrame -> deliver(node, name, payload, inFrame));

  Side(Page page, double refresh) {
    super(page, refresh);
    new PeachKeyboard(new View(), reports, loop,
        (phase, height, progress, duration, target, inFrame) -> page.keyboard(phase, height), () -> {});
  }

  private void deliver(long node, String name, String payload, boolean inFrame) { page.event((int) node); }

  @Override void event(int number) { events.send(number, "event", "{}"); }

  @Override void settles() { loop.startSteps(); }

  @Override void deliverInFrame() { reports.deliver(true); }
}
