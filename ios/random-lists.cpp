// Plays random lists over One's core, built for the desktop: rows with fields, controls, spinners, parts that draw anywhere
// and plain boxes, scrolled, changed, hidden, disabled and focused, and read as the iOS host reads the core, by its layers.
// Each list is played three times by the same steps: with its framed parts
// as plain boxes, with each part as One 3.26.4 has it, one that can draw anywhere, and with the framed ones told as framed.
// The first two print a line a page, which has to be the same with the core of main and with the change's. The third, of the
// change's core alone, has to mount what the first does, the focused control, the ones that tab reaches next by the page's
// own order, and the boxes around them, each box where it stood, with one frame asked for at most as the focus moves.
// `cost <still | styled | grown>` changes nothing, a box's style or the end of a list of 400 rows 300 times, with somebody in
// the field above it and the next controls below it, for cost.sh to count what each read of the core takes. `cost idle` and
// `cost restyled` are the first two with nobody in the field, for what each commit takes.
// `trace <page>` says of each step of one list what has the focus, what holds each control and where the core has others.
// It stands in for closure/host.cpp: controls-check.sh puts it there, builds it and runs it.
#include "peach_core_closure.h"
#include "peach_core_closure_fields.h"
#include "../input/surface.h"
#include "../core/core.h"
#include "../core/css.h"
#include "../mount/stream.h"
#include "../peach_core_layers.h"
#include "../peach_core_mount.h"
#include "../peach_core_css.h"
#include "../../native/composite/layer_tree.h"
#include "../../native/core/peach_core_scroll.h"
#include <algorithm>
#include <array>
#include <cstdio>
#include <cstdlib>
#include <map>
#include <random>
#include <ranges>
#include <set>
#include <string>
#include <string_view>
#include <vector>

#if !defined(PEACH_CORE_GPU)
extern "C" int peach_frame_graphite_submit() { return 0; }
extern "C" int peach_frame_graphite_outstanding() { return 0; }
#endif

namespace {
using Style = std::vector<std::pair<std::string, std::string>>;
enum class Kind { plain, field, control, spinner, anywhere };
enum class Told { plain, parts, framed };

void ok(peach_status status, int line) {
  if (status == PEACH_OK) return;
  std::printf("the core answers %d at line %d\n", int(status), line);
  std::exit(2);
}

template <class Fact>
constexpr bool tellsFramed = requires { Fact::framed; };
template <class Fact>
void tell(peach_core* core, peach_node node, Kind kind, Told told) {
  if (kind == Kind::plain || (told == Told::plain && kind != Kind::anywhere)) return;
  peach_core_impl::layersSetPlatformFact(core, node, Fact::attachment, true);
  if (told != Told::framed || kind == Kind::anywhere) return;
  if constexpr (tellsFramed<Fact>) {
    peach_core_impl::layersSetPlatformFact(core, node, Fact::framed, true);
    if (kind == Kind::field) peach_core_impl::layersSetPlatformFact(core, node, Fact::field, true);
    if (kind == Kind::control) peach_core_impl::layersSetPlatformFact(core, node, Fact::control, true);
  }
}

struct Part { int box; Kind kind; bool tabbable; std::vector<int> around; };
struct Box { peach_node node; std::string tag; Style style; bool displayed = true, visible = true, enabled = true; };
struct Row { int box; std::vector<int> boxes; std::vector<Part> parts; };

struct Page {
  Told told;
  long asked = 0;
  peach_core* core = nullptr;
  peach_surface surface{};
  peach_txn* txn = nullptr;
  double now = 0;
  int list = 0;
  std::vector<Box> boxes;
  std::vector<Row> rows;
  // the ids of the layers that the host holds
  std::set<uint32_t> layers;

