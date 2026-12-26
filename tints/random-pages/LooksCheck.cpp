// Plays random pages of text fields, controls and nested containers over One's own core, built for the desktop, as an
// Android host asks it: a field's ::placeholder is read again where the core names the field, its ::selection where the
// core's count has moved, a control where the core's event names it. After each change what the host shows is held
// against the same page built that way from the start. It stands in for core-abi/closure/host.cpp.
#include "peach_core_closure.h"
#include "../core/core.h"
#include "../core/css.h"
#include "../../native/core/peach_core_css.h"
#include "../../native/core/style/cascade/document.h"
#include "../../native/core/style/cascade/rule_set.h"
#include "../../native/core/style/style_entries.h"
#include "../../native/core/style/peach_core_closure_fields.h"
#include "../peach_core_mount.h"
#include "../peach_core_css.h"
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <map>
#include <optional>
#include <random>
#include <set>
#include <string>
#include <vector>
#include "sheets.h"

#if !defined(PEACH_CORE_GPU)
extern "C" int peach_frame_graphite_submit() { return 0; }
extern "C" int peach_frame_graphite_outstanding() { return 0; }
#endif

using namespace peach_core_impl;
namespace {
long requested = 0;
std::string at;
void ok(bool holds, int line) {
  if (holds) return;
  std::printf("%s: the core refuses at line %d\n", at.c_str(), line);
  std::exit(2);
}
uint64_t mixed(uint64_t hash, const void* bytes, size_t size) {
  for (size_t i = 0; i < size; ++i) hash = (hash ^ static_cast<const uint8_t*>(bytes)[i]) * 1099511628211ull;
  return hash;
}
struct Item {
  std::string tag, type;
  int parent = -1;
  std::map<std::string, std::string> style;
  uint32_t states = 0;
  bool a = false, gone = false;
  bool field() const { return tag == "textarea" || type == "text"; }
  bool control() const { return tag == "textarea" || !type.empty(); }
};
struct Model { std::vector<Item> items; int sheet = 0; };

using Look = std::string;
struct Page {
  peach_core* core = nullptr;
  peach_surface surface{};
  peach_txn* txn = nullptr;
  std::vector<peach_node> nodes;
  std::map<int, Look> placeholders, selections, controls;
  uint64_t revision = ~0ull;
  double now = 0;
  long reads = 0, events = 0, idle = 0;
  bool truth;

