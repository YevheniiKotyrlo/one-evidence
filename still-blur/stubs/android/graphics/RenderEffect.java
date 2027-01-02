package android.graphics;

public class RenderEffect {
  final float radius;

  private RenderEffect(float radius) { this.radius = radius; }

  public static RenderEffect createBlurEffect(float x, float y, Shader.TileMode mode) { return new RenderEffect(x); }

  public static RenderEffect createOffsetEffect(float x, float y) { return new RenderEffect(0); }
}
