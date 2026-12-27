package dev.peach.core;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.concurrent.AbstractExecutorService;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.TimeUnit;

/** Two threads whose work ends when the play says, one of the two oldest first. */
final class Executors {
  private static List<Runnable> waiting = new ArrayList<>();

  private Executors() {}

  static ExecutorService newFixedThreadPool(int threads) {
    List<Runnable> work = new ArrayList<>();
    waiting = work;
    return new AbstractExecutorService() {
      private boolean closed;
      @Override public void execute(Runnable command) {
        if (closed) throw new RejectedExecutionException();
        work.add(command);
      }
      @Override public void shutdown() { closed = true; }
      @Override public List<Runnable> shutdownNow() { closed = true; List<Runnable> left = new ArrayList<>(work); work.clear(); return left; }
      @Override public boolean isShutdown() { return closed; }
      @Override public boolean isTerminated() { return closed && work.isEmpty(); }
      @Override public boolean awaitTermination(long timeout, TimeUnit unit) { return true; }
    };
  }

  static boolean runOne(Random random) {
    if (waiting.isEmpty()) return false;
    waiting.remove(random.nextInt(Math.min(2, waiting.size()))).run();
    return true;
  }
}
