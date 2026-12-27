package android.view;

import android.content.res.Resources;

public class View {
  public static AttachedSurfaceControl surface;

  public View findFocus() { return null; }

  public Resources getResources() { return new Resources(); }

  public AttachedSurfaceControl getRootSurfaceControl() { return surface; }

  public ViewTreeObserver getViewTreeObserver() { return new ViewTreeObserver(); }
}
