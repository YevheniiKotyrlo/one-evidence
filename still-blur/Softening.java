package dev.onejs.onenative;

import android.graphics.RenderEffect;
import android.graphics.Shader;

// the blur of a box for a version that draws what is behind it at a share of the box's size. it leaves the picture 2 to 26 px
// soft here, so some of the boxes get a layer and others none
public class Softening extends OneNativeBackdropEffect {
  private final float radius;

  public Softening(float radius) {
    super(radius * 3 - 1);
    this.radius = radius;
  }

  @Override public RenderEffect at(float share) {
    return RenderEffect.createBlurEffect(radius * share, radius * share, Shader.TileMode.CLAMP);
  }

  @Override public boolean equals(Object other) { return other instanceof Softening same && same.radius == radius; }

  @Override public int hashCode() { return Float.hashCode(radius); }
}
