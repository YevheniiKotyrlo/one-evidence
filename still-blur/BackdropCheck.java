package dev.onejs.onenative;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.RenderEffect;
import android.graphics.RenderNode;
import android.graphics.Shader;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.Drawable;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.widget.FrameLayout;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

// Plays pages below a blurred box frame by frame. Its first lines count how often the box records and blurs what is behind
// it and tell whether it shows its blur in the end; its last one is a number over all that the blur ever showed, which two
// versions of the class have to share. It ends on an error where a blur that has to show does not.
public class BackdropCheck {
  private static final Context CONTEXT = new Context();
  private static final String NO_BLUR = "the box shows no blur";
  private static final int AROUND = 5;

  // lays the blur below what a box draws, as One's own background does
  private static final class Glass extends Drawable {
    private final OneNativeBackdrop backdrop;

    Glass(OneNativeBackdrop backdrop) { this.backdrop = backdrop; }

    @Override public void draw(Canvas canvas) {
      backdrop.draw(canvas);
      super.draw(canvas);
    }
  }

  // decor > host > [at times a plain view or another screen, root > [page boxes..., the box around the blur, the card above it]]
  private static final class Page {
    final FrameLayout decor = new FrameLayout(CONTEXT), host = new FrameLayout(CONTEXT);
    final OneNativeBackdropGroup root = new OneNativeBackdropGroup(CONTEXT), around = new OneNativeBackdropGroup(CONTEXT),
        target = new OneNativeBackdropGroup(CONTEXT), card = new OneNativeBackdropGroup(CONTEXT);
    final List<View> below = new ArrayList<>();
    final List<View> inside = new ArrayList<>();
    // stands in no group of One's, so its drawing itself is recorded
    final View plain = new View(CONTEXT);
    // a screen of One's, below the box's own in a group that isn't, as a stack holds the two
    final OneNativeBackdropGroup screen = new OneNativeBackdropGroup(CONTEXT);
    final View inScreen = new View(CONTEXT);
    final OneNativeBackdrop backdrop;
    OneNativeBackdrop outer;
    final Window window;
    int recordings, blurs;
    boolean hasEffect, fadedAway;

    Page(int boxes) { this(boxes, false); }

    Page(int boxes, boolean nested) {
      decor.setBackground(new ColorDrawable(1));
      root.setBackground(new Drawable());
      decor.addView(host);
      host.addView(root);
      for (int index = 0; index < boxes; index++) add(index);
      root.addView(around);
      around.addView(target);
      root.addView(card);
      screen.addView(inScreen);
      backdrop = new OneNativeBackdrop(target);
      target.setBackground(new Glass(backdrop));
      blur(8);
      if (nested) blurAround();
      decor.layout(0, 0, 200, 200);
      window = new Window(decor);
    }

    void blur(int radius) {
      hasEffect = radius > 0;
      blur(backdrop, radius);
    }

    // a box that paints past its bounds fades itself, which its alpha does not tell. a version that has no word for it shows
    // nothing of its blur either, and goes on recording it
    void fadeAway(boolean away) {
      fadedAway = away;
      try {
        OneNativeBackdropGroup.class.getField("fadedAway").setBoolean(around, away);
      } catch (NoSuchFieldException none) {
        // it has none
      } catch (IllegalAccessException error) {
        throw new IllegalStateException(error);
      }
    }

    void blurAround() {
      outer = new OneNativeBackdrop(around);
      blur(outer, AROUND);
      around.setBackground(new Glass(outer));
    }

    private static void blur(OneNativeBackdrop backdrop, int radius) {
      try {
        for (Method method : OneNativeBackdrop.class.getMethods()) {
          if (!method.getName().equals("setEffect")) continue;
          boolean plain = method.getParameterTypes()[0] == RenderEffect.class;
          method.invoke(backdrop, radius == 0 ? null : plain ? RenderEffect.createBlurEffect(radius, radius, Shader.TileMode.CLAMP)
              : Class.forName("dev.onejs.onenative.Softening").getConstructor(float.class).newInstance(radius));
        }
      } catch (ReflectiveOperationException error) {
        throw new IllegalStateException(error);
      }
    }

    // a box with no effect draws nothing of what is behind it, and neither does one drawn into a software layer
    boolean shows() {
      if (!hasEffect || fadedAway) return false;
      for (View at = target; at != null; at = at.getParent())
        if (at.getAlpha() <= 0 || at.getLayerType() == View.LAYER_TYPE_SOFTWARE) return false;
      return target.isShown();
    }

