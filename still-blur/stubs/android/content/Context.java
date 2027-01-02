package android.content;

public class Context {
  public static class Metrics { public float density = 3; }
  public static class Resources { public Metrics getDisplayMetrics() { return new Metrics(); } }
}
