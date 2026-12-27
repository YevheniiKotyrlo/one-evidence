package org.json;

import java.util.Collections;
import java.util.Iterator;

/** One header or none. */
public final class JSONObject {
  private final int length;

  public JSONObject() { length = 0; }
  public JSONObject(String text) throws JSONException { length = text.equals("{}") ? 0 : 1; }

  public int length() { return length; }
  public Iterator<String> keys() { return Collections.emptyIterator(); }
  public String optString(String name) { return ""; }
}
