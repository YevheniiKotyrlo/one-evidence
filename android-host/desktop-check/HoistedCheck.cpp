// Drives One's own PeachMount.publish over One's own core, built for the desktop, on pages that scroll, with a Java that
// only knows which elements hold a view. Boxes are positioned or make a stacking context, some in parents without room or
// far away. Two rules hold after each change: a colored box in its scrollers' sight has a view in the frame that shows it,
// and once nothing waits, an element holds a view only while something in it is within reach of those scrollers.
// It stands in for closure/host.cpp: hoisted-check.sh puts it there, builds it and runs it.
#include "../android/PeachMount.cpp"

#include "peach_core_closure.h"
#include "../../native/core/peach_core_scroll.h"
#include <chrono>
#include <cstdarg>
#include <cstdio>
#include <cstdlib>
#include <ctime>
#include <map>
#include <random>
#include <set>
#include <string>
#include <string_view>

#if !defined(PEACH_CORE_GPU)
extern "C" int peach_frame_graphite_submit() { return 0; }
extern "C" int peach_frame_graphite_outstanding() { return 0; }
#endif
extern "C" int AndroidBitmap_getInfo(JNIEnv*, jobject, AndroidBitmapInfo*) { return -1; }
extern "C" int AndroidBitmap_lockPixels(JNIEnv*, jobject, void**) { return -1; }
extern "C" int AndroidBitmap_unlockPixels(JNIEnv*, jobject) { return -1; }
uint64_t peach_core_impl::painterAndroidTextRevision(peach_core*, peach_node) { return 0; }

namespace {
int missing = 0, kept = 0;
// what the pages cost in all: frames played, nodes sent to Java, views held at each look, and the processor's time
long frames = 0, sent = 0, held = 0;
uint64_t stands = 14695981039346656037ull;
double spent = 0;
std::string at;
bool broken = false;
void tell(int& count, const char* rule, const std::string& what, bool breaks = true) {
  broken = broken || breaks;
  if (++count <= 8) std::printf("%s, %s: %s\n", rule, at.c_str(), what.c_str());
}
std::string named(jlong handle) { return std::to_string(uint32_t(handle)); }

struct Longs : _jlongArray { std::vector<jlong> values; };
struct Floats : _jfloatArray {};
struct Java {
  struct View { jlong parent; int pass; bool retired; };
  std::map<jlong, View> views;
  Longs state;
  std::vector<jlong> stale;
  bool valid = false, partial = false, needsFull = false;
  int pass = 0;
  Java() { state.values.assign(9, 0); }
  // takes one view out of its parent's, with those that still stand in it
  void leave(jlong handle) {
    if (const auto found = views.find(handle); found != views.end()) found->second.retired = true;
  }
  void node(va_list args) {
    const auto handle = va_arg(args, jlong), parent = va_arg(args, jlong);
    if (partial && needsFull) return;
    ++sent;
    views[handle] = {parent, pass, false};
  }
  void removed(const Longs& handles) {
    for (const auto handle : handles.values) {
      stale.push_back(handle);
      const auto found = views.find(handle);
      if (found == views.end() || found->second.retired) continue;
      const auto parent = views.find(found->second.parent);
      if (parent != views.end() && parent->second.retired) found->second.retired = true;
      else needsFull = true;
    }
  }
} java;

jmethodID method(const char* name) { return reinterpret_cast<jmethodID>(uintptr_t(name[0])); }
const JNINativeInterface kJni = [] {
  JNINativeInterface jni{};
  jni.GetArrayLength = [](JNIEnv*, jarray array) -> jsize { return jsize(static_cast<Longs*>(array)->values.size()); };
  jni.GetLongArrayRegion = [](JNIEnv*, jlongArray array, jsize from, jsize count, jlong* out) {
    std::copy_n(static_cast<Longs*>(array)->values.begin() + from, count, out);
  };
  jni.SetLongArrayRegion = [](JNIEnv*, jlongArray array, jsize from, jsize count, const jlong* in) {
    std::copy_n(in, count, static_cast<Longs*>(array)->values.begin() + from);
  };
  jni.NewLongArray = [](JNIEnv*, jsize count) -> jlongArray { auto* made = new Longs; made->values.resize(count); return made; };
  jni.NewFloatArray = [](JNIEnv*, jsize) -> jfloatArray { static Floats floats; return &floats; };
  jni.SetFloatArrayRegion = [](JNIEnv*, jfloatArray, jsize, jsize, const jfloat*) {};
  jni.ExceptionCheck = [](JNIEnv*) -> jboolean { return JNI_FALSE; };
  jni.GetObjectClass = [](JNIEnv*, jobject) -> jclass { static _jclass type; return &type; };
  jni.GetMethodID = [](JNIEnv*, jclass, const char* name, const char*) { return method(name); };
  jni.DeleteLocalRef = [](JNIEnv*, jobject) {};
  jni.CallVoidMethodV = [](JNIEnv*, jobject, jmethodID called, va_list args) {
    if (called == method("node")) java.node(args);
    else if (called == method("leave")) java.leave(va_arg(args, jlong));
    else { auto* handles = static_cast<Longs*>(va_arg(args, jlongArray)); java.removed(*handles); delete handles; }
  };
  return jni;
}();

using Style = std::vector<std::pair<std::string, std::string>>;
struct Page {
  peach_core* core = nullptr;
  peach_surface surface{};
  peach_txn* txn = nullptr;
  peach_node root = 0;
  jlong published = 0;
  double now = 0;
  JNIEnv env;
  std::vector<jlong> retired;

