package android.content;

import android.content.res.AssetManager;
import android.content.res.Resources;
import android.net.Uri;
import java.io.IOException;
import java.io.InputStream;

/** A phone with a screen and no files. */
public class Context {
  public static final class ContentResolver {
    public InputStream openInputStream(Uri uri) throws IOException { throw new IOException("no file"); }
  }

  private final Resources resources = new Resources();

  public Context getApplicationContext() { return this; }
  public Resources getResources() { return resources; }
  public String getPackageName() { return "app"; }
  public AssetManager getAssets() { return new AssetManager(); }
  public ContentResolver getContentResolver() { return new ContentResolver(); }
}
