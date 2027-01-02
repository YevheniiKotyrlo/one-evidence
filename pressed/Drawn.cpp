// Plays drawn pages over the style core, on which a finger and a pointer come down, move and lift, a field takes the focus,
// and elements come, go, move and take other classes, ids and attributes meanwhile. Prints one number over what every
// element's style is after every change and what each restyle changed, which two commits share where nothing differs, and
// how many elements were styled for it. With ROWS it counts what one press costs on a page of so many rows instead.
// With `random` each page has a sheet of its own of the few rules random.css holds on one line, so no rule hides another.
// Usage: drawn <the sheets' folder> <first seed> <pages> [random]
#include "source/packages/peach-engine/native/core/style/cascade/style_queries.h"
#include "source/packages/peach-engine/native/core/style/gradient_style.h"
#include "source/packages/peach-engine/native/core/style/peach_core_closure_fields.h"
#include "source/packages/peach-engine/native/text/text_record.h"

#include <algorithm>
#include <bit>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <fstream>
#include <iterator>
#include <random>
#include <string>
#include <vector>

std::optional<SkBlendMode> peach_style_store::backgroundBlendMode(std::string_view) { return std::nullopt; }
std::optional<peach_style_store::BackgroundPositionComponent>
peach_style_store::parseBackgroundPositionComponent(std::string_view) { return std::nullopt; }
std::vector<peach_font_axis> peach_text::fontVariationAxes(std::string_view) { return {}; }

using namespace peach::css;

static std::string read(const std::string& path) {
  std::ifstream file(path, std::ios::binary);
  return {std::istreambuf_iterator<char>(file), {}};
}
// the sheets of random.css, each behind its length
static std::vector<std::string> sheets(const std::string& all) {
  std::vector<std::string> each;
  for (size_t at = 0; at < all.size();) {
    uint32_t length;
    std::copy_n(all.data() + at, sizeof length, reinterpret_cast<char*>(&length));
    each.push_back(all.substr(at + sizeof length, length));
    at += sizeof length + length;
  }
  return each;
}
static void mix(uint64_t& hash, uint64_t word) { hash = (hash ^ word) * 1099511628211ull; hash ^= hash >> 29; }
static uint64_t of(std::span<const peach_style_entry> entries) {
  uint64_t all = 0;
  for (const auto& entry : entries) {
    uint64_t hash = 14695981039346656037ull;
    mix(hash, entry.field); mix(hash, entry.unit);
    for (const double value : entry.value) mix(hash, std::bit_cast<uint64_t>(value + 0.0));
    all += hash;
  }
  return all;
}

struct Page {
  StyleDocument document;
  StyleQueries queries{document};
  ValueResolver resolver;
  StyleInputs inputs;
  std::mt19937 random;
  std::vector<Node> live;
  uint32_t slots = 0;
  Node root;
  uint64_t styles = 14695981039346656037ull, told = 0;
  size_t styled = 0;

