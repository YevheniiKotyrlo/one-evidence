#include "packages/peach-engine/native/core/accessibility/accessibility_record.h"
#include "packages/peach-engine/native/core/dom/accessibility.h"
#include "packages/peach-engine/native/core/peach_core_list.h"

#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <sstream>
#include <string>
#include <vector>

// no element of these pages is a list's row
extern "C" peach_status peach_list_row_read(peach_core*, peach_node, peach_list_row_record*) {
  return PEACH_E_INVALID;
}

namespace {

using namespace peach_core_impl;
namespace wire = peach::accessibility::wire;

struct Element {
  uint32_t html = 0;
  std::string id, labelFor, labelledBy, describedBy;
};

std::vector<std::string> split(const std::string& ids) {
  std::istringstream list(ids);
  std::vector<std::string> out;
  for (std::string id; list >> id;) out.push_back(id);
  return out;
}

// as web/accessibility-record.ts writes it: 12 words, the 34 of an html element, two for each id, then the text
std::vector<uint8_t> record(const Element& element) {
  constexpr size_t extension = 12, ids = extension + wire::kSemanticBytes / 4;
  const auto labelledBy = split(element.labelledBy), describedBy = split(element.describedBy);
  std::vector<uint32_t> words(ids + 2 * (labelledBy.size() + describedBy.size()));
  std::string text;
  const auto put = [&](size_t at, const std::string& value) {
    words[at] = uint32_t(words.size() * 4 + text.size());
    words[at + 1] = uint32_t(value.size());
    text += value;
  };
  words[0] = wire::kExtended | wire::kSemantic;
  for (size_t at : {4, 6, 8, 10, 12, 14}) put(at, "");
  put(extension + 4, element.id);
  words[extension + wire::kRelationCounts[PEACH_ACCESSIBILITY_LABELLED_BY]] = uint32_t(labelledBy.size());
  words[extension + wire::kRelationCounts[PEACH_ACCESSIBILITY_DESCRIBED_BY]] = uint32_t(describedBy.size());
  words[extension + 19] = element.html << wire::kHtmlLabelShift | (element.labelFor.empty() ? 0 : wire::kHasLabelFor);
  put(extension + 20, "");
  put(extension + 28, element.labelFor);
  size_t at = ids;
  for (const auto* list : {&labelledBy, &describedBy})
    for (const auto& id : *list) {
      put(at, id);
      at += 2;
    }
  std::vector<uint8_t> bytes(words.size() * 4);
  std::memcpy(bytes.data(), words.data(), bytes.size());
  bytes.insert(bytes.end(), text.begin(), text.end());
  if (wire::validate(bytes.data(), bytes.size()) != PEACH_OK) {
    std::fprintf(stderr, "the check wrote no accessibility record\n");
    std::exit(1);
  }
  return bytes;
}

class Page final : public AccessibilityHost {
 public:
  Page() { add(-1, {}); }

  int add(int parent, const Element& element, int before = -1) {
    const int slot = int(nodes_.size());
    nodes_.push_back({parent, -1, -1, record(element), ""});
    if (parent >= 0) {
      int* link = &nodes_[parent].firstChild;
      while (*link != before) link = &nodes_[*link].nextSibling;
      nodes_[slot].nextSibling = before;
      *link = slot;
    }
    ++topology_;
    return slot;
  }
  int text(int parent, const std::string& value) {
    const int slot = add(parent, {});
    nodes_[slot].record.clear();
    nodes_[slot].text = value;
    return slot;
  }
  void change(int slot, const Element& element) {
    nodes_[slot].record = record(element);
    ++records_;
  }
  void rewrite(int slot, const std::string& value) { nodes_[slot].text = value; }
  size_t size() const { return nodes_.size(); }
  // takes an element with all it holds to another place, as an insertBefore does
  void move(int slot, int parent, int before) {
    int* link = &nodes_[nodes_[slot].parent].firstChild;
    while (*link != slot) link = &nodes_[*link].nextSibling;
    *link = nodes_[slot].nextSibling;
    link = &nodes_[parent].firstChild;
    while (*link != before) link = &nodes_[*link].nextSibling;
    nodes_[slot].parent = parent;
    nodes_[slot].nextSibling = before;
    *link = slot;
    ++topology_;
  }
  void remove(int slot) {
    int* link = &nodes_[nodes_[slot].parent].firstChild;
    while (*link != slot) link = &nodes_[*link].nextSibling;
    *link = nodes_[slot].nextSibling;
    nodes_[slot].parent = nodes_[slot].nextSibling = -1;
    ++topology_;
  }
  bool holds(int slot, int other) const {
    for (; other >= 0; other = nodes_[other].parent)
      if (other == slot) return true;
    return false;
  }

  // as the browser reads a relation, in one call
  size_t related(int slot) const {
    peach_node nodes[32];
    return accessibilityRelation(*this, slot, PEACH_ACCESSIBILITY_DESCRIBED_BY, nodes, 32);
  }
  std::string label(int slot) const { return read(accessibilityLabel, slot); }
  std::string description(int slot) const { return read(accessibilityDescription, slot); }

  peach_core* core() const override { return nullptr; }
  const std::vector<uint8_t>& accessibility(int slot) const override {
    return nodes_[slot].record;
  }
  bool paragraph(int, std::string_view&) const override { return false; }
  void performed(peach_node, uint32_t) override {}
#ifdef INDEXED
  AccessibilityIndex& index() const override { return index_; }
  uint64_t topologyRevision() const override { return topology_; }
  uint64_t accessibilityRevision() const override { return records_; }
#endif

