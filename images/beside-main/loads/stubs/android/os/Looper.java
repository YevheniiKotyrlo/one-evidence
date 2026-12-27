package android.os;

/** The play runs the threads' work itself. */
public final class Looper {
  private Looper() {}

  public static Looper getMainLooper() { return null; }
  public static boolean isMain() { return false; }
}