  explicit Page(Told as) : told(as) {
    peach_host_services services{};
    services.user = &asked;
    services.request_frame = [](void* user, peach_surface) { ++*static_cast<long*>(user); };
    ok(peach_core_create(&services, &core), __LINE__);
    peach_device device{};
    device.personality = PEACH_PERSONALITY_IOS;
    device.width = 360; device.height = 640; device.scale = 1;
    ok(peach_surface_create(core, &device, &surface), __LINE__);
    ok(peach_scroll_host(core, surface, PEACH_SCROLL_HOST_PLATFORM), __LINE__);
    begin();
    const int root = box(-1, {{"display", "block"}, {"width", "360px"}, {"height", "640px"}});
    ok(peach_surface_set_root(core, surface, boxes[root].node), __LINE__);
    list = box(root, {{"display", "block"}, {"height", "600px"}, {"overflow-y", "auto"}});
  }
  ~Page() { peach_core_destroy(core); }
  void begin() { ok(peach_txn_begin(core, surface, &txn), __LINE__); }
  void commit() { ok(peach_txn_commit(txn), __LINE__); }
  // writes a box as it is now
  void write(int at) {
    const Box& box = boxes[at];
    Style declarations = box.style;
    if (!box.displayed) declarations.push_back({"display", "none"});
    if (!box.visible) declarations.push_back({"visibility", "hidden"});
    std::vector<uint8_t> record;
    const auto word = [&](uint32_t value) {
      const auto* bytes = reinterpret_cast<const uint8_t*>(&value);
      record.insert(record.end(), bytes, bytes + sizeof value);
    };
    const auto text = [&](std::string_view value) { word(value.size()); record.insert(record.end(), value.begin(), value.end()); };
    // tag, attributes and inline declarations
    word(1 | 8 | 16);
    text(box.tag);
    // a record without attributes leaves the ones that stand, so an enabled box names another
    word(1);
    text(box.enabled ? "type" : "disabled"); text("");
    word(declarations.size());
    for (const auto& [name, value] : declarations) { text(name); word(0); text(value); }
    ok(peach_txn_css_element(txn, box.node, record.data(), record.size()), __LINE__);
  }
  int box(int parent, const Style& declarations, int before = -1, std::string_view tag = "div") {
    peach_node node;
    ok(peach_txn_create(txn, PEACH_NODE_BOX, &node), __LINE__);
    if (parent >= 0) ok(peach_txn_insert(txn, boxes[parent].node, node, before < 0 ? PEACH_NODE_NONE : boxes[before].node), __LINE__);
    boxes.push_back({node, std::string(tag), declarations});
    write(int(boxes.size()) - 1);
    return int(boxes.size()) - 1;
  }
  void tabIndex(int box, int32_t index) {
    const peach_focus_record record{PEACH_FOCUS_FOCUSABLE, index};
    ok(peach_txn_set_focus(txn, boxes[box].node, &record), __LINE__);
  }
  void insert(std::mt19937& random, size_t at) {
    Row row;
    const auto height = [&] { return std::to_string(8 + random() % 60) + "px"; };
    row.box = box(list, {{"display", "block"}, {"height", std::to_string(20 + random() % 120) + "px"}}, at < rows.size() ? rows[at].box : -1);
    row.boxes.push_back(row.box);
    for (unsigned part = 0, parts = random() % 4; part < parts; ++part) {
      std::vector<int> around{row.box};
      for (unsigned depth = random() % 3; depth; --depth) {
        around.push_back(box(around.back(), {{"display", "block"}, {"height", height()}}));
        row.boxes.push_back(around.back());
      }
      static constexpr Kind kinds[]{Kind::plain, Kind::field, Kind::control, Kind::control, Kind::spinner, Kind::anywhere};
      const Kind kind = kinds[random() % 40 ? random() % 5 : 5];
      const int own = box(around.back(), {{"display", "block"}, {"height", height()}}, -1, "button");
      row.boxes.push_back(own);
      const bool tabbable = kind == Kind::field || kind == Kind::control || !(random() % 6);
      const bool passed = tabbable && !(random() % 5);
      if (tabbable) tabIndex(own, passed ? -1 : 0);
      row.parts.push_back({own, kind, tabbable && !passed, around});
    }
    rows.insert(rows.begin() + std::ptrdiff_t(at), row);
  }
  void tellPartsOf(const Row& row) {
    for (const auto& part : row.parts) tell<peach_core_impl::LayerPlatformFact>(core, boxes[part.box].node, part.kind, told);
  }
  peach_node focused() const { return peach_focus_current(core, surface, nullptr); }
  void read() {
    ok(peach_core_frame(core, surface, now += 16), __LINE__);
    ok(peach_layers_read(core, surface, [](void* user, const double* values, size_t count) {
      using Tree = peach_composite::LayerTree;
      auto& layers = *static_cast<std::set<uint32_t>*>(user);
      for (size_t at = 0; at < count; at += 1 + Tree::operands(values, at)) {
        if (values[at] == peach_composite::kOpCreate) layers.insert(uint32_t(values[at + 1]));
        if (values[at] == peach_composite::kOpDestroy) layers.erase(uint32_t(values[at + 1]));
      }
    }, &layers), __LINE__);
  }
  std::set<int> mounted() {
    read();
    std::set<int> found;
    for (const auto& row : rows) for (const int box : row.boxes) if (layers.contains(peach_layers_id(boxes[box].node))) found.insert(box);
    return found;
  }
  // what a scroll left as it was is read again where the list stands now
  std::set<int> mountedAnew() {
    { const peach_core_impl::SurfaceScope scope(core, surface); peach_core_impl::layersChanged(core, peach_core_impl::slotOf(core, boxes[list].node)); }
    return mounted();
  }
  // whether nothing hides a box of a row, by its parents in the core's tree. a box in a hidden one is hidden with it
  bool shown(const Row& row, int box) const {
    for (int at = peach_core_impl::slotOf(core, boxes[box].node); at != peach_core_impl::slotOf(core, boxes[list].node);
         at = core->table->integers(at)[peach_scene::kParent])
      for (const int each : row.boxes)
        if (!(boxes[each].displayed && boxes[each].visible) && peach_core_impl::slotOf(core, boxes[each].node) == at) return false;
    return true;
  }
  bool tabbable(const Part& part) const {
    return part.tabbable && boxes[part.box].visible && boxes[part.box].displayed && boxes[part.box].enabled &&
        std::ranges::all_of(part.around, [&](int box) { return boxes[box].displayed && boxes[box].visible; });
  }
  // whether a box of a row stands in another one of it
  bool holds(const Row& row, int box, int inner) const {
    const int outer = peach_core_impl::slotOf(core, boxes[box].node);
    for (int at = peach_core_impl::slotOf(core, boxes[inner].node); at != peach_core_impl::slotOf(core, boxes[row.box].node);) {
      at = core->table->integers(at)[peach_scene::kParent];
      if (at == outer) return true;
    }
    return false;
  }
  // the boxes that stand in the list's window or so many px past its edges: those that show, or all of them and the ones
  // around them, as a layer reaches as far as what stands out of its box
  std::set<int> within(double reach, bool showing) const {
    std::set<int> found;
    const auto values = [&](int box) { return core->table->doubles(peach_core_impl::slotOf(core, boxes[box].node)); };
    const double offset = values(list)[peach_scene::kScrollY];
    for (const auto& row : rows) for (const int box : row.boxes | std::views::reverse) {
      if (showing && !shown(row, box)) continue;
      double top = 0;
      for (int at = peach_core_impl::slotOf(core, boxes[box].node); at != peach_core_impl::slotOf(core, boxes[list].node);
           at = core->table->integers(at)[peach_scene::kParent])
        top += core->table->doubles(at)[peach_scene::kY];
      if (top - offset < 600 + reach && top + values(box)[peach_scene::kHeight] - offset > -reach) found.insert(box);
      else if (!showing && std::ranges::any_of(row.boxes, [&](int inner) { return found.contains(inner) && holds(row, box, inner); })) found.insert(box);
    }
    return found;
  }
  std::vector<double> places() const {
    std::vector<double> found;
    for (const auto& row : rows) for (const int box : row.boxes) {
      const double* at = core->table->doubles(peach_core_impl::slotOf(core, boxes[box].node));
      found.insert(found.end(), {at[peach_scene::kX], at[peach_scene::kY], at[peach_scene::kWidth], at[peach_scene::kHeight]});
    }
    return found;
  }
  // the focused control and the ones that tab reaches next, by the order of the page, with the boxes around them
  std::set<int> heldByFocus() const {
    std::vector<const Part*> stops;
    int at = -1;
    for (const auto& row : rows) for (const auto& part : row.parts) {
      if (boxes[part.box].node == focused()) at = int(stops.size());
      stops.push_back(&part);
    }
    std::set<int> held;
    const auto hold = [&](const Part& part) { held.insert(part.box); held.insert(part.around.begin(), part.around.end()); };
    if (at < 0) return held;
    if (stops[at]->kind != Kind::plain) hold(*stops[at]);
    const int count = int(stops.size());
    for (const Kind kind : {Kind::field, Kind::control})
      for (const int way : {1, count - 1})
        for (int step = 1; step < count; ++step)
          if (const auto& part = *stops[size_t(at + step * way) % count]; part.kind == kind && tabbable(part)) { hold(part); break; }
    return held;
  }
  bool holdsTabStops() const {
    for (const auto& row : rows) for (const auto& part : row.parts)
      if (part.kind == Kind::field || part.kind == Kind::control) return true;
    return false;
  }
};

// plays a step on a page and says whether it moved the focus
bool step(Page& page, std::mt19937& random) {
  const auto anyPart = [&]() -> Part* {
    std::vector<Part*> stops;
    for (auto& row : page.rows) for (auto& part : row.parts) if (part.kind != Kind::spinner) stops.push_back(&part);
    return stops.empty() ? nullptr : stops[random() % stops.size()];
  };
  switch (random() % 12) {
    case 0: case 1: case 2: {
      const auto* css = peach_core_impl::cssScrollFor(page.core, peach_core_impl::slotOf(page.core, page.boxes[page.list].node));
      const double reach = css ? std::max(0.0, css->content[1] - 600) : 0;
      ok(peach_scroll_report(page.core, page.surface, page.boxes[page.list].node, PEACH_SCROLL_MOVED, 0, reach * (random() % 101) / 100, 0, 0,
          page.now += 16, PEACH_SCROLL_USER), __LINE__);
      return false;
    }
    case 3: case 4: {
      const Part* part = anyPart();
      const auto before = page.focused();
      if (part && page.tabbable(*part))
        ok(peach_focus_set(page.core, page.surface, page.boxes[part->box].node, PEACH_FOCUS_ORIGIN_NATIVE, nullptr), __LINE__);
      return page.focused() != before;
    }
    case 5: {
      page.begin();
      const size_t at = random() % (page.rows.size() + 1);
      page.insert(random, at);
      page.commit();
      page.tellPartsOf(page.rows[at]);
      return false;
    }
    case 6: {
      if (page.rows.size() < 4) return false;
      const auto before = page.focused();
      const size_t at = random() % page.rows.size();
      page.begin();
      ok(peach_txn_remove(page.txn, page.boxes[page.rows[at].box].node), __LINE__);
      for (auto box = page.rows[at].boxes.rbegin(); box != page.rows[at].boxes.rend(); ++box) ok(peach_txn_release(page.txn, page.boxes[*box].node), __LINE__);
      page.commit();
      page.rows.erase(page.rows.begin() + std::ptrdiff_t(at));
      return page.focused() != before;
    }
    case 7: {
      Part* part = anyPart();
      if (!part || page.boxes[part->box].node == page.focused()) return false;
      page.begin();
      page.tabIndex(part->box, part->tabbable ? -1 : 0);
      page.commit();
      part->tabbable = !part->tabbable;
      return false;
    }
    case 8: {
      const auto& row = page.rows[random() % page.rows.size()];
      page.boxes[row.box].style = {{"display", "block"}, {"height", std::to_string(20 + random() % 120) + "px"}};
      page.begin();
      page.write(row.box);
      page.commit();
      return false;
    }
    // a control, or a box around it, comes to be hidden or disabled, or is no longer
    default: {
      const Part* part = anyPart();
      if (!part) return false;
      const auto before = page.focused();
      const size_t depth = random() % (part->around.size() + 1);
      const int at = depth ? part->around[depth - 1] : part->box;
      Box& box = page.boxes[at];
      bool& kept = random() % 3 == 0 ? box.displayed : depth || random() % 2 ? box.visible : box.enabled;
      kept = !kept;
      // sometimes while nothing has the focus, which then comes back before the core is read
      const bool away = before && random() % 4 == 0;
      if (away) ok(peach_focus_set(page.core, page.surface, PEACH_NODE_NONE, PEACH_FOCUS_ORIGIN_NATIVE, nullptr), __LINE__);
      page.begin();
      page.write(at);
      page.commit();
      if (away && peach_focus_tabbable(page.core, before))
        ok(peach_focus_set(page.core, page.surface, before, PEACH_FOCUS_ORIGIN_NATIVE, nullptr), __LINE__);
      return away || page.focused() != before;
    }
  }
}

struct Digest {
  uint64_t value = 14695981039346656037ull;
  void add(const void* data, size_t size) {
    for (size_t at = 0; at < size; ++at) value = (value ^ static_cast<const uint8_t*>(data)[at]) * 1099511628211ull;
  }
  template <class Values> void all(const Values& values) { for (const auto each : values) add(&each, sizeof each); }
};
}  // namespace