    // the pixels of the picture that is kept, of a box of 100 x 100
    int kept() {
      RenderNode picture = node("pictureNode");
      return picture == null || !picture.isLayer() || !picture.hasDisplayList() ? 0 : picture.getWidth() * picture.getHeight();
    }

    // the views and backgrounds of its last recording that the blur still holds
    int held() {
      int held = 0;
      for (String name : List.of("copiedParts", "orderedChildren")) held += read(name) instanceof List<?> list ? list.size() : 0;
      return held;
    }

    void showPlain(boolean next) { show(plain, next); }

    void showScreen(boolean next) { show(screen, next); }

    private void show(View view, boolean next) {
      if (next == (view.getParent() != null)) return;
      if (next) host.addView(view, 0);
      else host.removeView(view);
    }

    void add(int index) {
      OneNativeBackdropGroup box = new OneNativeBackdropGroup(CONTEXT);
      View text = new View(CONTEXT);
      box.addView(text);
      root.addView(box, index);
      below.add(box);
      inside.add(text);
    }

    // draws a frame and answers what the blur shows in it
    String frame() {
      int before = recorded();
      window.frame();
      RenderNode node = node("backdropNode"), source = node("sourceNode"), picture = node("pictureNode");
      boolean shown = shows();
      if (node == null) return shown ? NO_BLUR : "";
      recordings += recorded() - before;
      // without a layer the blur runs in each frame that draws over it, and with one where something in it changed
      if (shown && (picture == null || !picture.isLayer() || picture.isDamaged())) blurs++;
      StringBuilder out = new StringBuilder();
      if (shown && target.drawn().draws(node)) node.show(out);
      else if (shown) out.append(NO_BLUR);
      if (shown && picture != null && node.hasDisplayList() && !picture.lays(node, target.getWidth(), target.getHeight()))
        throw new IllegalStateException("the picture does not lay the backdrop over the whole box");
      if (shown && source != null && node.hasDisplayList() && !node.lays(source, target.getWidth(), target.getHeight()))
        throw new IllegalStateException("the backdrop does not lay its source over the whole box");
      node.settle();
      if (picture != null) picture.settle();
      return out.toString();
    }

    String counted() { return recordings + " recordings, " + blurs + " blurs"; }

    private RenderNode node(String name) { return (RenderNode) read(name); }

    // how often the views below were recorded, in a node of their own or, in a version without one, in the one with the effect
    private int recorded() {
      RenderNode source = node("sourceNode"), node = source == null ? node("backdropNode") : source;
      return node == null ? 0 : node.recordings;
    }

    // what the backdrop keeps under this name, or null in a version that has none
    private Object read(String name) {
      try {
        Field field = OneNativeBackdrop.class.getDeclaredField(name);
        field.setAccessible(true);
        return field.get(backdrop);
      } catch (NoSuchFieldException none) {
        return null;
      } catch (IllegalAccessException error) {
        throw new IllegalStateException(error);
      }
    }
  }

  private static int frames, shown, missing;

  // what the blur shows in each frame of one drawn page
  private static List<String> looks(int seed) {
    Random dice = new Random(seed);
    Page page = new Page(1 + dice.nextInt(6), dice.nextInt(3) == 0);
    // half of the pages are changed before their first frame, so some begin hidden or at an opacity of 0
    if (dice.nextInt(2) == 0) for (int count = 1 + dice.nextInt(9); count > 0; count--) change(page, dice);
    List<String> looks = new ArrayList<>();
    for (int step = 0; step < 40; step++) {
      // many frames stand still, so that what was kept is what shows
      if (dice.nextInt(3) == 0) for (int count = 1 + dice.nextInt(3); count > 0; count--) change(page, dice);
      looks.add(page.frame());
      frames++;
      if (!looks.get(looks.size() - 1).isEmpty()) shown++;
    }
    return looks;
  }

