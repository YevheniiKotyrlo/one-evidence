package android.graphics;

import java.util.ArrayList;

// a node of hwui: a change of it, or of one drawn in it, damages it, and a layer is drawn anew only where it was damaged
public class RenderNode {
  public final String name;
  public int recordings;
  private Canvas recording, list;
  private String place = "", properties = "";
  private RenderEffect effect;
  private boolean layer, damaged;
  private int left, top, width, height;
  private float scaleX = 1, scaleY = 1, pivotX, pivotY;
  private boolean clips = true;

  public RenderNode(String name) { this.name = name; }

  public boolean setPosition(int left, int top, int right, int bottom) {
    String next = left + "," + top + "," + right + "," + bottom;
    boolean moved = !next.equals(place);
    place = next;
    damaged |= moved;
    this.left = left;
    this.top = top;
    width = right - left;
    height = bottom - top;
    return moved;
  }
  public int getWidth() { return width; }
  public int getHeight() { return height; }
  public boolean setPivotX(float next) { damaged |= next != pivotX; pivotX = next; return true; }
  public boolean setPivotY(float next) { damaged |= next != pivotY; pivotY = next; return true; }
  public boolean setClipToBounds(boolean next) { damaged |= next != clips; clips = next; return true; }
  public boolean setScaleX(float next) { damaged |= next != scaleX; scaleX = next; return true; }
  public boolean setScaleY(float next) { damaged |= next != scaleY; scaleY = next; return true; }
  public float getScaleX() { return scaleX; }
  public float getScaleY() { return scaleY; }
  // whether this node lays another over a box of this size, whole and in its place, and clips it alike as a layer and as
  // none, since android 16 blurs a node that isn't clipped otherwise
  public boolean lays(RenderNode other, int across, int down) {
    return list != null && list.drawn.contains(other) && near(other.width * other.scaleX, across) && near(other.height * other.scaleY, down)
        && other.pivotX == 0 && other.pivotY == 0 && near(list.scaleX * scaleX, 1) && near(list.scaleY * scaleY, 1)
        && lies(left, pivotX, scaleX, list.shiftX, width, across) && lies(top, pivotY, scaleY, list.shiftY, height, down)
        && other.clips;
  }
  private boolean lies(int start, float pivot, float scale, float shift, int length, int box) {
    float from = start + pivot - pivot * scale;
    return near(from, 0) && near(from + length * scale, box) && near(from + shift * scale, 0);
  }
  private static boolean near(float one, float next) { return Math.abs(one - next) < 0.001f * Math.max(1, next); }
  public void setProperties(String next) { damaged |= !next.equals(properties); properties = next; }
  public boolean setRenderEffect(RenderEffect next) { damaged |= next != effect; effect = next; return true; }
  public boolean setUseCompositingLayer(boolean next, Object paint) {
    boolean changed = next != layer;
    layer = next;
    damaged |= changed;
    return changed;
  }
  public boolean isLayer() { return layer || effect != null; }
  public RecordingCanvas beginRecording() { RecordingCanvas canvas = new RecordingCanvas(width, height); recording = canvas; return canvas; }
  public void endRecording() { list = recording; recordings++; damaged = true; }
  public boolean hasDisplayList() { return list != null; }
  public void discardDisplayList() { list = null; damaged = true; }

  public boolean isDamaged() {
    if (damaged) return true;
    if (list != null) for (Object each : list.drawn) if (each instanceof RenderNode node && node.isDamaged()) return true;
    return false;
  }
  public void settle() {
    damaged = false;
    if (list != null) for (Object each : list.drawn) if (each instanceof RenderNode node) node.settle();
  }

  public boolean draws(RenderNode other) {
    if (list != null) for (Object each : list.drawn) if (each == other || each instanceof RenderNode node && node.draws(other)) return true;
    return false;
  }

  // everything a person would see of this node now. a picture shows the backdrop it lays, whatever size it draws it at, a
  // source what it holds, and a backdrop drawn smaller shows what one of the whole size does, with a blur as much smaller
  public void show(StringBuilder out) {
    if (name.equals("OneNativeBlurPicture")) {
      if (list != null) for (Object each : list.drawn) if (each instanceof RenderNode node) node.show(out);
      return;
    }
    if (name.equals("OneNativeBlurSource")) {
      if (list != null) for (Object each : list.drawn) if (each instanceof RenderNode node) node.show(out); else out.append(each).append("; ");
      return;
    }
    String whole = left + "," + top + "," + (left + Math.round(width * scaleX)) + "," + (top + Math.round(height * scaleY));
    out.append('[').append(whole).append(' ').append(properties).append(effect == null ? "" : " blur " + Math.round(effect.radius * scaleX)).append(": ");
    String smaller = "scale " + 1 / scaleX + "," + 1 / scaleY;
    if (list != null) for (Object each : list.drawn) if (each instanceof RenderNode node) node.show(out); else if (!each.equals(smaller)) out.append(each).append("; ");
    out.append(']');
  }
}