  static void ok(peach_status status, int line) {
    if (status == PEACH_OK) return;
    std::printf("%s: the core answers %d at line %d\n", at.c_str(), int(status), line);
    std::exit(2);
  }
  explicit Page(peach_personality personality = PEACH_PERSONALITY_ANDROID) {
    java = Java();
    env.functions = &kJni;
    ok(peach_core_create(nullptr, &core), __LINE__);
    peach_device device{};
    device.width = 320; device.height = 640; device.scale = 1;
    device.personality = personality;
    ok(peach_surface_create(core, &device, &surface), __LINE__);
    ok(peach_scroll_host(core, surface, PEACH_SCROLL_HOST_PLATFORM), __LINE__);
    published = Java_dev_peach_core_PeachMount_createPublished(&env, nullptr);
    begin();
    root = box(0, {{"width", "320px"}});
    ok(peach_surface_set_root(core, surface, root), __LINE__);
  }
  ~Page() { Java_dev_peach_core_PeachMount_releasePublished(&env, nullptr, published); peach_core_destroy(core); }

  void begin() { ok(peach_txn_begin(core, surface, &txn), __LINE__); }
  void commit() { ok(peach_txn_commit(txn), __LINE__); txn = nullptr; }
  std::map<peach_node, std::string> styles;
  void style(peach_node node, const Style& declarations) {
    auto& said = styles[node];
    said.clear();
    for (const auto& [name, value] : declarations) if (name != "background-color") said += name + ": " + value + "; ";
    std::vector<uint8_t> record;
    const auto word = [&](uint32_t value) {
      const auto* bytes = reinterpret_cast<const uint8_t*>(&value);
      record.insert(record.end(), bytes, bytes + sizeof value);
    };
    const auto text = [&](std::string_view value) { word(value.size()); record.insert(record.end(), value.begin(), value.end()); };
    word(1 | 16);  // a tag and inline declarations
    text("div");
    word(declarations.size());
    for (const auto& [name, value] : declarations) { text(name); word(0); text(value); }
    ok(peach_txn_css_element(txn, node, record.data(), record.size()), __LINE__);
  }
  peach_node box(peach_node parent, const Style& declarations, peach_node before = PEACH_NODE_NONE) {
    peach_node node;
    ok(peach_txn_create(txn, PEACH_NODE_BOX, &node), __LINE__);
    if (parent) ok(peach_txn_insert(txn, parent, node, before), __LINE__);
    style(node, declarations);
    return node;
  }
  int slot(peach_node node) const { return peach_core_impl::slotOf(core, node); }
  const int* integers(int slot) const { return core->table->integers(slot); }
  const double* doubles(int slot) const { return core->table->doubles(slot); }
  void release(peach_node node) {
    for (int child = integers(slot(node))[peach_scene::kFirstChild]; child >= 0;) {
      const auto below = core->table->handle(child);
      child = integers(child)[peach_scene::kNextSibling];
      release(below);
    }
    retired.push_back(jlong(node));
    ok(peach_txn_release(txn, node), __LINE__);
  }
  void remove(peach_node node) { ok(peach_txn_remove(txn, node), __LINE__); release(node); }
  double reach(peach_node scroller) const {
    const auto* css = peach_core_impl::cssScrollFor(core, slot(scroller));
    return css ? std::max(0.0, css->content[1] - doubles(slot(scroller))[peach_scene::kHeight]) : 0;
  }
  void scroll(peach_node scroller, double y) {
    ok(peach_scroll_report(core, surface, scroller, PEACH_SCROLL_MOVED, 0, y, 0, 0, now += 16, PEACH_SCROLL_USER), __LINE__);
  }

