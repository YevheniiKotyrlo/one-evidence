package android.view;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Rect;
import android.graphics.RenderEffect;
import android.graphics.RenderNode;
import android.graphics.drawable.Drawable;
import java.util.ArrayList;

// android's view as far as a blur reads it: its own node, its list drawn anew only once it was invalidated, its moves and
// fades set on the node alone, and each change told to every parent
public class View implements Drawable.Callback {
  public static final int VISIBLE = 0, INVISIBLE = 4, GONE = 8, LAYER_TYPE_NONE = 0, LAYER_TYPE_SOFTWARE = 1;
  public interface OnAttachStateChangeListener { void onViewAttachedToWindow(View view); void onViewDetachedFromWindow(View view); }
  final RenderNode node = new RenderNode("view");
  final ArrayList<OnAttachStateChangeListener> attached = new ArrayList<>();
  ViewGroup parent;
  ViewTreeObserver window;
  // drawn anew in the next frame, or a view in it is, which android tells by one answer
  boolean dirty = true, dirtyInside;
  private int left, top, width = 100, height = 100, scrollX, scrollY, visibility, layerType;
  private float alpha = 1, z;
  private Matrix matrix = new Matrix(), animationMatrix;
  private boolean clipToOutline, outside;
  private Drawable background;
  private String look = "";

  public View(Context context) { place(); }

  public ViewGroup getParent() { return parent; }
  public ViewTreeObserver getViewTreeObserver() { return window == null ? new ViewTreeObserver() : window; }
  public boolean isAttachedToWindow() { return window != null; }
  public boolean isHardwareAccelerated() { return window != null; }
  public void addOnAttachStateChangeListener(OnAttachStateChangeListener listener) { attached.add(listener); }
  public void removeOnAttachStateChangeListener(OnAttachStateChangeListener listener) { attached.remove(listener); }
  public Context.Resources getResources() { return new Context.Resources(); }
  public long getDrawingTime() { return 0; }
  public void setWillNotDraw(boolean not) {}
  public boolean getGlobalVisibleRect(Rect out) { return !outside && width > 0 && height > 0; }
  public boolean isShown() {
    for (View at = this; at != null; at = at.parent) if (at.visibility != VISIBLE) return false;
    return window != null;
  }

  public int getLeft() { return left; }
  public int getTop() { return top; }
  public int getRight() { return left + width; }
  public int getBottom() { return top + height; }
  public int getWidth() { return width; }
  public int getHeight() { return height; }
  public int getScrollX() { return scrollX; }
  public int getScrollY() { return scrollY; }
  public int getPaddingLeft() { return 0; }
  public int getPaddingTop() { return 0; }
  public int getPaddingRight() { return 0; }
  public int getPaddingBottom() { return 0; }
  public Matrix getMatrix() { return matrix; }
  public Matrix getAnimationMatrix() { return animationMatrix; }
  public float getAlpha() { return alpha; }
  public float getZ() { return z; }
  public int getVisibility() { return visibility; }
  public int getLayerType() { return layerType; }
  public boolean getClipToOutline() { return clipToOutline; }
  public Drawable getBackground() { return background; }

  private void place() {
    node.setPosition(left, top, left + width, top + height);
    node.setProperties(matrix + " " + animationMatrix + " " + alpha + " " + clipToOutline);
  }
  private void placed() {
    place();
    if (parent != null) parent.onDescendantInvalidated(this, this);
  }
  public void layout(int nextLeft, int nextTop, int nextWidth, int nextHeight) {
    left = nextLeft; top = nextTop; width = nextWidth; height = nextHeight;
    placed();
    redraw();
  }
  public void setMatrix(Matrix next) { matrix = next; placed(); }
  // moved past the window's edge or back by its node alone
  public void setOutside(boolean next) { outside = next; placed(); }
  // what the page shows of this view: the list it last drew
  public RenderNode drawn() { return node; }
  public void setAnimationMatrix(Matrix next) { animationMatrix = next; placed(); }
  public void setAlpha(float next) { alpha = next; placed(); }
  public void setClipToOutline(boolean next) { clipToOutline = next; placed(); }
  public void setZ(float next) { z = next; placed(); if (parent != null) parent.redraw(); }
  public void setVisibility(int next) { visibility = next; if (parent != null) parent.redraw(); redraw(); }
  public void setLayerType(int next, Object paint) { layerType = next; if (parent != null) parent.redraw(); redraw(); }
  public void scrollTo(int x, int y) { scrollX = x; scrollY = y; redraw(); }
  public void setLook(String next) { look = next; invalidate(); }
  public void setBackground(Drawable next) {
    if (background != null) background.setCallback(null);
    background = next;
    if (next != null) next.setCallback(this);
    redraw();
  }

  public boolean isDirty() { return dirty || dirtyInside; }
  public void invalidate() { redraw(); }
  protected boolean verifyDrawable(Drawable drawable) { return drawable == background; }
  @Override public void invalidateDrawable(Drawable drawable) { if (verifyDrawable(drawable)) redraw(); }

  // what android does behind invalidate(), which its own calls reach without that method
  void redraw() {
    dirty = true;
    if (parent != null) parent.onDescendantInvalidated(this, this);
  }

  public void draw(Canvas canvas) {
    if (background != null) {
      background.setBounds(0, 0, width, height);
      background.draw(canvas);
    }
    onDraw(canvas);
    dispatchDraw(canvas);
  }
  protected void onDraw(Canvas canvas) { canvas.word("look " + look); }
  protected void dispatchDraw(Canvas canvas) {}

  RenderNode updated() {
    dirtyInside = false;
    if (!dirty && node.hasDisplayList()) return node;
    dirty = false;
    Canvas canvas = node.beginRecording();
    Canvas canvasOfLayer = layerType == LAYER_TYPE_SOFTWARE ? Canvas.bitmap(width, height) : canvas;
    canvasOfLayer.translate(-scrollX, -scrollY);
    draw(canvasOfLayer);
    if (canvasOfLayer != canvas) canvas.word("bitmap " + canvasOfLayer);
    node.endRecording();
    return node;
  }

  void attach(ViewTreeObserver next) {
    window = next;
    for (OnAttachStateChangeListener listener : new ArrayList<>(attached)) listener.onViewAttachedToWindow(this);
  }
  void detach() {
    for (OnAttachStateChangeListener listener : new ArrayList<>(attached)) listener.onViewDetachedFromWindow(this);
    window = null;
    node.discardDisplayList();
    dirty = true;
  }
}
