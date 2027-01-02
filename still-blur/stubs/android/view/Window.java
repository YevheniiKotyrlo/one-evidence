package android.view;

import android.graphics.RenderNode;
import java.util.ArrayList;

// a frame of the window: what listens is asked first, then each changed view is drawn anew, but for a window that is hidden
public class Window {
  private final ViewTreeObserver observer = new ViewTreeObserver();
  public final ViewGroup decor;

  public Window(ViewGroup decor) {
    this.decor = decor;
    decor.attach(observer);
  }

  public RenderNode frame() {
    for (ViewTreeObserver.OnPreDrawListener listener : new ArrayList<>(observer.listeners)) listener.onPreDraw();
    return decor.getVisibility() == View.VISIBLE ? decor.updated() : decor.drawn();
  }
}