  Page(const std::string& sheet, unsigned seed) : random(seed) {
    inputs.zeroAdvance = [](std::string_view, double size, double, bool) { return std::optional(size * 0.6); };
    window(400);
    load(1, sheet);
    root = add();
  }
  unsigned draw(unsigned below) { return random() % below; }
  void window(double width) {
    QueryEnvironment environment;
    environment.viewport = QuerySize{width, 800};
    queries.setEnvironment(environment);
  }
  void load(uint32_t id, const std::string& sheet) {
    if (!document.addSheet(id, int32_t(id), std::span(reinterpret_cast<const uint8_t*>(sheet.data()), sheet.size()))) std::abort();
    synchronize();
  }
  void synchronize() {
    document.flushSheets();
    if (!queries.synchronizeSheets(document.activeChunks())) std::abort();
  }
  std::string classes() {
    static const char* names[]{"a", "b", "c", "d", "gap-1", "gap-2", "own-1", "own-2", "len-1", "len-2", "alone-1", "alone-2",
      "g-one", "g-two", "peer", "label", "icon", "press", "late", "g-one", "g-two", "label", "icon", "off", "t"};
    std::string text;
    for (unsigned at = draw(6); at; --at) (text += names[draw(std::size(names) - (draw(8) ? 2 : 0))]) += ' ';
    return text;
  }
  std::optional<std::string> id() {
    static const char* names[]{"one", "two", "three", "four"};
    if (draw(3)) return std::nullopt;
    return draw(2) ? names[draw(4)] : "row-" + std::to_string(draw(40));
  }
  void attribute(Node node) {
    static const std::pair<const char*, std::vector<const char*>> all[]{
      {"data-kind", {"x", "y1", "z"}}, {"title", {"T", "U"}}, {"role", {"img", "row"}}, {"lang", {"de", "en"}}};
    const unsigned kind = draw(7);
    std::string name, value;
    if (kind < 4) { name = all[kind].first; value = all[kind].second[draw(all[kind].second.size())]; }
    else if (kind < 6) { name = "data-testid"; value = "row-" + std::to_string(draw(40)); }
    else { name = "aria-label"; value = "Row " + std::to_string(draw(40)); }
    const AttributeChange change{name, value, draw(4) == 0};
    document.attributes(node, std::span(&change, 1));
  }
  void wear(Node node) {
    const auto name = id();
    document.identity(node, name ? std::optional<std::string_view>(*name) : std::nullopt, classes());
  }
  Node add() {
    const Node node{slots++, 1};
    document.adopt(node, draw(3) ? "div" : "span", true);
    wear(node);
    for (unsigned at = draw(3); at; --at) attribute(node);
    live.push_back(node);
    return node;
  }
  std::vector<Node> childrenOf(Node parent) {
    std::vector<Node> children;
    for (Slot slot = document.element(parent)->first; slot != noSlot; slot = document.elementAt(slot)->next)
      children.push_back(document.elementAt(slot)->node);
    return children;
  }
  bool within(Node inner, Node outer) {
    for (const auto* at = document.element(inner); at; at = document.elementAt(at->parent)) if (at->node == outer) return true;
    return false;
  }
  void place(Node child, Node parent) {
    auto children = childrenOf(parent);
    std::erase(children, child);
    children.insert(children.begin() + draw(children.size() + 1), child);
    document.children(parent, children, false);
  }
  void remove(Node node) {
    if (node == root) return;
    std::vector<Node> gone{node};
    for (size_t at = 0; at < gone.size(); ++at) for (const auto child : childrenOf(gone[at])) gone.push_back(child);
    const auto parent = document.elementAt(document.element(node)->parent)->node;
    auto children = childrenOf(parent);
    std::erase(children, node);
    document.children(parent, children, false);
    for (auto it = gone.rbegin(); it != gone.rend(); ++it) { queries.retire(*it); document.retire(*it); std::erase(live, *it); }
  }
  void change() {
    const auto node = live[draw(live.size())];
    switch (draw(20)) {
      case 0: case 1: case 2: place(add(), node); break;
      case 3: case 4: case 5: wear(node); break;
      case 6: case 7: attribute(node); break;
      case 8: if (const auto parent = live[draw(live.size())]; node != root && !within(parent, node)) place(node, parent); break;
      case 9: if (live.size() > 30) remove(node); break;
      case 10: case 12: case 13: document.hover(draw(5) ? node : Node{}); break;
      case 14: case 15: case 16: case 17: document.active(draw(3) ? node : Node{}); break;
      case 18: case 19: document.focus(draw(4) ? node : Node{}, draw(2)); break;
      case 11: if (draw(2)) window(draw(2) ? 400 : 600); else queries.contentBox(node, QuerySize{double(100 + draw(3) * 50), 50}); break;
    }
  }
  void show() {
    styled += queries.restyle(resolver, {.root = root, .data = this, .inputs = &inputs,
      .apply = [](void* data, Node node, const ComputedStyle* before, const ComputedStyle&, std::span<const Records::value_type> changes,
                  const ComputedStyle*, bool hidden, bool wasHidden) {
        if (changes.empty() && before && hidden == wasHidden) return;
        auto& page = *static_cast<Page*>(data);
        uint64_t hash = 14695981039346656037ull;
        mix(hash, node.slot); mix(hash, before != nullptr); mix(hash, of(changes)); mix(hash, hidden * 2 + wasHidden);
        page.told += hash;
      }});
    for (const auto node : live) {
      Records entries;
      const auto* element = document.element(node);
      if (!element->computed) { mix(styles, node.slot); continue; }
      appendStyleChanges(nullptr, *element->computed, entries);
      mix(styles, of(entries));
      for (const char* name : {"--gap", "--own"})
        if (const auto value = queries.customValue(node, name))
          for (const char letter : serializeValue(*value)) mix(styles, letter);
    }
    mix(styles, told);
  }
};