  jint send(bool full) {
    ++java.pass;
    java.partial = !full;
    java.needsFull = false;
    java.stale.clear();
    Longs none;
    return Java_dev_peach_core_PeachMount_publish(&env, nullptr, reinterpret_cast<jlong>(core), jint(surface), JNI_FALSE,
        &java.state, !full, JNI_FALSE, full ? nullptr : &none, nullptr, nullptr, JNI_FALSE, published);
  }
  // a frame of the host: the layers are read, then the mount publishes
  void frame() {
    ++frames;
    const auto began = std::clock();
    play();
    spent += double(std::clock() - began) / CLOCKS_PER_SEC * 1000;
  }
  void play() {
    {
      const peach_core_impl::SurfaceScope scope(core, surface);
      if (peach_core_impl::layersScroll(core) || core->active->layerStream) {
        peach_core_impl::layersSetDrawn(core, false);
        ok(peach_layers_read(core, surface, nullptr, nullptr, [](void*, const peach_layer_peer*, size_t) {}), __LINE__);
      }
    }
    for (const auto handle : retired) if (const auto found = java.views.find(handle); found != java.views.end()) found->second.retired = true;
    retired.clear();
    bool full = !std::exchange(java.valid, true);
    auto status = send(full);
    if (status == kMountPartial && java.needsFull) { full = true; status = send(true); }
    if (status != PEACH_OK && status != kMountPartial && status != kMountUnchanged) ok(PEACH_E_HOST, __LINE__);
    if (full) for (const auto& [handle, view] : java.views) if (view.pass != java.pass) java.stale.push_back(handle);
    for (const auto handle : java.stale) java.views.erase(handle);
  }
  bool waits() const { return reinterpret_cast<Published*>(published)->waiting; }

