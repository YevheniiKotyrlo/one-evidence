package android.graphics;

import java.util.Arrays;

public class Matrix {
  private float[] values = {1, 0, 0, 0, 1, 0, 0, 0, 1};

  Matrix copy() { Matrix next = new Matrix(); next.values = values.clone(); return next; }
  public void reset() { values = new float[] {1, 0, 0, 0, 1, 0, 0, 0, 1}; }
  public boolean isIdentity() { return Arrays.equals(values, new float[] {1, 0, 0, 0, 1, 0, 0, 0, 1}); }
  public void getValues(float[] out) { System.arraycopy(values, 0, out, 0, 9); }

  public static Matrix of(float scale, float x, float y) {
    Matrix matrix = new Matrix();
    matrix.values = new float[] {scale, 0, x, 0, scale, y, 0, 0, 1};
    return matrix;
  }

  public boolean preTranslate(float x, float y) { return preConcat(of(1, x, y)); }

  public boolean preConcat(Matrix other) {
    float[] next = new float[9];
    for (int row = 0; row < 3; row++)
      for (int column = 0; column < 3; column++)
        for (int at = 0; at < 3; at++) next[row * 3 + column] += values[row * 3 + at] * other.values[at * 3 + column];
    values = next;
    return true;
  }

  public boolean invert(Matrix inverse) {
    if (values[0] == 0) return false;
    inverse.values = of(1 / values[0], -values[2] / values[0], -values[5] / values[0]).values;
    return true;
  }

  @Override public String toString() { return values[0] + "," + values[2] + "," + values[5]; }
}
