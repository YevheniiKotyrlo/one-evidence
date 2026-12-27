package android.util;

import java.util.LinkedHashMap;

public class LruCache<K, V> {
  private final LinkedHashMap<K, V> entries = new LinkedHashMap<>(16, .75f, true);
  private final int most;
  private int size;

  public LruCache(int most) { this.most = most; }

  public final int maxSize() { return most; }
  protected int sizeOf(K key, V value) { return 1; }
  protected void entryRemoved(boolean evicted, K key, V before, V after) {}

  public final synchronized V get(K key) { return entries.get(key); }

  public final synchronized V put(K key, V value) {
    V before = entries.put(key, value);
    size += sizeOf(key, value);
    if (before != null) {
      size -= sizeOf(key, before);
      entryRemoved(false, key, before, value);
    }
    trim(most);
    return before;
  }

  public final synchronized void evictAll() { trim(-1); }

  private void trim(int most) {
    while (size > most && !entries.isEmpty()) {
      K oldest = entries.keySet().iterator().next();
      V gone = entries.remove(oldest);
      size -= sizeOf(oldest, gone);
      entryRemoved(true, oldest, gone, null);
    }
  }
}