  struct Box { double left, top, right, bottom; };
  static bool meet(const Box& a, const Box& b) { return a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom; }
  bool scrolls(int slot) const {
    const auto* css = peach_core_impl::cssScrollFor(core, slot);
    return css && css->userAxes;
  }
  bool displayed(int slot, uint32_t value) const { return displays(core, slot, value); }
  /** Where a slot's view stands, as each view stands in its parent's and moves with that one's scroll. */
  Box place(int slot) const {
    double x = 0, y = 0;
    for (int at = slot; at >= 0; at = integers(at)[peach_scene::kParent]) {
      const auto* d = doubles(at);
      const int flags = integers(at)[peach_scene::kFlags];
      const bool presented = flags & peach_scene::kPresentedBox;
      x += d[presented ? peach_scene::kPresentedX : peach_scene::kX];
      y += d[presented ? peach_scene::kPresentedY : peach_scene::kY];
      if (flags & peach_scene::kTransform) { x += d[peach_scene::kMatrix + 2]; y += d[peach_scene::kMatrix + 5]; }
      if (at != slot) { x -= d[peach_scene::kScrollX]; y -= d[peach_scene::kScrollY]; }
    }
    return {x, y, x + doubles(slot)[peach_scene::kWidth], y + doubles(slot)[peach_scene::kHeight]};
  }
  /** Whether a box is within so many windows of every scroller a slot stands in. */
  bool within(int slot, const Box& own, double windows) const {
    if (!(own.right > own.left && own.bottom > own.top)) return false;
    for (int at = integers(slot)[peach_scene::kParent]; at >= 0; at = integers(at)[peach_scene::kParent]) {
      if (!scrolls(at)) continue;
      const auto seen = place(at);
      const double w = (seen.right - seen.left) * windows, h = (seen.bottom - seen.top) * windows;
      if (!meet(own, {seen.left - w, seen.top - h, seen.right + w, seen.bottom + h})) return false;
    }
    return true;
  }
  /** The one box around a slot's own and all in it, as One takes how far an element is. */
  Box around(int slot) const {
    if (displayed(slot, PEACH_ENUM_display_none)) return {1e9, 1e9, -1e9, -1e9};
    auto box = place(slot);
    if (!(box.right > box.left && box.bottom > box.top)) box = {1e9, 1e9, -1e9, -1e9};
    for (int child = integers(slot)[peach_scene::kFirstChild]; child >= 0; child = integers(child)[peach_scene::kNextSibling]) {
      const auto inside = around(child);
      box = {std::min(box.left, inside.left), std::min(box.top, inside.top), std::max(box.right, inside.right), std::max(box.bottom, inside.bottom)};
    }
    return box;
  }
  /** Whether what a slot holds is within reach, or keeps its view wherever it is, as a scroller does. */
  bool reached(int slot) const {
    if (scrolls(slot) || (!displayed(slot, PEACH_ENUM_display_none) && within(slot, around(slot), 3))) return true;
    for (int child = integers(slot)[peach_scene::kFirstChild]; child >= 0; child = integers(child)[peach_scene::kNextSibling])
      if (reached(child)) return true;
    return false;
  }
  template <typename Visit> void walk(int slot, bool hidden, const Visit& visit) const {
    hidden |= displayed(slot, PEACH_ENUM_display_none);
    visit(slot, hidden);
    for (int child = integers(slot)[peach_scene::kFirstChild]; child >= 0; child = integers(child)[peach_scene::kNextSibling])
      walk(child, hidden, visit);
  }
  /** A slot with its styles and all in it, a line each. */
  std::string tree(int slot, int depth = 1) const {
    const auto handle = core->table->handle(slot);
    std::string text = "\n" + std::string(depth * 2, ' ') + named(jlong(handle)) + " at " + std::to_string(int(place(slot).top)) +
        " { " + styles.at(handle) + "}" + (peach_core_impl::layersNodeFar(core, slot) ? " far" : "") + (java.views.contains(jlong(handle)) ? " view" : "");
    for (int child = integers(slot)[peach_scene::kFirstChild]; child >= 0; child = integers(child)[peach_scene::kNextSibling])
      text += tree(child, depth + 1);
    return text;
  }
  std::string told(int slot) const {
    const auto own = place(slot);
    std::string text = named(jlong(core->table->handle(slot))) + " at " + std::to_string(int(own.top)) + ", " +
        std::to_string(int(own.right - own.left)) + " by " + std::to_string(int(own.bottom - own.top)) + ", in";
    for (int at = integers(slot)[peach_scene::kParent]; at >= 0; at = integers(at)[peach_scene::kParent])
      text += " " + named(jlong(core->table->handle(at))) + (peach_core_impl::layersNodeFar(core, at) ? " (far)" : "") +
          (java.views.contains(jlong(core->table->handle(at))) ? "" : " (no view)");
    return text + (peach_core_impl::layersNodeFar(core, slot) ? ", itself far" : "");
  }
  /** What is in sight has its view, and every view around it, in this very frame. */
  void inSight() const {
    walk(slot(root), false, [&](int at, bool hidden) {
      if (hidden || displayed(at, PEACH_ENUM_display_contents) ||
          !(integers(at)[peach_scene::kPaintBits] & peach_scene::kPaintFill) || !within(at, place(at), 0)) return;
      auto handle = jlong(core->table->handle(at));
      while (handle) {
        const auto found = java.views.find(handle);
        if (found == java.views.end()) {
          int row = at;
          while (!scrolls(integers(row)[peach_scene::kParent])) row = integers(row)[peach_scene::kParent];
          return tell(missing, "MISSING", told(at) + tree(row));
        }
        handle = found->second.parent;
      }
    });
  }
  /** Nothing far keeps a view. COUNTS_FAR=1 only counts what does: One's own form of the change keeps some, which nobody sees. */
  void farAway() const {
    walk(slot(root), false, [&](int at, bool hidden) {
      if (hidden || at == slot(root) || !java.views.contains(jlong(core->table->handle(at))) || reached(at)) return;
      tell(kept, "KEPT", told(at) + tree(at), !std::getenv("COUNTS_FAR"));
    });
  }
  /** Whether what is in sight and what is far is judged, which knows no turned box and no scroller moved off the screen. */
  bool judges = true;
  void shows(const std::string& what) {
    at = what;
    frame();
    if (judges) inSight();
    for (int turn = 0; turn < 400 && waits(); ++turn) frame();
    frame();
    if (judges) inSight(), farAway();
    held += long(java.views.size());
    // which elements hold a view, and in which
    for (const auto& [handle, view] : java.views)
      for (const jlong word : {handle, view.parent}) stands = (stands ^ uint64_t(word)) * 1099511628211ull;
  }
};

const Style kWrappers[] = {{}, {}, {{"display", "contents"}}, {{"display", "contents"}}, {{"height", "0px"}}, {{"width", "0px"}},
    {{"position", "relative"}, {"height", "0px"}}, {{"transform", "translateX(8px)"}, {"height", "0px"}},
    {{"position", "relative"}, {"height", "20px"}}, {{"z-index", "1"}, {"position", "relative"}}, {{"display", "none"}},
    {{"position", "absolute"}, {"opacity", "0.9"}, {"height", "30px"}, {"width", "60px"}}, {{"position", "absolute"}, {"top", "-500px"}, {"z-index", "3"}},
    {{"position", "absolute"}, {"opacity", "0.9"}, {"display", "none"}}, {{"height", "36px"}, {"overflow-y", "auto"}}};
const Style kPlain[] = {{}, {}, {{"display", "contents"}}, {{"height", "0px"}}, {{"width", "0px"}}, {{"display", "none"}},
    {{"height", "36px"}, {"overflow-y", "auto"}}};
const Style kLooks[] = {{}, {{"position", "relative"}}, {{"position", "relative"}, {"z-index", "2"}}, {{"isolation", "isolate"}},
    {{"opacity", "0.9"}}, {{"transform", "translateX(4px)"}}, {{"position", "absolute"}}, {{"position", "absolute"}},
    {{"position", "absolute"}, {"top", "-900px"}}, {{"position", "absolute"}, {"top", "700px"}, {"left", "4px"}},
    {{"position", "fixed"}, {"bottom", "20px"}}, {{"position", "sticky"}, {"top", "0px"}}};

/** Commits and scrolls drawn from a seed. */
void random(uint32_t seed, bool plain = false) {
  std::mt19937 dice(seed);
  const auto roll = [&](int sides) { return int(dice() % uint32_t(sides)); };
  const auto look = [&] {
    Style style = plain ? Style{} : kLooks[roll(std::size(kLooks))];
    for (const char* side : {"width", "height"}) style.emplace_back(side, std::to_string(1 + roll(12)) + "px");
    style.emplace_back("background-color", "red");
    return style;
  };
  // a page none of whose boxes is positioned or makes a stacking context, so each is painted where it is written
  const auto wrap = [&] { return plain ? kPlain[roll(std::size(kPlain))] : kWrappers[roll(std::size(kWrappers))]; };
  Page page;
  std::set<peach_node> wrappers, leaves, scrollers;
  const auto any = [&](const std::set<peach_node>& of) { return *std::next(of.begin(), roll(int(of.size()))); };
  const auto fill = [&](peach_node row) {
    auto parent = row;
    for (int depth = roll(3); depth > 0; --depth) wrappers.insert(parent = page.box(parent, wrap()));
    for (int count = 1 + roll(2); count > 0; --count) leaves.insert(page.box(parent, look()));
  };
  const auto scroller = [&](peach_node parent, const char* height, int rows) {
    Style style{{"height", height}, {"overflow-y", "auto"}};
    if (!plain && roll(2)) style.emplace_back("position", "relative");
    const auto made = page.box(parent, style);
    scrollers.insert(made);
    std::vector<peach_node> out;
    for (int index = 0; index < rows; ++index) {
      const auto row = page.box(made, plain || roll(3) ? Style{{"height", "40px"}} : Style{{"height", "40px"}, {"position", "relative"}});
      wrappers.insert(row);
      fill(row);
      out.push_back(row);
    }
    return out;
  };
  const auto rows = scroller(page.root, "300px", 90);
  if (roll(2)) scroller(rows[roll(int(rows.size()))], "36px", 20);
  // a scroller in a box painted past the list, whose own boxes are painted past both
  if (!plain && roll(2)) {
    const auto outer = page.box(rows[roll(int(rows.size()))], {{"position", "absolute"}, {"opacity", "0.9"}, {"width", "60px"}});
    wrappers.insert(outer);
    scroller(outer, "36px", 12);
  }
  page.commit();
  const std::string name = "seed " + std::to_string(seed);
  page.shows(name + ", mounted");
  const auto gone = [&](peach_node node) {
    page.walk(page.slot(node), false, [&](int at, bool) {
      const auto handle = page.core->table->handle(at);
      wrappers.erase(handle); leaves.erase(handle); scrollers.erase(handle);
    });
    page.remove(node);
  };
  for (int step = 0; step < 40; ++step) {
    const std::string which = name + ", step " + std::to_string(step);
    const int act = roll(9);
    if (act < 3) {
      const auto moved = any(scrollers);
      page.scroll(moved, roll(5) ? double(roll(int(page.reach(moved)) + 1)) : 0);
      page.shows(which + ", scrolled");
      continue;
    }
    page.begin();
    const auto wrapper = any(wrappers);
    if (act == 3) page.style(any(leaves), look());
    else if (act == 4) page.style(wrapper, wrap());
    else if (act == 5) fill(wrapper);
    else if (act == 6) { if (leaves.size() > 20) gone(any(leaves)); }
    else if (act == 7) Page::ok(peach_txn_insert(page.txn, wrapper, any(leaves), PEACH_NODE_NONE), __LINE__);
    else {
      // a wrapper goes into another with all it holds
      const auto moved = any(wrappers);
      bool inside = false;
      page.walk(page.slot(moved), false, [&](int at, bool) { inside |= page.core->table->handle(at) == wrapper; });
      if (!inside) Page::ok(peach_txn_insert(page.txn, wrapper, moved, PEACH_NODE_NONE), __LINE__);
    }
    page.commit();
    page.shows(which + (act == 3 ? ", a box styled" : act == 4 ? ", a wrapper styled" : act == 5 ? ", boxes added" : act == 6 ? ", a box gone" : act == 7 ? ", a box moved" : ", a wrapper moved"));
  }
}

/** The views a list of static rows holds, each with a button around a hidden label or without one. */
size_t labelled(int rows, bool label) {
  at = std::to_string(rows) + " rows";
  Page page;
  const auto list = page.box(page.root, {{"height", "300px"}, {"overflow-y", "auto"}});
  for (int index = 0; index < rows; ++index) {
    const auto button = page.box(page.box(list, {{"height", "40px"}, {"background-color", "white"}}), {{"height", "20px"}, {"background-color", "blue"}});
    if (label) page.box(button, {{"position", "absolute"}, {"width", "1px"}, {"height", "1px"}, {"margin", "-1px"}, {"background-color", "red"}});
  }
  page.commit();
  page.shows(at);
  page.scroll(list, page.reach(list) / 2);
  page.shows(at + ", scrolled to the middle");
  return java.views.size();
}

/** An element in a section far below holds a bar fixed to the screen and three colored boxes, and the page is scrolled to it. */
void footed() {
  at = "a section beside its fixed bar";
  Page page;
  const auto list = page.box(page.root, {{"height", "300px"}, {"overflow-y", "auto"}});
  page.box(list, {{"height", "3000px"}});
  const auto section = page.box(page.box(list, {}), {});
  const Style row{{"height", "40px"}, {"background-color", "red"}};
  std::vector<peach_node> rows{page.box(section, row), page.box(page.box(section, {}), row)};
  page.box(section, {{"position", "fixed"}, {"bottom", "20px"}, {"width", "320px"}, {"height", "48px"}, {"background-color", "blue"}});
  rows.push_back(page.box(section, row));
  page.commit();
  page.shows(at);
  page.scroll(list, page.reach(list));
  page.shows(at + ", scrolled to");
  std::printf("%s, scrolled to: %td of 3 boxes have a view\n", "a section beside its fixed bar",
      std::ranges::count_if(rows, [](peach_node box) { return java.views.contains(jlong(box)); }));
}
}

