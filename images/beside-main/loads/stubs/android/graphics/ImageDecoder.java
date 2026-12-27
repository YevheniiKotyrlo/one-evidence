package android.graphics;

import android.graphics.drawable.BitmapDrawable;
import android.graphics.drawable.Drawable;
import android.os.Looper;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** Decodes a picture written as its size, `400x300`, and takes nothing else. */
public final class ImageDecoder {
  public static final class DecodeException extends IOException {
    private static final long serialVersionUID = 1;
    DecodeException() { super("no picture android reads"); }
  }

  public static final class Source {
    private final String text;
    private Source(String text) { this.text = text; }
  }

  /** Each picture decoded, in the order they ended. */
  public static final List<String> decodes = Collections.synchronizedList(new ArrayList<>());

  private ImageDecoder() {}

  public static Source createSource(ByteBuffer bytes) {
    return new Source(StandardCharsets.UTF_8.decode(bytes.duplicate()).toString());
  }

  public static Drawable decodeDrawable(Source source) throws IOException {
    if (Looper.isMain()) throw new AssertionError("a picture is decoded on the main thread");
    if (!source.text.matches("\\d+x\\d+")) throw new DecodeException();
    String[] size = source.text.split("x");
    decodes.add(source.text);
    return new BitmapDrawable(null,
        Bitmap.createBitmap(Integer.parseInt(size[0]), Integer.parseInt(size[1]), Bitmap.Config.ARGB_8888));
  }
}
