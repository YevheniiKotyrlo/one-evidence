package android.view;

public final class ViewTreeObserver {
  /** Whether the frame drew, so that its callback is gone by the time somebody takes it back. */
  public static boolean drew;

  public boolean isAlive() { return true; }

  public void registerFrameCommitCallback(Runnable callback) {}

  public boolean unregisterFrameCommitCallback(Runnable callback) { return !drew; }
}