/** What a frame costs with 400 labelled rows while a box moves, in their list or above it. */
void moving(bool inside) {
  at = "a box that moves";
  Page page;
  const auto above = page.box(page.root, {{"height", "40px"}});
  const auto list = page.box(page.root, {{"height", "300px"}, {"overflow-y", "auto"}});
  const auto mover = page.box(inside ? list : above, {{"width", "40px"}, {"height", "40px"}, {"background-color", "blue"}});
  for (int index = 0; index < 400; ++index)
    page.box(page.box(page.box(list, {{"height", "40px"}}), {{"height", "20px"}, {"background-color", "blue"}}),
        {{"position", "absolute"}, {"width", "1px"}, {"height", "1px"}, {"background-color", "red"}});
  page.commit();
  page.shows(at);
  std::vector<double> took;
  const long sentBefore = sent;
  for (int step = 1; step <= 600; ++step) {
    page.begin();
    page.style(mover, {{"width", "40px"}, {"height", "40px"}, {"background-color", "blue"}, {"transform", "translateX(" + std::to_string(step % 200) + "px)"}});
    page.commit();
    const auto began = std::chrono::steady_clock::now();
    page.frame();
    took.push_back(std::chrono::duration<double, std::micro>(std::chrono::steady_clock::now() - began).count());
  }
  // the fastest tenth, which nothing beside it held up
  std::ranges::sort(took);
  std::printf("a box moves %s 400 labelled rows: %.1f us and %.1f nodes a frame\n", inside ? "among" : "above",
      took[took.size() / 10], double(sent - sentBefore) / 600);
}