// how far past the edge the iOS host makes a layer and how far it takes it off again, in its own list of 600 px
constexpr double kLeaves = 1.5 * 600;

struct Look { std::set<int> mounted, held, missed, near; std::vector<double> places; long asked; bool mayAsk; };

// a process holds one core at a time, so each play is looked at whole before the next
std::vector<Look> play(Told told, int seed, int steps, Digest& digest) {
  Page page(told);
  std::mt19937 random{unsigned(seed)};
  for (size_t row = 0, rows = 4 + random() % 80; row < rows; ++row) page.insert(random, row);
  page.commit();
  for (const auto& row : page.rows) page.tellPartsOf(row);
  std::vector<Look> looks;
  for (int turn = 0; turn <= steps; ++turn) {
    const long before = page.asked;
    const bool moved = turn && step(page, random);
    const long asked = page.asked - before;
    const auto natural = page.mounted(), sight = page.within(0, true);
    digest.all(natural);
    std::set<int> missed;
    std::ranges::set_difference(sight, natural, std::inserter(missed, missed.end()));
    const auto mounted = page.mountedAnew();
    looks.push_back({mounted, page.heldByFocus(), missed, page.within(kLeaves, false), page.places(), asked, moved && page.holdsTabStops()});
    digest.all(mounted);
    digest.all(looks.back().places);
    digest.add(&page.asked, sizeof page.asked);
  }
  return looks;
}

