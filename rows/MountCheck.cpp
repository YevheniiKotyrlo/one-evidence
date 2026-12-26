// Drives One's own PeachMount.publish over One's own core, built for the desktop, with a Java that holds views as
// PeachMount.java does. It stands in for closure/host.cpp in a scratch tree, where read.cpp counts the nodes
// it reads and the core keeps the mount's changes, which it does for Android alone.
#include "../android/PeachMount.cpp"

#include "peach_core_closure.h"
#include <cstdarg>
#include <cstdio>
#include <cstdlib>
#include <initializer_list>
#include <map>
#include <memory>
#include <random>
#include <set>
#include <source_location>
#include <string>
#include <string_view>

extern int peachMountReads;
#if !defined(PEACH_CORE_GPU)
extern "C" int peach_frame_graphite_submit() { return 0; }
extern "C" int peach_frame_graphite_outstanding() { return 0; }
#endif
extern "C" int AndroidBitmap_getInfo(JNIEnv*, jobject, AndroidBitmapInfo*) { return -1; }
extern "C" int AndroidBitmap_lockPixels(JNIEnv*, jobject, void**) { return -1; }
extern "C" int AndroidBitmap_unlockPixels(JNIEnv*, jobject) { return -1; }
uint64_t peach_core_impl::painterAndroidTextRevision(peach_core*, peach_node) { return 0; }

namespace {
int failures = 0;
std::string at;
void expect(bool value, const std::string& what, std::source_location where = std::source_location::current()) {
  if (value) return;
  if (++failures <= 20) std::printf("FAILED line %u, %s: %s\n", where.line(), at.c_str(), what.c_str());
}
std::string named(jlong handle) { return std::to_string(uint32_t(handle)); }

struct Longs : _jlongArray { std::vector<jlong> values; };
struct Floats : _jfloatArray {};
constexpr char kNode[] = "JJIZIIIDDDDFIIFIZIZZDDDD[JDDDDJ[FFIIZZDDI";
// where the arguments a check reads stand, the arrays left out
enum { kX = 7, kY, kWidth, kHeight, kBackground = 12 };

struct Java {
  struct View { jlong parent; std::vector<double> given; bool retired = false; bool hidden = false; };
  std::map<jlong, View> views;
  std::map<jlong, std::vector<jlong>> containers;
  Longs state;
  std::vector<jlong> stale;
  bool valid = false, partial = false, needsFull = false;
  int sent = 0;
  Java() { state.values.assign(8, 0); }

  void detach(jlong handle) {
    const auto found = views.find(handle);
    if (found == views.end()) return;
    std::erase(containers[found->second.parent], handle);
  }
  void node(va_list args) {
    std::vector<double> given;
    const auto handle = va_arg(args, jlong), parent = va_arg(args, jlong);
    given = {0, 0};
    for (const char* type = kNode + 2; *type; ++type) {
      if (*type == '[') va_arg(args, void*);
      else if (*type == 'J') given.push_back(double(va_arg(args, jlong)));
      else if (*type == 'D' || *type == 'F') given.push_back(va_arg(args, double));
      else given.push_back(va_arg(args, int));
    }
    if (partial && needsFull) return;
    ++sent;
    if (parent && !views.contains(parent)) {
      expect(false, named(handle) + " is sent under " + named(parent) + ", which has no view");
      return;
    }
    const auto index = size_t(given.back());
    auto& container = containers[parent];
    const bool held = views.contains(handle);
    if (!held || views[handle].parent != parent || index >= container.size() || container[index] != handle) {
      if (held) detach(handle);
      expect(index <= container.size(), named(handle) + " goes to " + std::to_string(index) + " of " + std::to_string(container.size()));
      container.insert(container.begin() + std::min(index, container.size()), handle);
    }
    views[handle] = {parent, given, false, given[given.size() - 4] != 0};
  }
  void removed(const Longs& handles) {
    for (const auto handle : handles.values) {
      stale.push_back(handle);
      if (const auto found = views.find(handle); found != views.end() && !found->second.retired) needsFull = true;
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
    else { auto* handles = static_cast<Longs*>(va_arg(args, jlongArray)); java.removed(*handles); delete handles; }
  };
  return jni;
}();

struct Page {
  using Style = std::vector<std::pair<std::string, std::string>>;
  peach_core* core = nullptr;
  peach_surface surface{};
  peach_txn* txn = nullptr;
  peach_node root = 0;
  jlong published = 0;
  JNIEnv env;
  std::vector<jlong> retired;
  // what java registers, sent when it changes, and what it was told to touch
  Longs pinned, directParents;
  bool pinsChanged = true;
  std::vector<jlong> touched;
  int reads = 0;