/** What a frame costs as 1,000 rows scroll by a row a frame, each with a hidden label, with a badge that is positioned in its row, or without either. */
void scrolled(bool label, bool badge = false) {
  at = "rows that scroll";
  Page page;
  const auto list = page.box(page.root, {{"height", "300px"}, {"overflow-y", "auto"}});
  for (int index = 0; index < 1000; ++index) {
    const auto row = page.box(list, {{"height", "40px"}, {"position", badge ? "relative" : "static"}});
    const auto button = page.box(row, {{"height", "20px"}, {"background-color", "blue"}});
    if (label) page.box(button, {{"position", "absolute"}, {"width", "1px"}, {"height", "1px"}, {"background-color", "red"}});
    if (badge) page.box(row, {{"position", "absolute"}, {"top", "4px"}, {"right", "4px"}, {"width", "12px"}, {"height", "12px"}, {"background-color", "red"}});
  }
  page.commit();
  page.shows(at);
  std::vector<double> took;
  for (int step = 1; step <= 600; ++step) {
    page.scroll(list, step * 40);
    const auto began = std::chrono::steady_clock::now();
    page.frame();
    took.push_back(std::chrono::duration<double, std::micro>(std::chrono::steady_clock::now() - began).count());
  }
  std::ranges::sort(took);
  std::printf("1000 rows scroll, %s: %.1f us a frame\n", label ? "each with a hidden label" : badge ? "each with a badge" : "without labels", took[took.size() / 10]);
}