int trace(int seed, int steps) {
  constexpr bool tells = tellsFramed<peach_core_impl::LayerPlatformFact>;
  Page page(tells ? Told::framed : Told::parts);
  std::mt19937 random{unsigned(seed)};
  for (size_t row = 0, rows = 4 + random() % 80; row < rows; ++row) page.insert(random, row);
  page.commit();
  for (const auto& row : page.rows) page.tellPartsOf(row);
  for (int turn = 0; turn <= steps; ++turn) {
    const bool moved = turn && step(page, random);
    page.mounted();
    const auto mounted = page.mountedAnew(), held = page.heldByFocus();
    std::printf("step %d%s:", turn, moved ? ", the focus moved" : "");
    for (const auto& row : page.rows) for (const auto& part : row.parts) {
      const auto node = page.boxes[part.box].node;
      const bool focused = node == page.focused(), reached = peach_focus_tabbable(page.core, node) != 0;
      if (!focused && !held.contains(part.box) && !mounted.contains(part.box) && reached == page.tabbable(part)) continue;
      std::printf(" %d(kind %d%s%s%s%s%s)", part.box, int(part.kind), focused ? ", focused" : "", held.contains(part.box) ? ", held" : "",
          mounted.contains(part.box) ? ", mounted" : "", page.tabbable(part) ? ", reachable" : "", reached ? ", reached by the core" : "");
    }
    std::printf("\n");
  }
  return 0;
}

