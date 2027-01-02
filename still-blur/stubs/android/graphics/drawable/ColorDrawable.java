package android.graphics.drawable;

import android.graphics.Canvas;

public class ColorDrawable extends Drawable {
  private int color;

  public ColorDrawable(int color) { this.color = color; }
  public int getColor() { return color; }
  public void setColor(int next) { color = next; invalidateSelf(); }
  @Override public void draw(Canvas canvas) { super.draw(canvas); canvas.word("filled " + color); }
}
