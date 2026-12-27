package android.view;

import java.util.concurrent.Executor;

public final class SurfaceControl {
  public interface TransactionCommittedListener { void onTransactionCommitted(); }

  public static final class Transaction {
    public TransactionCommittedListener committed;

    public Transaction addTransactionCommittedListener(Executor executor, TransactionCommittedListener listener) {
      committed = listener;
      return this;
    }
  }
}