/** What a frame costs beside 400 rows, each with a hidden label or without one, as one more, with a label or not, comes or goes in it, in their list or above it. */
void changed(bool label, bool inside, bool own) {
  at = "a row that comes and goes";
  Page page;
  const auto above = page.box(page.root, {{"height", "40px"}});
  const auto list = page.box(page.root, {{"height", "300px"}, {"overflow-y", "auto"}});
  const auto row = [&](peach_node parent, bool labelled) {
    const auto made = page.box(parent, {{"height", "40px"}});
    const auto button = page.box(made, {{"height", "20px"}, {"background-color", "blue"}});
    if (labelled) page.box(button, {{"position", "absolute"}, {"width", "1px"}, {"height", "1px"}, {"background-color", "red"}});
    return made;
  };
  const auto more = inside ? list : above;
  for (int index = 0; index < 400; ++index) row(list, label);
  page.commit();
  page.shows(at);
  std::vector<double> took;
  peach_node last = 0;
  for (int step = 1; step <= 600; ++step) {
    page.begin();
    if (last) page.remove(std::exchange(last, 0)); else last = row(more, own);
    page.commit();
    const auto began = std::chrono::steady_clock::now();
    page.frame();
    took.push_back(std::chrono::duration<double, std::micro>(std::chrono::steady_clock::now() - began).count());
  }
  std::ranges::sort(took);
  std::printf("a %s row comes or goes %s 400 rows, %s: %.1f us a frame\n", own ? "labelled" : "plain", inside ? "among" : "above",
      label ? "each with a hidden label" : "without labels", took[took.size() / 10]);
}

/** What it costs as 5,000 rows leave a page at once, each with a hidden label or without one. */
void left(bool label) {
  at = "rows that leave";
  std::vector<double> took;
  for (int turn = 0; turn < 5; ++turn) {
    Page page;
    const auto list = page.box(page.root, {{"height", "300px"}, {"overflow-y", "auto"}});
    const auto all = page.box(list, {});
    for (int index = 0; index < 5000; ++index) {
      const auto button = page.box(page.box(all, {{"height", "40px"}}), {{"height", "20px"}, {"background-color", "blue"}});
      if (label) page.box(button, {{"position", "absolute"}, {"width", "1px"}, {"height", "1px"}, {"background-color", "red"}});
    }
    page.commit();
    for (int frame = 0; frame < 3 || page.waits(); ++frame) page.frame();
    page.begin();
    page.remove(all);
    const auto began = std::chrono::steady_clock::now();
    page.commit();
    page.frame();
    took.push_back(std::chrono::duration<double, std::micro>(std::chrono::steady_clock::now() - began).count());
  }
  std::printf("5000 rows leave at once, %s: %.1f us\n", label ? "each with a hidden label" : "without labels", std::ranges::min(took));
}

