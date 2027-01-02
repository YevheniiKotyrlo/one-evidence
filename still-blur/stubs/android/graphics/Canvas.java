package android.graphics;

import java.util.ArrayList;

// holds what is drawn on it: words, which are copied, and nodes, which are drawn as they stand when the list is played
public class Canvas {
  final ArrayList<Object> drawn = new ArrayList<>();

  float scaleX = 1, scaleY = 1, shiftX, shiftY;
  // where the next word is drawn, and the part of the canvas that isn't clipped away: left, top, right, bottom
  private Matrix at = new Matrix();
  private float[] open;
  private final ArrayList<Object[]> saved = new ArrayList<>();

  Canvas(int width, int height) { open = new float[] {0, 0, width, height}; }

  // the bitmap of a view with a software layer, on which everything is drawn at once and nothing by a node
  public static Canvas bitmap(int width, int height) {
    return new Canvas(width, height) {
      @Override public boolean isHardwareAccelerated() { return false; }
    };
  }
  @Override public String toString() { return drawn.toString(); }

  private void moved(Matrix by) { Matrix next = at.copy(); next.preConcat(by); at = next; }
  private float[] laid(float left, float top, float right, float bottom) {
    float[] values = new float[9];
    at.getValues(values);
    return new float[] {values[0] * left + values[2], values[4] * top + values[5], values[0] * right + values[2], values[4] * bottom + values[5]};
  }
  // whether nothing of this box would show
  public boolean quickReject(float left, float top, float right, float bottom) {
    float[] box = laid(left, top, right, bottom);
    return box[0] >= open[2] || box[2] <= open[0] || box[1] >= open[3] || box[3] <= open[1];
  }

  public boolean isHardwareAccelerated() { return true; }
  public void word(String word) { drawn.add(word); }
  public void concat(Matrix matrix) { word("concat " + matrix); moved(matrix); }
  public void scale(float x, float y) { scaleX *= x; scaleY *= y; word("scale " + x + "," + y); moved(Matrix.of(x, 0, 0)); }
  public void translate(float x, float y) { shiftX += x * scaleX; shiftY += y * scaleY; word("translate " + x + "," + y); moved(Matrix.of(1, x, y)); }
  public boolean clipRect(int left, int top, int right, int bottom) {
    word("clip " + left + "," + top + "," + right + "," + bottom);
    float[] box = laid(left, top, right, bottom);
    open = new float[] {Math.max(open[0], box[0]), Math.max(open[1], box[1]), Math.min(open[2], box[2]), Math.min(open[3], box[3])};
    return true;
  }
  public int save() { word("save"); saved.add(new Object[] {at, open}); return saved.size() - 1; }
  public int saveLayerAlpha(float left, float top, float right, float bottom, int alpha) { word("alpha " + alpha); return 0; }
  public void restoreToCount(int count) {
    word("restore");
    at = (Matrix) saved.get(count)[0];
    open = (float[]) saved.get(count)[1];
    while (saved.size() > count) saved.remove(saved.size() - 1);
  }
  public void drawColor(int color) { word("color " + color); }
  public void drawRenderNode(RenderNode node) { drawn.add(node); }
}
