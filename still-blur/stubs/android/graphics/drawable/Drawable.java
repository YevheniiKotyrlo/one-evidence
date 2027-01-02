package android.graphics.drawable;

import android.graphics.Canvas;

public class Drawable {
  public interface Callback { void invalidateDrawable(Drawable drawable); }
  private Callback callback;
  private String bounds = "";
  private String look = "a";

  public void setCallback(Callback next) { callback = next; }
  public void setBounds(int left, int top, int right, int bottom) { bounds = left + "," + top + "," + right + "," + bottom; }
  public void invalidateSelf() { if (callback != null) callback.invalidateDrawable(this); }
  public void setLook(String next) { look = next; invalidateSelf(); }
  public int getAlpha() { return 255; }
  public void draw(Canvas canvas) { canvas.word(getClass().getSimpleName() + " " + bounds + " " + look); }
}