// rows of a button with a label and an icon. rules name every tenth button, and one of them by two names. none names a row
static void press(const std::string& sheet, unsigned rows) {
  Page page(sheet, 1);
  page.document.identity(page.root, std::nullopt, "list");
  std::vector<Node> all, buttons;
  const auto made = [&](const char* worn) {
    const Node node{page.slots++, 1};
    page.document.adopt(node, "div", true);
    page.document.identity(node, std::nullopt, worn);
    page.live.push_back(node);
    return node;
  };
  for (unsigned at = 0; at < rows; ++at) {
    const Node row = made("row"), button = made(at == 20 ? "g-one g-two" : at % 10 ? "other" : "g-one");
    const Node inside[]{made("label"), made("icon")};
    page.document.children(button, std::vector<Node>(inside, inside + 2), false);
    page.document.children(row, std::vector<Node>{button}, false);
    all.push_back(row);
    buttons.push_back(button);
  }
  page.document.children(page.root, all, false);
  page.show();
  for (const unsigned at : {1u, 10u, 20u}) {
    page.styled = 0;
    const auto began = std::chrono::steady_clock::now();
    for (int turn = 0; turn < 200; ++turn) {
      for (const Node target : {buttons[at], Node{}}) {
        page.document.active(target);
        page.styled += page.queries.restyle(page.resolver, {.root = page.root, .data = &page, .inputs = &page.inputs,
          .apply = [](void*, Node, const ComputedStyle*, const ComputedStyle&, std::span<const Records::value_type>,
                      const ComputedStyle*, bool, bool) {}});
      }
    }
    const double us = std::chrono::duration<double, std::micro>(std::chrono::steady_clock::now() - began).count();
    std::printf("%u rows, a press on %s and its lift: %zu elements styled, %.1f us\n", rows,
      at == 20 ? "one they name twice" : at % 10 ? "a button no rule names" : "one the rules name", page.styled / 200, us / 200);
  }
  const auto restyled = [&] {
    return page.queries.restyle(page.resolver, {.root = page.root, .data = &page, .inputs = &page.inputs,
      .apply = [](void*, Node, const ComputedStyle*, const ComputedStyle&, std::span<const Records::value_type>,
                  const ComputedStyle*, bool, bool) {}});
  };
  size_t styled = 0;
  double least = INFINITY;
  for (int turn = 0; turn < 10; ++turn) {
    double us = 0;
    auto longer = all;
    longer.insert(longer.begin(), made("row"));
    for (const auto& rows : {longer, all}) {
      const auto began = std::chrono::steady_clock::now();
      page.document.children(page.root, rows, false);
      styled += restyled();
      us += std::chrono::duration<double, std::micro>(std::chrono::steady_clock::now() - began).count();
    }
    least = std::min(least, us);
    page.queries.retire(longer.front());
    page.document.retire(longer.front());
  }
  std::printf("%u rows, one more before them and its end: %zu elements styled, %.1f us at least\n", rows, styled / 10, least);
  least = INFINITY;
  for (int turn = 0; turn < 200; ++turn) {
    page.document.removeSheet(1);
    const auto began = std::chrono::steady_clock::now();
    if (!page.document.addSheet(1, 1, std::span(reinterpret_cast<const uint8_t*>(sheet.data()), sheet.size()))) std::abort();
    page.document.flushSheets();
    least = std::min(least, std::chrono::duration<double, std::micro>(std::chrono::steady_clock::now() - began).count());
    page.synchronize();
  }
  std::printf("%u rows, the rules read and indexed: %.1f us at least\n", rows, least);
}

int main(int count, char** arguments) {
  const std::string work = arguments[1], sheet = read(work + "/drawn.sheet"), later = read(work + "/drawn-later.sheet");
  if (const char* rows = std::getenv("ROWS")) return press(sheet, std::stoul(rows)), 0;
  const auto random = count > 4 ? sheets(read(work + "/random.sheets")) : std::vector<std::string>{};
  const unsigned from = std::stoul(arguments[2]), pages = std::stoul(arguments[3]);
  uint64_t styles = 14695981039346656037ull;
  size_t styled = 0, elements = 0;
  for (unsigned seed = from; seed < from + pages; ++seed) {
    Page page(random.empty() ? sheet : random[seed % random.size()], seed);
    for (int at = 0; at < 30; ++at) {
      const auto parent = page.live[page.draw(page.live.size())];
      page.place(page.add(), parent);
    }
    page.show();
    for (int at = 0; at < 60; ++at) {
      if (at == 20) page.load(2, random.empty() ? later : random[(seed + 1) % random.size()]);
      if (at == 45) { page.document.removeSheet(2); page.synchronize(); }
      for (unsigned changes = 1 + page.draw(4); changes; --changes) page.change();
      page.show();
    }
    mix(styles, page.styles);
    styled += page.styled;
    elements += page.live.size();
  }
  std::printf("%u pages%s, %zu elements at their end, %zu styled, styles %016llx\n", pages, random.empty() ? "" : " of random rules", elements, styled, (unsigned long long)styles);
}