// a field that has the focus, a box beside it, 400 rows without a control, and a field and a button below them
int cost(std::string_view changes) {
  constexpr bool tells = tellsFramed<peach_core_impl::LayerPlatformFact>;
  Page page(tells ? Told::framed : Told::parts);
  const auto control = [&](int parent, Kind kind, int before = -1) {
    const int own = page.box(parent, {{"display", "block"}, {"height", "30px"}}, before, "button");
    page.tabIndex(own, 0);
    return Part{own, kind, true, {parent}};
  };
  const int root = 0;
  const Part field = control(root, Kind::field, page.list);
  const int beside = page.box(root, {{"display", "block"}, {"height", "20px"}}, page.list);
  const auto row = [&] {
    const int own = page.box(page.list, {{"display", "block"}, {"height", "64px"}});
    for (int part = 0; part < 4; ++part) page.box(own, {{"display", "block"}, {"height", "12px"}});
  };
  for (int at = 0; at < 400; ++at) row();
  const Part last[]{control(page.list, Kind::field), control(page.list, Kind::control)};
  page.commit();
  for (const Part& part : {field, last[0], last[1]}) tell<peach_core_impl::LayerPlatformFact>(page.core, page.boxes[part.box].node, part.kind, page.told);
  page.read();
  if (changes != "idle" && changes != "restyled")
    ok(peach_focus_set(page.core, page.surface, page.boxes[field.box].node, PEACH_FOCUS_ORIGIN_NATIVE, nullptr), __LINE__);
  page.read();
  for (int at = 0; at < 300; ++at) {
    page.begin();
    if (changes == "styled" || changes == "restyled") {
      page.boxes[beside].style = {{"display", "block"}, {"height", "20px"}, {"opacity", at % 2 ? "0.5" : "0.6"}};
      page.write(beside);
    }
    if (changes == "grown") row();
    page.commit();
    page.read();
  }
  std::printf("%zu layers stand\n", page.layers.size());
  return 0;
}

