package android.view;

import java.util.ArrayList;

public class ViewTreeObserver {
  public interface OnPreDrawListener { boolean onPreDraw(); }
  final ArrayList<OnPreDrawListener> listeners = new ArrayList<>();

  public boolean isAlive() { return true; }
  public void addOnPreDrawListener(OnPreDrawListener listener) { listeners.add(listener); }
  public void removeOnPreDrawListener(OnPreDrawListener listener) { listeners.remove(listener); }
}