  static void ok(peach_status status, std::source_location where = std::source_location::current()) {
    if (status == PEACH_OK) return;
    std::printf("%s: the core answers %d at line %u\n", at.c_str(), int(status), where.line());
    std::exit(1);
  }
  Page() {
    java = Java();
    env.functions = &kJni;
    ok(peach_core_create(nullptr, &core));
    peach_device device{};
    device.width = 320; device.height = 640; device.scale = 1;
    device.personality = PEACH_PERSONALITY_ANDROID;
    ok(peach_surface_create(core, &device, &surface));
    published = Java_dev_peach_core_PeachMount_createPublished(&env, nullptr);
    begin();
    root = box(0, {{"width", "320px"}});
    ok(peach_surface_set_root(core, surface, root));
  }
  ~Page() { Java_dev_peach_core_PeachMount_releasePublished(&env, nullptr, published); peach_core_destroy(core); }

  void begin() { ok(peach_txn_begin(core, surface, &txn)); }
  void commit() { ok(peach_txn_commit(txn)); txn = nullptr; }
  void style(peach_node node, const Style& declarations) {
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
    ok(peach_txn_css_element(txn, node, record.data(), record.size()));
  }
  peach_node box(peach_node parent, const Style& declarations, peach_node before = PEACH_NODE_NONE) {
    peach_node node;
    ok(peach_txn_create(txn, PEACH_NODE_BOX, &node));
    if (parent) ok(peach_txn_insert(txn, parent, node, before));
    style(node, declarations);
    return node;
  }
  peach_node leaf(peach_node parent, peach_node before = PEACH_NODE_NONE) {
    return box(parent, {{"height", "10px"}, {"background-color", "red"}}, before);
  }
  int slot(peach_node node) const { return peach_core_impl::slotOf(core, node); }
  std::vector<peach_node> children(peach_node node) const {
    std::vector<peach_node> out;
    if (slot(node) < 0) return out;
    for (int child = core->table->integers(slot(node))[peach_scene::kFirstChild]; child >= 0;
         child = core->table->integers(child)[peach_scene::kNextSibling]) out.push_back(core->table->handle(child));
    return out;
  }
  void remove(peach_node node) {
    ok(peach_txn_remove(txn, node));
    release(node);
  }
  void release(peach_node node) {
    for (const auto child : children(node)) release(child);
    retired.push_back(jlong(node));
    ok(peach_txn_release(txn, node));
  }
  jint send(bool full) {
    Longs forced;
    forced.values = std::exchange(touched, {});
    const bool changed = !forced.values.empty(), pins = std::exchange(pinsChanged, false);
    java.partial = !full;
    java.needsFull = false;
    java.stale.clear();
    return Java_dev_peach_core_PeachMount_publish(&env, nullptr, reinterpret_cast<jlong>(core), jint(surface), JNI_FALSE,
        &java.state, !full, changed, full ? nullptr : &forced, pins ? &pinned : nullptr, pins ? &directParents : nullptr,
        JNI_FALSE, published);
  }
  // PeachMount.update, up to the views themselves; a full pass sends every node
  void publish(bool full = false) {
    for (const auto handle : retired) if (java.views.contains(handle)) java.views[handle].retired = true;
    for (const auto handle : std::exchange(retired, {})) java.detach(handle);
    peachMountReads = java.sent = 0;
    full |= !java.valid;
    java.valid = true;
    auto status = send(full);
    expect(status == PEACH_OK || status == kMountPartial || status == kMountUnchanged, "publish answers " + std::to_string(status));
    if (status == kMountPartial && java.needsFull) {
      ++fulls;
      status = send(true);
    }
    reads = peachMountReads;
    if (status == PEACH_OK) {
      java.stale.clear();
      std::set<jlong> stands;
      walk(slot(root), [&](int at) {
        if (!displays(at, PEACH_ENUM_display_contents)) stands.insert(jlong(core->table->handle(at)));
      });
      for (const auto& [handle, view] : java.views) if (!stands.contains(handle)) java.stale.push_back(handle);
    }
    for (const auto handle : java.stale) { java.detach(handle); java.views.erase(handle); java.containers.erase(handle); }
  }
  template <typename Visit> void walk(int from, const Visit& visit) const {
    visit(from);
    for (int child = core->table->integers(from)[peach_scene::kFirstChild]; child >= 0;
         child = core->table->integers(child)[peach_scene::kNextSibling]) walk(child, visit);
  }
  bool displays(int at, uint32_t value) const {
    const auto& layout = core->cold[at].layout();
    return layout.unit[peach_core_style::k_display] && layout.value[peach_core_style::k_display] == value;
  }

