package android.net;

import java.io.File;

public final class Uri {
  public static final class Builder {
    private final Uri built;

    private Builder(Uri uri) { built = uri; }

    public Builder scheme(String scheme) { return this; }
    public Builder authority(String authority) { return this; }
    public Uri build() { return built; }
  }

  private final String text;

  private Uri(String text) { this.text = text; }

  public static Uri fromFile(File file) { return new Uri("file:" + file); }
  public static Uri parse(String address) { return new Uri(address); }

  public String getScheme() { return text.substring(0, Math.max(0, text.indexOf(':'))); }
  public String getEncodedSchemeSpecificPart() { return text.substring(text.indexOf(':') + 1); }
  public String getPath() { return getEncodedSchemeSpecificPart(); }
  public Builder buildUpon() { return new Builder(this); }
  @Override public String toString() { return text; }
}
