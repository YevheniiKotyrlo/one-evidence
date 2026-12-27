package android.os;

public final class CancellationSignal {
  public interface OnCancelListener { void onCancel(); }

  private boolean cancelled;
  private OnCancelListener listener;

  public boolean isCanceled() { return cancelled; }

  public void cancel() {
    if (cancelled) return;
    cancelled = true;
    if (listener != null) listener.onCancel();
  }

  public void setOnCancelListener(OnCancelListener listener) {
    this.listener = listener;
    if (cancelled && listener != null) listener.onCancel();
  }
}