  explicit Page(const Model& model, bool truth = false) : truth(truth) {
    peach_host_services services{};
    services.request_frame = [](void*, peach_surface) { ++requested; };
    ok(peach_core_create(&services, &core) == PEACH_OK, __LINE__);
    peach_device device{};
    device.width = 400; device.height = 640; device.scale = 1;
    device.personality = PEACH_PERSONALITY_ANDROID;
    ok(peach_surface_create(core, &device, &surface) == PEACH_OK, __LINE__);
    begin();
    sheet(model.sheet, PEACH_CSS_SHEET_ADD);
    for (size_t i = 0; i < model.items.size(); ++i) insert(model, int(i));
    commit();
    for (size_t i = 0; i < model.items.size(); ++i) opened(model, int(i));
  }
  ~Page() { peach_core_destroy(core); }
  void begin() { ok(peach_txn_begin(core, surface, &txn) == PEACH_OK, __LINE__); }
  void commit() { ok(peach_txn_commit(txn) == PEACH_OK, __LINE__); }
  void sheet(int index, peach_css_sheet_op op) {
    const auto& compiled = truth ? sheets[index].truth : sheets[index].page;
    ok(peach_txn_css_sheet(txn, op, 1, 0, compiled.bytes, compiled.size) == PEACH_OK, __LINE__);
  }
  void element(peach_node node, const std::string& tag, const std::vector<std::pair<std::string, std::string>>& attributes,
      const std::map<std::string, std::string>& style) {
    std::string record;
    const auto word = [&](uint32_t value) { record.append(reinterpret_cast<const char*>(&value), sizeof value); };
    const auto text = [&](const std::string& value) { word(value.size()); record += value; };
    word(1 | 8 | 16);
    text(tag);
    word(attributes.size());
    for (const auto& [name, value] : attributes) { text(name); text(value); }
    word(style.size());
    for (const auto& [name, value] : style) { text(name); word(0); text(value); }
    ok(peach_txn_css_element(txn, node, reinterpret_cast<const uint8_t*>(record.data()), record.size()) == PEACH_OK, __LINE__);
  }
  void write(const Model& model, int index) {
    const auto& item = model.items[index];
    std::vector<std::pair<std::string, std::string>> attributes;
    if (!item.type.empty()) attributes.push_back({"type", item.type});
    if (item.field()) attributes.push_back({"placeholder", "Name"});
    if (item.a) attributes.push_back({"data-a", ""});
    element(nodes[index], item.tag, attributes, item.style);
  }
  void insert(const Model& model, int index) {
    const auto& item = model.items[index];
    nodes.resize(std::max(nodes.size(), size_t(index) + 1));
    if (item.gone) return;
    ok(peach_txn_create(txn, item.tag == "textarea" ? PEACH_NODE_LEAF : PEACH_NODE_BOX, &nodes[index]) == PEACH_OK, __LINE__);
    if (item.parent < 0) ok(peach_surface_set_root(core, surface, nodes[index]) == PEACH_OK, __LINE__);
    else ok(peach_txn_insert(txn, nodes[item.parent], nodes[index], PEACH_NODE_NONE) == PEACH_OK, __LINE__);
    write(model, index);
    if (truth && item.tag == "div") {
      peach_node asker;
      ok(peach_txn_create(txn, PEACH_NODE_BOX, &asker) == PEACH_OK, __LINE__);
      ok(peach_txn_insert(txn, nodes[index], asker, PEACH_NODE_NONE) == PEACH_OK, __LINE__);
      element(asker, "div", {{"data-truth", ""}}, {{"position", "absolute"}, {"height", "0px"}});
    }
  }
  int slot(int index) const { return slotOf(core, nodes[index]); }
  void opened(const Model& model, int index) {
    const auto& item = model.items[index];
    if (item.gone) return;
    if (item.states) ok(peach_css_state(core, surface, nodes[index], item.states, 0) == PEACH_OK, __LINE__);
    if (item.field()) {
      const SurfaceScope scope(core, surface);
      cssStyleWatchPlaceholder(core, slot(index));
      placeholders[index] = placeholder(index);
    }
    if (item.control()) controls[index] = control(model, index);
  }
  template<class T> static Look said(const T& values, bool has) {
    Look look;
    if (has) for (const auto value : values) look += std::to_string(value) + ' ';
    return look;
  }
  Look placeholder(int index) {
    const SurfaceScope scope(core, surface);
    const auto color = cssStyleFieldPlaceholder(core, slot(index));
    return color ? said(*color, true) : Look{};
  }
  Look selection(int index) {
    const SurfaceScope scope(core, surface);
    const auto paint = cssStyleFieldSelection(core, slot(index));
    return (paint.color ? said(*paint.color, true) : Look{}) + '/' + (paint.background ? said(*paint.background, true) : Look{});
  }
  std::vector<peach_style_entry> computed(peach_node node) const {
    std::vector<peach_style_entry> entries(peach_node_computed_style(core, node, nullptr, 0) / sizeof(peach_style_entry));
    peach_node_computed_style(core, node, reinterpret_cast<uint8_t*>(entries.data()), entries.size() * sizeof(peach_style_entry));
    return entries;
  }
  // what the runtime configures a control with
  Look control(const Model& model, int index) {
    Look look;
    for (const auto& entry : computed(nodes[index]))
      if (entry.field == PEACH_FIELD_tintColor || entry.field == PEACH_FIELD_appearance ||
          (entry.field == PEACH_FIELD_lineHeight && model.items[index].tag == "textarea"))
        look += std::to_string(entry.field) + ": " + said(entry.value, true) + "; ";
#ifdef PEACH_SLIDER_THUMB_VALUES
    if (model.items[index].type == "range") {
      double thumb[PEACH_SLIDER_THUMB_VALUES]{};
      if (const auto drawn = peach_node_slider_parts(core, nodes[index], thumb)) look += "parts " + std::to_string(drawn) + ' ' + said(thumb, true);
    }
#endif
    return look;
  }
  uint64_t counted() {
    const SurfaceScope scope(core, surface);
    return cssStylePseudoRevision(core);
  }
  // a frame of the host, and what it is told in it
  long frame(const Model& model) {
    const long before = reads + events;
    ok(peach_mount_frame(core, surface, now += 16) == PEACH_OK, __LINE__);
    peach_event out[64];
    std::set<int> named;
    for (size_t count; (count = peach_core_drain_events(core, out, 64));)
      for (size_t i = 0; i < count; ++i)
        if (out[i].type == 25)  // PEACH_EVENT_CONTROL_STYLE, which main does not have
          for (const auto& [index, shown] : controls) if (nodes[index] == out[i].node) named.insert(index);
    for (const int index : named) {
      ++events;
      auto next = control(model, index);
      idle += next == controls[index];
      if (next == controls[index]) std::printf("  for nothing %s: %d %s: %s, sheet %s\n", at.c_str(), index, model.items[index].type.c_str(), next.c_str(), sheets[model.sheet].css);
      controls[index] = std::move(next);
    }
    std::optional<std::vector<int>> restyled;
    { const SurfaceScope scope(core, surface); restyled = cssStyleTakeRestyledPlaceholders(core); }
    for (auto& [index, shown] : placeholders)
      if (!restyled || std::ranges::find(*restyled, slot(index)) != restyled->end()) { ++reads; shown = placeholder(index); }
    if (const auto next = counted(); next != revision) {
      revision = next;
      for (auto& [index, shown] : placeholders) selections[index] = selection(index);
    }
    return reads + events - before;
  }
  uint64_t boxes() const {
    uint64_t hash = 14695981039346656037ull;
    for (const auto node : nodes) {
      if (node) hash = mixed(hash, core->table->doubles(slotOf(core, node)) + peach_scene::kX, 4 * sizeof(double));
    }
    return hash;
  }
  // each element's box and whole style as the core has them now
  std::map<int, Look> elements() const {
    std::map<int, Look> looks;
    for (size_t i = 0; i < nodes.size(); ++i) if (nodes[i]) {
      std::set<Look> fields;
      for (const auto& entry : computed(nodes[i])) fields.insert(std::to_string(entry.field) + ": " + said(entry.value, true));
      Look& look = looks[int(i)];
      const auto* box = core->table->doubles(slotOf(core, nodes[i])) + peach_scene::kX;
      look = "box " + std::to_string(box[0]) + ' ' + std::to_string(box[1]) + ' ' + std::to_string(box[2]) + ' ' + std::to_string(box[3]) + "; ";
      for (const auto& field : fields) look += field + "; ";
    }
    return looks;
  }
  uint64_t styles() const {
    uint64_t hash = 14695981039346656037ull;
    for (const auto node : nodes) if (node) for (const auto& entry : computed(node)) {
      hash = mixed(hash, &entry.field, sizeof entry.field);
      hash = mixed(hash, entry.value, sizeof entry.value);
    }
    return hash;
  }
};

struct Play {
  std::mt19937 random;
  Model model;
  explicit Play(int seed) : random(seed) {}
  int below(int count) { return int(random() % unsigned(count)); }
  const char* one(std::initializer_list<const char*> of) { return of.begin()[below(int(of.size()))]; }
  Item control(int parent) {
    Item item;
    const int kind = below(4);
    item.tag = kind ? "input" : "textarea";
    item.type = kind == 1 ? "text" : kind == 2 ? "checkbox" : kind == 3 ? "range" : "";
    item.parent = parent;
    if (item.field()) item.states = peach::css::PlaceholderShown;
    if (!below(4)) item.style["appearance"] = "none";
    return item;
  }
  int group() {
    std::vector<int> of;
    for (size_t i = 0; i < model.items.size(); ++i) if (model.items[i].tag == "div") of.push_back(int(i));
    return of[below(int(of.size()))];
  }
  void change(Item& item) {
    auto& style = item.style;
    if (item.tag != "div") {
      if (below(2)) style["accent-color"] = one({"teal", "crimson", "auto"});
      else if (style.erase("appearance") == 0) style["appearance"] = "none";
      return;
    }
    switch (below(6)) {
      case 0: style["accent-color"] = one({"teal", "crimson", "auto"}); break;
      case 1: style["line-height"] = one({"20px", "30px"}); break;
      case 2: style["--tone"] = one({"red", "blue", "gold"}); break;
      case 3: if (item.parent >= 0) { style["width"] = one({"30%", "50%", "80%", "100%"}); break; } [[fallthrough]];
      case 4: if (item.parent < 0) { style["width"] = one({"100px", "160px", "240px", "360px"}); break; } [[fallthrough]];
      default: if (style.erase("container-type") == 0) style["container-type"] = "inline-size";
    }
  }
  void start(bool asks) {
    model.sheet = below(40) + (asks ? 40 : 0);
    Item root; root.tag = "div"; root.style = {{"width", "300px"}, {"--tone", "red"}};
    model.items.push_back(root);
    for (int i = 0, groups = 2 + below(4); i < groups; ++i) {
      Item item; item.tag = "div"; item.parent = group();
      item.style["width"] = one({"50%", "80%", "100%"});
      if (below(3)) item.style["container-type"] = "inline-size";
      item.a = !below(3);
      model.items.push_back(item);
    }
    for (int i = 0, count = 3 + below(6); i < count; ++i) model.items.push_back(control(group()));
  }
  void step(Page& page, bool asks) {
    const int kind = below(10), index = below(int(model.items.size()));
    auto& item = model.items[index];
    if (kind == 0) {
      model.sheet = below(40) + (asks ? 40 : 0);
      page.begin(); page.sheet(model.sheet, PEACH_CSS_SHEET_REPLACE); page.commit();
    } else if (kind == 1) {
      const int made = int(model.items.size());
      model.items.push_back(control(group()));
      page.begin(); page.insert(model, made); page.commit(); page.opened(model, made);
    } else if (item.gone || (kind == 2 && item.tag == "div")) {
    } else if (kind == 2) {
      item.gone = true;
      page.begin();
      ok(peach_txn_remove(page.txn, page.nodes[index]) == PEACH_OK && peach_txn_release(page.txn, page.nodes[index]) == PEACH_OK, __LINE__);
      page.commit();
      page.nodes[index] = 0;
      page.placeholders.erase(index); page.selections.erase(index); page.controls.erase(index);
    } else if (kind < 5) {
      const uint32_t bit = item.tag == "div" ? peach::css::Hover : item.type == "checkbox" ? peach::css::Checked :
          item.field() ? peach::css::PlaceholderShown : peach::css::Focus;
      const bool on = !(item.states & bit);
      item.states ^= bit;
      ok(peach_css_state(page.core, page.surface, page.nodes[index], on ? bit : 0, on ? 0 : bit) == PEACH_OK, __LINE__);
    } else {
      if (kind == 5) item.a = !item.a; else change(item);
      page.begin(); page.write(model, index); page.commit();
    }
  }
};

void play(int seed, bool asks) {
  static long steps[2], old[5][2], reads[2], events[2], idle[2], frames[2], rest[2];
  if (seed < 0) {
    for (const int side : {0, 1})
      std::printf("%s: %ld steps; shown otherwise than from the start: %ld placeholders, %ld selections, %ld controls; "
          "%ld elements whose own style is old, %ld controls that show such a style; "
          "%ld fields read, %ld controls named, %ld of them for nothing, %ld frames asked for; told at rest %ld\n",
          side ? "asking" : "plain", steps[side], old[0][side], old[1][side], old[2][side], old[3][side], old[4][side], reads[side], events[side],
          idle[side], frames[side], rest[side]);
    return;
  }
  Play play(seed * 2 + asks);
  play.start(asks);
  // the core stands once in a process, so the pages built from the start come after the one that changes
  struct Shown { std::string at; Model model; std::map<int, Look> placeholders, selections, controls, elements, current; };
  std::vector<Shown> shown;
  {
  Page page(play.model);
  for (int step = 0; step <= 14; ++step) {
    at = std::string(asks ? "asking " : "plain ") + std::to_string(seed) + '.' + std::to_string(step);
    if (step) play.step(page, asks);
    const long before = requested;
    for (int frame = 0; frame < 4; ++frame) page.frame(play.model);
    const long told = page.frame(play.model) + page.frame(play.model);
    frames[asks] += requested - before;
    rest[asks] += told;
    ++steps[asks];
    std::printf("%s boxes %016llx styles %016llx", at.c_str(), (unsigned long long)page.boxes(), (unsigned long long)page.styles());
    if (std::getenv("SAY") && std::atoi(std::getenv("SAY")) == seed && !asks)
      for (const auto& [index, look] : page.elements()) std::printf("\n    %d %s: %s", index, play.model.items[index].tag.c_str(), look.c_str());
    if (!asks) std::printf(" asked %ld painted %llu placed %llu counted %llu read %ld", requested - before,
        (unsigned long long)page.core->paintGen, (unsigned long long)page.core->boundsGen, (unsigned long long)page.counted(), page.reads);
    std::printf("\n");
    shown.push_back({at, play.model, page.placeholders, page.selections, page.controls, page.elements(), {}});
    for (const auto& [index, look] : page.controls) shown.back().current[index] = page.control(play.model, index);
  }
  reads[asks] += page.reads; events[asks] += page.events; idle[asks] += page.idle;
  }
  for (const auto& step : shown) {
    at = step.at + " from the start";
    Page fresh(step.model, true);
    for (int frame = 0; frame < 4; ++frame) fresh.frame(step.model);
    const auto hold = [&](int kind, const char* name, const std::map<int, Look>& looks, auto want) {
      for (const auto& [index, look] : looks) if (const Look wanted = want(index); look != wanted) {
        std::printf("  old %s %s %d\n", step.at.c_str(), name, index);
        if (++old[kind][asks] <= 40) std::printf("  differs %s: %s of %d (%s): %s, from the start %s, sheet %s\n", step.at.c_str(),
            name, index, step.model.items[index].tag.c_str(), look.c_str(), wanted.c_str(), sheets[step.model.sheet].css);
      }
    };
    hold(0, "placeholder", step.placeholders, [&](int index) { return fresh.placeholder(index); });
    hold(1, "selection", step.selections, [&](int index) { return fresh.selection(index); });
    // a control that shows its element's own style as the core has it is the core's to mend, not the host's
    std::map<int, Look> behind;
    for (const auto& [index, look] : step.controls) if (look != step.current.at(index)) behind[index] = look;
    hold(2, "control", behind, [&](int index) { return fresh.control(step.model, index); });
    for (const auto& [index, look] : step.controls)
      if (look == step.current.at(index) && look != fresh.control(step.model, index)) ++old[4][asks];
    auto whole = fresh.elements();
    hold(3, "element", step.elements, [&](int index) { return whole[index]; });
  }
}
}  // namespace