  // with `each` it tells the number of each drawn page, and with a page's own number what the blur shows in its frames
  public static void main(String[] args) {
    if (args.length > 0 && !args[0].equals("each")) {
      looks(Integer.parseInt(args[0])).forEach(System.out::println);
      return;
    }
    Page still = new Page(5);
    for (int frame = 0; frame < 60; frame++) {
      still.card.setMatrix(Matrix.of(1, 0, 60 - frame));
      still.frame();
    }
    System.out.println("a card slides over a still page for 60 frames: " + still.counted() + ", "
        + still.kept() + " pixels kept");
    Page moving = new Page(5);
    for (int frame = 0; frame < 60; frame++) {
      moving.below.get(1).setMatrix(Matrix.of(1, 0, frame));
      moving.frame();
    }
    System.out.println("a view below moves for 60 frames: " + moving.counted());
    Page sliding = new Page(5);
    for (int frame = 0; frame < 60; frame++) {
      sliding.around.setMatrix(Matrix.of(1, 0, 60 - frame));
      sliding.frame();
    }
    System.out.println("the box itself slides in for 60 frames: " + sliding.counted());
    Page fading = new Page(5);
    for (int frame = 0; frame < 60; frame++) {
      fading.blur(60 + frame);
      fading.frame();
    }
    System.out.println("the blur changes for 60 frames: " + fading.counted());
    for (int rate : new int[] {2, 3, 4, 10, 60}) {
      Page part = new Page(5);
      for (int frame = 0; frame < 240; frame++) {
        part.card.setMatrix(Matrix.of(1, 0, frame % 60));
        if (frame % rate == 0) part.inside.get(1).setLook("look " + frame);
        part.frame();
      }
      System.out.println("a view below is drawn anew in one of " + rate + " frames, for 240 frames: " + part.counted());
    }
    told("nothing changes", page -> {});
    told("a view below is drawn anew", page -> page.inside.get(1).setLook("other"));
    told("a view below moves", page -> page.below.get(1).setMatrix(Matrix.of(1, 5, 0)));
    told("a view that stood beside the box comes below it", page -> page.below.get(1).layout(150, 0, 100, 100), page -> page.below.get(1).layout(0, 0, 100, 100));
    told("a view below fades", page -> page.below.get(1).setAlpha(0.5f));
    told("a view below scrolls", page -> page.below.get(1).scrollTo(0, 7));
    told("a view below has a software layer", page -> page.below.get(1).setLayerType(View.LAYER_TYPE_SOFTWARE, null), page -> {});
    told("what is in that view is drawn anew", page -> page.below.get(1).setLayerType(View.LAYER_TYPE_SOFTWARE, null), page -> page.inside.get(1).setLook("other"));
    told("a view below goes", page -> page.root.removeView(page.below.get(1)));
    told("a view comes below", page -> page.add(0));
    told("a view below is hidden", page -> page.below.get(1).setVisibility(View.INVISIBLE));
    told("a view below is raised over the box", page -> page.below.get(1).setZ(3));
    told("the page's background changes", page -> page.root.getBackground().setLook("other"));
    told("the page gets another background", page -> page.root.setBackground(new Drawable()));
    told("the window's color changes", page -> ((ColorDrawable) page.decor.getBackground()).setColor(2));
    told("the page scrolls around the box", page -> page.root.scrollTo(0, 9));
    told("the box moves", page -> page.around.setMatrix(Matrix.of(1, 0, 4)));
    told("the box grows", page -> page.target.layout(0, 0, 100, 140));
    told("the box grows past its window", page -> page.target.layout(0, 0, 100, 900));
    told("a view of no box of One's comes below", page -> page.showPlain(true));
    told("a view of no box of One's goes again", page -> page.showPlain(true), page -> page.showPlain(false));
    told("another screen of One's comes below the box's own", page -> page.showScreen(true));
    told("what is in that screen is drawn anew", page -> page.showScreen(true), page -> page.inScreen.setLook("other"));
    told("what is in that screen moves", page -> page.showScreen(true), page -> page.inScreen.setMatrix(Matrix.of(1, 5, 0)));
    told("what is in that screen is drawn anew while it has a software layer", page -> {
      page.showScreen(true);
      page.screen.setLayerType(View.LAYER_TYPE_SOFTWARE, null);
    }, page -> page.inScreen.setLook("other"));
    told("that screen gets another background", page -> page.showScreen(true), page -> page.screen.setBackground(new ColorDrawable(3)));
    told("that screen goes again", page -> page.showScreen(true), page -> page.showScreen(false));
    told("the blur changes", page -> page.blur(9));
    told("the same blur is set again", page -> page.blur(8));
    told("the blur leaves all there is to see", page -> page.blur(1));
    told("the blur goes", page -> page.blur(0));
    told("the box fades away", page -> page.around.setAlpha(0));
    told("the box fades itself away", page -> page.fadeAway(true));
    told("the box comes in again after it faded itself away", page -> page.fadeAway(true), page -> page.fadeAway(false));
    told("the box is hidden", page -> page.around.setVisibility(View.INVISIBLE));
    told("the card above is drawn anew", page -> page.card.setLook("other"));
    told("the box goes past the window's edge", page -> page.target.setOutside(true));
    told("the group around the box is drawn anew", page -> page.around.setLook("other"));
    told("that screen is drawn anew itself", page -> page.showScreen(true), page -> page.screen.setLook("other"));
    told("the box itself is drawn anew", page -> page.target.setLook("other"));
    told("the box comes in from an opacity of 0", page -> page.around.setAlpha(0), page -> page.around.setAlpha(1));
    told("the box comes in from outside the window", page -> page.target.setOutside(true), page -> page.target.setOutside(false));
    told("the box around it gets a blur of its own", Page::blurAround);
    long all = 7;
    for (int seed = 0; seed < 4000; seed++) {
      long number = 7;
      for (String look : looks(seed)) number = number * 1_000_003 + look.hashCode();
      if (args.length > 0) System.out.println("page " + seed + ": " + Long.toHexString(number));
      all = all * 1_000_003 + number;
    }
    System.out.printf("4000 drawn pages, %d frames, the blur shown in %d of them: %016x%n", frames, shown, all);
    if (missing > 0) System.exit(1);
  }