int main(int argc, char** argv) {
  constexpr int steps = 30;
  if (argc > 2 && std::string_view(argv[1]) == "cost") return cost(argv[2]);
  if (argc > 2 && std::string_view(argv[1]) == "trace") return trace(std::atoi(argv[2]), steps);
  const int pages = argc > 1 ? std::atoi(argv[1]) : 1500;
  constexpr bool tells = tellsFramed<peach_core_impl::LayerPlatformFact>;
  long wrong = 0, looks = 0, moves = 0, missed = 0;
  std::array<long, 3> mounted{};
  for (int seed = 0; seed < pages; ++seed) {
    Digest digests[3];
    const auto plain = play(Told::plain, seed, steps, digests[0]);
    const auto parts = play(Told::parts, seed, steps, digests[1]);
    const auto framed = tells ? play(Told::framed, seed, steps, digests[2]) : plain;
    for (size_t turn = 0; turn < plain.size(); ++turn) {
      ++looks;
      missed += !plain[turn].missed.empty();
      mounted[0] += long(plain[turn].mounted.size());
      mounted[1] += long(parts[turn].mounted.size());
      mounted[2] += long(framed[turn].mounted.size());
      if (!tells) continue;
      moves += framed[turn].mayAsk;
      auto wanted = plain[turn].mounted;
      wanted.insert(framed[turn].held.begin(), framed[turn].held.end());
      // one that the focus held before stays as a plain one does that was scrolled there, until it is far enough to leave
      if (turn)
        for (const int box : framed[turn].mounted)
          if (framed[turn - 1].mounted.contains(box) && framed[turn].near.contains(box)) wanted.insert(box);
      const long more = framed[turn].asked - plain[turn].asked;
      const char* rule = framed[turn].mounted != wanted ? "mounts otherwise" : framed[turn].places != plain[turn].places ? "stands otherwise"
          : !std::ranges::includes(plain[turn].missed, framed[turn].missed) ? "misses a box in sight that its twin shows" : more < 0 || more > framed[turn].mayAsk ? "asks for other frames" : nullptr;
      if (!rule || ++wrong > 6) continue;
      std::printf("page %d, step %zu: %s (%ld frames more);", seed, turn, rule, more);
      for (const int box : framed[turn].mounted) if (!wanted.contains(box)) std::printf(" +%d", box);
      for (const int box : wanted) if (!framed[turn].mounted.contains(box)) std::printf(" -%d", box);
      for (const int box : framed[turn].missed) if (!plain[turn].missed.contains(box)) std::printf(" ?%d", box);
      std::printf("\n");
    }
    std::printf("page %d: %016llx %016llx\n", seed, (unsigned long long)digests[0].value, (unsigned long long)digests[1].value);
  }
  std::printf("%d lists, %ld looks: %.1f boxes mounted with the framed parts as plain boxes, %.1f with parts that draw anywhere", pages, looks,
      double(mounted[0]) / looks, double(mounted[1]) / looks);
  if (tells) std::printf(", %.1f with framed ones; the focus moved %ld times", double(mounted[2]) / looks, moves);
  std::printf("; %ld looks miss a box in sight with plain boxes", missed);
  std::printf("\n%s\n", wrong ? "FAILED" : "passed");
  return wrong ? 1 : 0;
}
