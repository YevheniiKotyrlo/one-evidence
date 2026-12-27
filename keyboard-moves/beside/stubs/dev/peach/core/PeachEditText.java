package dev.peach.core;

import android.view.View;

final class PeachEditText extends View {
  interface EventListener { void send(long node, String name, String payload); }

  int nativeTag() { return 1; }
}