  private interface Act { void on(Page page); }

  private static void told(String what, Act act) { told(what, page -> {}, act); }

  private static void told(String what, Act before, Act act) {
    Page page = new Page(5);
    before.on(page);
    // the page stands until nothing of its first frames is left to draw
    for (int frame = 0; frame < 40; frame++) page.frame();
    int recordings = page.recordings, blurs = page.blurs;
    act.on(page);
    String look = "";
    for (int frame = 0; frame < 10; frame++) look = page.frame();
    boolean lacks = page.shows() && page.target.getGlobalVisibleRect(new android.graphics.Rect()) && look.equals(NO_BLUR), lacksAround = page.shows() && page.outer != null && !look.contains(" blur " + AROUND);
    if (lacks || lacksAround) missing++;
    String blur = !page.shows() || !page.target.getGlobalVisibleRect(new android.graphics.Rect()) ? ", " + page.held() + " views and backgrounds held" : lacks ? ", NO BLUR SHOWS"
        : lacksAround ? ", THE BLUR AROUND IT IS MISSING IN IT" : ", its blur shows";
    System.out.println(what + ", then ten frames: " + (page.recordings - recordings) + " recordings, " + (page.blurs - blurs) + " blurs, "
        + page.kept() + " pixels kept" + blur);
  }

  private static void change(Page page, Random dice) {
    ViewGroup[] groups = {page.decor, page.host, page.root, page.around, page.target, page.card, page.screen};
    List<View> views = new ArrayList<>(List.of(groups));
    views.addAll(page.below);
    views.addAll(page.inside);
    views.add(page.plain);
    views.add(page.inScreen);
    View view = views.get(dice.nextInt(views.size()));
    int amount = dice.nextInt(9);
    switch (dice.nextInt(19)) {
      case 0 -> view.setLook("look " + amount);
      case 1 -> view.setMatrix(Matrix.of(1 + amount % 2, amount, 0));
      case 2 -> view.setAnimationMatrix(amount % 3 == 0 ? null : Matrix.of(1, 0, amount));
      case 3 -> view.setAlpha(amount % 4 == 0 ? 0 : amount / 9f);
      case 4 -> view.scrollTo(amount, 0);
      // at times beside the blurred box, out of its sight
      case 5 -> view.layout(amount % 3 == 0 ? 150 : amount, 0, 90 + amount, 100);
      case 6 -> view.setZ(amount % 3);
      case 7 -> view.setVisibility(amount % 3 == 0 ? View.INVISIBLE : View.VISIBLE);
      case 8 -> view.setLayerType(amount % 4 == 0 ? View.LAYER_TYPE_SOFTWARE : View.LAYER_TYPE_NONE, null);
      case 9 -> {
        if (view == page.target) view.setBackground(new Glass(page.backdrop));
        else if (view == page.around && page.outer != null) view.setBackground(new Glass(page.outer));
        else view.setBackground(amount % 3 == 0 ? null : amount % 3 == 1 ? new ColorDrawable(amount) : new Drawable());
      }
      case 10 -> {
        if (view.getBackground() instanceof ColorDrawable color) color.setColor(amount);
        else if (view.getBackground() != null) view.getBackground().setLook("look " + amount);
      }
      case 11 -> view.setClipToOutline(amount % 2 == 0);
      case 12 -> groups[amount % groups.length].setClipChildren(amount % 2 == 0);
      case 13 -> page.add(0);
      case 14 -> { if (page.below.size() > 1) page.root.removeView(page.below.remove(amount % page.below.size())); }
      case 15 -> page.blur(amount);
      case 16 -> page.showPlain(page.plain.getParent() == null);
      case 17 -> page.showScreen(page.screen.getParent() == null);
      // the box leaves the page and comes back, at times a frame later
      default -> {
        page.around.removeView(page.target);
        if (amount % 2 == 0) page.frame();
        page.around.addView(page.target);
      }
    }
  }
}