// 600 boxes, with fields, checkboxes and ranges among them where asked, whose root changes an inherited value `turns` times
void cost(int turns, bool controls) {
  Model model;
  model.sheet = 80;
  Item root; root.tag = "div"; root.style = {{"width", "300px"}};
  model.items.push_back(root);
  for (int i = 0; i < 600; ++i) {
    Item item; item.parent = i < 20 ? 0 : 1 + i % 20;
    item.tag = controls && i > 20 && i % 4 == 0 ? "input" : "div";
    if (item.tag == "input") item.type = i % 3 == 0 ? "text" : i % 3 == 1 ? "checkbox" : "range";
    model.items.push_back(item);
  }
  Page page(model);
  for (int frame = 0; frame < 4; ++frame) page.frame(model);
  for (int turn = 0; turn < turns; ++turn) {
    model.items[0].style["line-height"] = turn % 2 ? "20px" : "30px";
    page.begin(); page.write(model, 0); page.commit();
    page.frame(model);
    page.frame(model);
  }
}

int main() {
  if (const char* turns = std::getenv("COST")) {
    cost(std::atoi(turns), std::getenv("CONTROLS") != nullptr);
    return 0;
  }
  const int seeds = std::getenv("SEEDS") ? std::atoi(std::getenv("SEEDS")) : 300;
  for (int seed = 0; seed < seeds; ++seed) { play(seed, false); play(seed, true); }
  play(-1, false);
  std::printf("played\n");
}
