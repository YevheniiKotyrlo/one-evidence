package android.view;

import android.content.Context;
import android.graphics.Canvas;
import java.util.ArrayList;

public class ViewGroup extends View {
  final ArrayList<View> children = new ArrayList<>();
  private boolean clipChildren = true, clipToPadding;

  public ViewGroup(Context context) { super(context); }

  public int getChildCount() { return children.size(); }
  public View getChildAt(int index) { return children.get(index); }
  public int getChildDrawingOrder(int position) { return position; }
  public boolean getClipChildren() { return clipChildren; }
  public boolean getClipToPadding() { return clipToPadding; }
  public void setClipChildren(boolean next) { clipChildren = next; redraw(); }

  public void addView(View child, int index) {
    children.add(index, child);
    child.parent = this;
    if (window != null) child.attach(window);
    redraw();
  }
  public void addView(View child) { addView(child, children.size()); }
  public void removeView(View child) {
    if (window != null) child.detach();
    children.remove(child);
    child.parent = null;
    redraw();
  }

  public void onDescendantInvalidated(View child, View target) {
    dirtyInside = true;
    // its bitmap holds the child
    if (getLayerType() == LAYER_TYPE_SOFTWARE) dirty = true;
    if (parent != null) parent.onDescendantInvalidated(this, target);
  }

  protected boolean drawChild(Canvas canvas, View child, long time) {
    // as View.draw does, which leaves a child with a transform to its node
    if (clipChildren && child.getMatrix().isIdentity() && canvas.quickReject(child.getLeft(), child.getTop(), child.getRight(), child.getBottom())) return false;
    if (canvas.isHardwareAccelerated()) {
      canvas.drawRenderNode(child.updated());
      return false;
    }
    int saved = canvas.save();
    canvas.translate(child.getLeft(), child.getTop());
    canvas.concat(child.getMatrix());
    canvas.word("alpha " + child.getAlpha());
    child.draw(canvas);
    canvas.restoreToCount(saved);
    return false;
  }

  @Override protected void dispatchDraw(Canvas canvas) {
    ArrayList<View> ordered = new ArrayList<>(children);
    ordered.sort((one, other) -> Float.compare(one.getZ(), other.getZ()));
    for (View child : ordered) if (child.getVisibility() == VISIBLE) drawChild(canvas, child, 0);
  }

  @Override android.graphics.RenderNode updated() {
    android.graphics.RenderNode node = super.updated();
    // the children of a list that stands are brought up to date by themselves
    // and those of a software layer are drawn on its bitmap, which leaves their nodes as they were
    if (getLayerType() == LAYER_TYPE_NONE) for (View child : children) if (child.getVisibility() == VISIBLE) child.updated();
    return node;
  }

  @Override void attach(ViewTreeObserver next) {
    super.attach(next);
    for (View child : new ArrayList<>(children)) child.attach(next);
  }
  @Override void detach() {
    for (View child : new ArrayList<>(children)) child.detach();
    super.detach();
  }
}
