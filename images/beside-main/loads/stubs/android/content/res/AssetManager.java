package android.content.res;

import java.io.IOException;
import java.io.InputStream;

/** An app's files, of which it has none. */
public final class AssetManager {
  public InputStream open(String path) throws IOException { throw new IOException("no file"); }
}