  // what java holds against the tree itself: each view in its host, at its place, in the tree's order
  bool wrongOrder = false;
  void check(bool order = true) {
    std::map<jlong, std::vector<jlong>> containers;
    std::set<jlong> held;
    size_t read = 1;
    const auto stands = [&](auto&& self, int at, jlong host, double x, double y, bool hidden) -> void {
      const auto handle = jlong(core->table->handle(at));
      const auto descend = [&](jlong inside, double left, double top, bool hides) {
        std::vector<int> siblings;
        for (int child = core->table->integers(at)[peach_scene::kFirstChild]; child >= 0;
             child = core->table->integers(child)[peach_scene::kNextSibling]) siblings.push_back(child);
        std::stable_sort(siblings.begin(), siblings.end(), [&](int a, int b) {
          return core->table->doubles(a)[peach_scene::kZIndex] < core->table->doubles(b)[peach_scene::kZIndex]; });
        for (const int child : siblings) self(self, child, inside, left, top, hides);
      };
      if (displays(at, PEACH_ENUM_display_contents)) {
        expect(!java.views.contains(handle), named(handle) + " shows its contents alone and has a view");
        return descend(host, x, y, hidden);
      }
      ++read;
      const auto* d = core->table->doubles(at);
      const bool presented = core->table->integers(at)[peach_scene::kFlags] & peach_scene::kPresentedBox;
      const double left = x + d[presented ? peach_scene::kPresentedX : peach_scene::kX];
      const double top = y + d[presented ? peach_scene::kPresentedY : peach_scene::kY];
      const bool none = hidden || core->cold[at].hiddenByParent || displays(at, PEACH_ENUM_display_none);
      const auto found = java.views.find(handle);
      if (found == java.views.end()) {
        expect(!(core->table->integers(at)[peach_scene::kPaintBits] & peach_scene::kPaintFill), named(handle) + " has a color and no view");
        return descend(host, left, top, none);
      }
      held.insert(handle);
      containers[host].push_back(handle);
      const auto& view = found->second;
      expect(view.parent == host, named(handle) + " stands in " + named(view.parent) + ", not in " + named(host));
      const auto near = [&](int field, double value) { return std::abs(view.given[field] - value) < 1e-6; };
      expect(near(kX, left) && near(kY, top) && near(kWidth, d[peach_scene::kWidth]) && near(kHeight, d[peach_scene::kHeight]),
          named(handle) + " is at " + std::to_string(view.given[kX]) + ", " + std::to_string(view.given[kY]) + ", not at " +
          std::to_string(left) + ", " + std::to_string(top));
      expect(view.hidden == none, named(handle) + (none ? " is shown" : " is hidden"));
      descend(handle, 0, 0, false);
    };
    stands(stands, slot(root), 0, 0, 0, false);
    for (const auto& [handle, view] : java.views) expect(held.contains(handle), named(handle) + " left the page and keeps its view");
    wrongOrder = false;
    for (const auto& [handle, views] : java.containers) if (!views.empty() && views != containers[handle]) wrongOrder = true;
    if (order) expect(!wrongOrder, "the views stand in another order than the page's");
    const auto kept = reinterpret_cast<Published*>(published)->nodes.size();
    if (order) expect(kept == read, "it keeps " + std::to_string(kept) + " nodes where the page has " + std::to_string(read));
  }
  void shows(const std::string& what, bool order = true) { at = what; publish(); check(order); }
  int fulls = 0;
};

// a row: a transparent box around a leaf and another box with two leaves
peach_node row(Page& page, peach_node list, peach_node before = PEACH_NODE_NONE) {
  const auto box = page.box(list, {}, before);
  page.leaf(box);
  const auto inside = page.box(box, {});
  page.leaf(inside);
  page.leaf(inside);
  return box;
}

void rows() {
  Page page;
  const auto list = page.box(page.root, {{"height", "4000px"}, {"background-color", "white"}});
  std::vector<peach_node> made;
  for (int index = 0; index < 50; ++index) made.push_back(row(page, list));
  page.commit();
  page.shows("a list of 50 rows");
  page.begin();
  made.push_back(row(page, list));
  page.commit();
  page.shows("a row mounts at the end");
  std::printf("a row of 5 nodes mounts at the end of 50 others: %d nodes read, %d sent\n", page.reads, java.sent);
  // the page, the list and the row
  expect(page.reads <= 7, std::to_string(page.reads) + " nodes are read for a row of 5");
  page.begin();
  page.remove(made.back());
  made.pop_back();
  page.commit();
  page.shows("the last row goes");
  std::printf("the last row goes: %d nodes read, %d sent\n", page.reads, java.sent);
  expect(page.reads <= 2, std::to_string(page.reads) + " nodes are read for a row that goes");
  page.begin();
  page.style(page.children(made[20])[0], {{"height", "10px"}, {"background-color", "blue"}});
  page.commit();
  page.shows("a leaf turns blue");
  std::printf("a leaf of a row turns blue: %d nodes read, %d sent\n", page.reads, java.sent);
  expect(page.reads <= 4 && java.sent == 1, "a leaf that turns blue is not read alone");
  page.begin();
  page.style(list, {{"background-color", "white"}});
  page.commit();
  page.shows("the list is as high as its rows");
  page.begin();
  made.push_back(row(page, list));
  page.commit();
  page.shows("a row mounts at its end");
  std::printf("a row mounts and the list grows with it: %d nodes read, %d sent\n", page.reads, java.sent);
  // each row's box is asked where it stands, and nothing in it
  expect(page.reads <= 2 + int(made.size()) + 4, std::to_string(page.reads) + " nodes are read for a row the list grows with");
  page.begin();
  page.remove(made[10]);
  made.erase(made.begin() + 10);
  page.commit();
  page.shows("a row between others goes, the ones after it move up");
  page.begin();
  row(page, list, made[5]);
  page.commit();
  page.shows("a row mounts between others");
  page.begin();
  page.style(made[7], {{"background-color", "yellow"}});
  page.commit();
  page.shows("a row's box takes a color");
  page.begin();
  page.style(made[7], {});
  page.commit();
  page.shows("a row's box loses its color");
  page.begin();
  page.style(made[8], {{"margin-left", "8px"}});
  page.commit();
  page.shows("a row's box moves with what is in it");
  page.begin();
  page.style(made[9], {{"display", "none"}});
  page.commit();
  page.shows("a row's box is not displayed");
  page.begin();
  page.style(made[9], {});
  page.style(made[11], {{"display", "contents"}});
  page.commit();
  page.shows("it is again, and another shows its contents alone");
  page.begin();
  page.style(made[11], {});
  page.commit();
  page.shows("that one is a box again");
  // java registers a node, as for an effect or a menu, and tells of it by touching it
  const auto inside = page.children(made[12])[1];
  page.pinned.values = {jlong(inside)};
  page.touched = {jlong(inside)};
  page.pinsChanged = true;
  page.shows("a box in a row's box is pinned");
  expect(java.views.contains(jlong(inside)) && java.views.contains(jlong(made[12])), "a pinned box has no view");
  page.directParents.values = {jlong(made[13])};
  page.touched = {jlong(made[13])};
  page.pinsChanged = true;
  page.shows("java places the children of a row's box itself");
  expect(java.views.contains(jlong(page.children(made[13])[1])), "a box whose parent java places children in has no view");
  page.begin();
  page.remove(list);
  page.commit();
  page.shows("the list goes with its rows");
}

// commits drawn from a seed. after nodes changed places java's order is only counted, and a full pass sets it right
int random(uint32_t seed) {
  std::mt19937 dice(seed);
  const auto roll = [&](int sides) { return int(dice() % uint32_t(sides)); };
  Page page;
  std::set<peach_node> boxes{page.root}, leaves;
  int misplaced = 0;
  const auto any = [&](const std::set<peach_node>& of) { return *std::next(of.begin(), roll(int(of.size()))); };
  const auto before = [&](peach_node parent) {
    const auto children = page.children(parent);
    const int index = roll(int(children.size()) + 1);
    return index == int(children.size()) ? peach_node(PEACH_NODE_NONE) : children[index];
  };
  const auto grow = [&](int count) {
    for (int index = 0; index < count; ++index) {
      const auto parent = any(boxes), next = before(parent);
      if (roll(2)) boxes.insert(page.box(parent, {}, next));
      else leaves.insert(page.leaf(parent, next));
    }
  };
  const Page::Style looks[] = {{}, {}, {{"background-color", "white"}}, {{"padding-top", "3px"}}, {{"display", "none"}},
      {{"display", "contents"}}, {{"opacity", "0.5"}}};
  grow(40);
  page.commit();
  page.shows("seed " + std::to_string(seed) + ", mounted");
  for (int step = 0; step < 60; ++step) {
    const std::string name = "seed " + std::to_string(seed) + ", step " + std::to_string(step);
    bool moves = false;
    page.begin();
    switch (roll(5)) {
      case 0: grow(1 + roll(4)); break;
      case 1: {
        const auto node = any(roll(2) && !leaves.empty() ? leaves : boxes);
        if (node == page.root) break;
        page.walk(page.slot(node), [&](int at) { const auto gone = page.core->table->handle(at); boxes.erase(gone); leaves.erase(gone); });
        page.remove(node);
        break;
      }
      case 2: {
        const auto node = any(boxes);
        if (node != page.root) page.style(node, looks[roll(7)]);
        break;
      }
      case 3:
        if (!leaves.empty()) page.style(any(leaves), {{"height", std::to_string(5 + roll(9)) + "px"}, {"background-color", "blue"}});
        break;
      default: {
        const auto node = any(boxes), parent = any(boxes);
        bool inside = false;
        page.walk(page.slot(node), [&](int at) { inside |= page.core->table->handle(at) == parent; });
        if (node == page.root || inside) break;
        const auto next = before(parent);
        if (next == node) break;
        Page::ok(peach_txn_insert(page.txn, parent, node, next));
        moves = true;
      }
    }
    page.commit();
    page.shows(name + (moves ? ", a box moves" : ""), !moves);
    if (moves) {
      misplaced += page.wrongOrder;
      at = name + ", sent whole";
      page.publish(true);
      page.check();
    }
  }
  return misplaced;
}
}

int main() {
  rows();
  int misplaced = 0;
  for (uint32_t seed = 1; seed <= 200; ++seed) misplaced += random(seed);
  std::printf("200 pages of 60 commits each: %d commits that move a box leave java another order\n", misplaced);
  std::printf(failures ? "%d checks failed\n" : "passed\n", failures);
  return failures != 0;
}