/** A box taller than the window holds a label painted past the page's scroller, and comes up until the label is in sight. */
void carried(bool host, bool inner, bool shifted) {
  at = "a label carried by a tall box";
  Page page;
  const auto list = page.box(page.root, {{"height", "300px"}, {"overflow-y", "auto"}});
  page.box(list, {{"height", "6000px"}});
  const auto style = [&](const std::string& to) {
    const std::string top = shifted ? "0px" : to;
    Style of{{"position", "absolute"}, {"top", top}, {"left", "0px"}, {"width", "200px"}, {"height", "4000px"}};
    if (host) of.emplace_back("opacity", "0.9");
    if (shifted) of.emplace_back("transform", "translateY(" + to + ")");
    return of;
  };
  const auto tall = page.box(list, style("0px"));
  const auto around = inner ? page.box(tall, {{"height", "3800px"}, {"overflow-y", "auto"}}) : tall;
  page.box(around, {{"height", "3000px"}});
  page.box(page.box(around, {{"height", "0px"}}), {{"position", "absolute"}, {"width", "40px"}, {"height", "20px"}, {"background-color", "red"}});
  page.commit();
  page.shows(at);
  for (const char* top : {"-2900px", "0px", "-2900px"}) {
    page.begin();
    page.style(tall, style(top));
    page.commit();
    page.shows(at + ", moved to " + top);
  }
}

int main() {
  // what the frames cost, alone
  if (const char* only = std::getenv("COST_OF")) {
    const std::string_view page = only;
    if (page == "plain") scrolled(false);
    else if (page == "labelled") scrolled(true);
    else if (page == "badged") scrolled(false, true);
    else if (page == "among-plain") changed(false, true, false);
    else if (page == "among-labelled") changed(true, true, true);
    else if (page == "above-labelled") changed(true, false, true);
    else if (page == "above") changed(true, false, false);
    else if (page == "left-plain") left(false);
    else if (page == "left-labelled") left(true);
    return 0;
  }
  if (std::getenv("COST")) return moving(false), moving(true), scrolled(false), scrolled(true), changed(false, true, false), changed(true, true, true), changed(true, false, true), changed(true, false, false), left(false), left(true), 0;
  // one random page alone, PLAIN for one without a positioned box
  if (const char* seed = std::getenv("SEED")) return random(uint32_t(std::atoi(seed)), std::getenv("PLAIN")), broken;
  for (const bool host : {false, true}) for (const bool inner : {false, true})
    for (const bool shifted : {false, true}) carried(host, inner, shifted);
  std::printf("a label carried by a tall box: missed %d times, kept far %d times\n", missing, kept);
  missing = kept = 0;
  footed();
  moving(false);
  moving(true);
  scrolled(false);
  scrolled(true);
  changed(false, true, false);
  changed(true, true, true);
  changed(true, false, true);
  changed(true, false, false);
  left(false);
  left(true);
  for (const int rows : {120, 1000})
    std::printf("%d rows hold %zu views, and %zu with a hidden label in each\n", rows, labelled(rows, false), labelled(rows, true));
  missing = kept = 0;
  int pagesMissing = 0, pagesKept = 0;
  for (uint32_t seed = 1; seed <= 300; ++seed) {
    const int missed = missing, held = kept;
    random(seed);
    pagesMissing += missing > missed;
    pagesKept += kept > held;
  }
  std::printf("300 random pages, 40 changes each: %d pages miss a box in sight, %d keep a far element\n", pagesMissing, pagesKept);
  std::printf("  in %ld frames, %ld nodes sent, %ld views held\n", frames, sent, held);
  frames = sent = held = 0;
  stands = 14695981039346656037ull;
  for (uint32_t seed = 1; seed <= 300; ++seed) random(seed, true);
  std::printf("300 random pages without such a box: %ld frames, %ld nodes sent, %ld views held, the same views where %016llx\n",
      frames, sent, held, (unsigned long long)stands);
  std::printf(broken ? "failed\n" : "passed\n");
  return broken;
}
