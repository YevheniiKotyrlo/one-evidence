package android.graphics.drawable;

public abstract class Drawable {
  public abstract static class ConstantState {
    public abstract Drawable newDrawable();
  }

  public abstract int getIntrinsicWidth();
  public abstract int getIntrinsicHeight();
  public abstract ConstantState getConstantState();
  public Drawable mutate() { return this; }
}