  const peach_device& device() const override { return device_; }
  int container() const override { return 0; }
  int root() const override { return 0; }
  int resolve(peach_node node) const override { return int(node) - 1; }
  bool live(int) const override { return true; }
  peach_node handle(int slot) const override { return peach_node(slot + 1); }
  peach_node_kind kind(int slot) const override {
    return nodes_[slot].text.empty() ? PEACH_NODE_BOX : PEACH_NODE_TEXT;
  }
  bool generated(int) const override { return false; }
  const int32_t* integers(int) const override { return nullptr; }
  const double* doubles(int) const override { return nullptr; }
  int parent(int slot) const override { return nodes_[slot].parent; }
  int firstChild(int slot) const override { return nodes_[slot].firstChild; }
  int nextSibling(int slot) const override { return nodes_[slot].nextSibling; }
  std::string_view text(int slot) const override { return nodes_[slot].text; }
  const peach_core_style::Authored& authoredLayout(int) const override {
    return peach_core_style::kDefaultLayout;
  }
  bool isScrollContainer(int) const override { return false; }
  bool inTransaction() const override { return false; }
  void requestFrame() override {}
  void settleLayout() override {}

 private:
  struct Node {
    int parent, firstChild, nextSibling;
    std::vector<uint8_t> record;
    std::string text;
  };
  template <class Property>
  std::string read(Property property, int slot) const {
    std::string value(property(*this, slot, nullptr, 0), '\0');
    property(*this, slot, value.data(), value.size());
    return value;
  }
  std::vector<Node> nodes_;
#ifdef INDEXED
  mutable AccessibilityIndex index_;
#endif
  peach_device device_{};
  uint64_t topology_ = 0, records_ = 0;
};

constexpr uint32_t kLabel = PEACH_ACCESSIBILITY_HTML_LABEL, kField = PEACH_ACCESSIBILITY_HTML_LABELABLE;

// the same draws on every machine
uint32_t state = 1;
uint32_t draw(uint32_t below) {
  state ^= state << 13;
  state ^= state >> 17;
  state ^= state << 5;
  return state % below;
}
// how many ids a page's elements have
uint32_t idsOfPage = 8;
// short, as React's useId gives them, and long ones that begin and end alike
std::string idOfPage(uint32_t number) {
  const auto digits = std::to_string(number);
  return number % 3 == 0 ? "i" + digits : number % 3 == 1 ? "_r_" + digits + "_" : "the-field-of-a-form-" + digits + "-label";
}
std::string drawnID() { return draw(6) ? idOfPage(draw(idsOfPage)) : ""; }
std::string drawnIDs() {
  std::string ids;
  for (uint32_t left = draw(4) ? 0 : draw(4); left; --left) ids += idOfPage(draw(idsOfPage + 1)) + " ";
  return ids;
}
Element drawn() {
  const uint32_t kind = draw(5);
  return {.html = kind < 2 ? kLabel : kind < 4 ? kField : 0, .id = drawnID(), .labelFor = kind < 2 && draw(3) ? drawnID() : "",
      .labelledBy = drawnIDs(), .describedBy = drawnIDs()};
}

}  // namespace

// Prints names and descriptions of drawn pages after every step of drawn changes: of all elements on every other page,
// and of half of them, drawn anew each time, on the rest.
int main(int, char** arguments) {
  const int pages = std::atoi(arguments[1]);
  size_t names = 0;
  for (int at = 0; at < pages; ++at) {
    state = uint32_t(at) * 2654435761u + 1;
    idsOfPage = at % 3 ? 8 : 30;
    Page page;
    std::vector<int> elements{0}, texts;
    const auto grow = [&] {
      const int parent = elements[draw(uint32_t(elements.size()))];
      if (draw(3)) elements.push_back(page.add(parent, drawn(), draw(2) ? page.firstChild(parent) : -1));
      else texts.push_back(page.text(parent, "t" + std::to_string(draw(50))));
    };
    for (uint32_t left = 4 + draw(at % 3 ? 40 : 150); left; --left) grow();
    for (int step = 0; step < 8; ++step) {
      std::printf("%d.%d", at, step);
      for (const int slot : elements) {
        if (at % 2 && draw(2)) continue;
        const auto label = page.label(slot), description = page.description(slot);
        names += !label.empty() + !description.empty();
        std::printf("|%s;%s", label.c_str(), description.c_str());
      }
      std::printf("\n");
      const int slot = elements[draw(uint32_t(elements.size()))];
      switch (draw(5)) {
        case 0: grow(); break;
        case 1: page.change(slot, drawn()); break;
        case 2: if (!texts.empty()) page.rewrite(texts[draw(uint32_t(texts.size()))], "w" + std::to_string(draw(50))); break;
        case 3:
          if (slot) {
            std::erase_if(elements, [&](int element) { return page.holds(slot, element); });
            page.remove(slot);
          }
          break;
        default: {
          const int parent = elements[draw(uint32_t(elements.size()))];
          if (slot && !page.holds(slot, parent)) page.move(slot, parent, page.firstChild(parent) == slot ? -1 : page.firstChild(parent));
        }
      }
    }
  }
  std::fprintf(stderr, "%d pages, 8 states each, %zu names and descriptions that hold a text\n", pages, names);
}
