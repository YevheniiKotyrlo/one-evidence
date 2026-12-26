// Lays the trees out with One's whole core, blocks and grids among them, and prints each box as browse.mjs does. It
// takes the place of contract() and all below it in the core's host.cpp. Usage: abi <trees.lines>; EDITS=1 changes a box of each tree and changes
// it back, EDITS=all each box in turn, and prints the trees that then do not lay out as they do when they are new.
// CHANGES=<n> changes the last word of each tree so many times, with EVERY=1 every word of it at once.
#include <algorithm>
#include <array>
#include <chrono>
#include <fstream>
#include <sstream>
#include <utility>
#include <vector>

namespace {
using Styles = std::vector<std::pair<std::string, std::string>>;
struct Box { int depth; Styles styles; std::vector<int> words; };
struct Tree { std::string width; std::vector<Box> boxes; };

[[noreturn]] void fail(const std::string& what) { std::fprintf(stderr, "%s\n", what.c_str()); std::exit(1); }

std::string length(const std::string& value) {
  char* end;
  std::strtod(value.c_str(), &end);
  return *end ? value : value + "px";
}

Box readBox(const std::string& line) {
  static const std::vector<std::pair<std::string, std::string>> names{
      {"flexGrow", "flex-grow"}, {"flexShrink", "flex-shrink"}, {"flexBasis", "flex-basis"}, {"alignSelf", "align-self"},
      {"width", "width"}, {"height", "height"}, {"minWidth", "min-width"}, {"maxWidth", "max-width"}, {"minHeight", "min-height"},
      {"maxHeight", "max-height"}, {"padding", "padding-inline"}, {"marginLeft", "margin-left"}, {"marginRight", "margin-right"},
      {"overflow", "overflow"}, {"boxSizing", "box-sizing"}, {"position", "position"}, {"left", "left"}, {"right", "right"},
      {"direction", "flex-direction"}, {"wrap", "flex-wrap"}, {"gap", "gap"}, {"alignItems", "align-items"},
      {"justifyContent", "justify-content"}, {"display", "display"}, {"columns", "grid-template-columns"},
      {"justifyItems", "justify-items"}, {"float", "float"}, {"verticalAlign", "vertical-align"},
      {"aspectRatio", "aspect-ratio"}};
  std::istringstream words(line);
  Box box{};
  words >> box.depth;
  Styles& css = box.styles;
  css.push_back({"display", "flex"});
  css.push_back({"box-sizing", "border-box"});
  for (std::string word; words >> word;) {
    const auto at = word.find('=');
    const std::string key = word.substr(0, at);
    std::string value = word.substr(at + 1);
    std::replace(value.begin(), value.end(), '_', ' ');
    if (key == "words") {
      std::istringstream list(value);
      for (std::string width; std::getline(list, width, ',');) box.words.push_back(std::stoi(width));
      css[0].second = "flow-root";
      continue;
    }
    std::string name;
    for (const auto& [from, to] : names) if (from == key) name = to;
    if (name.empty()) fail("no style is called " + key);
    if (name == "display") css[0].second = value;
    else css.push_back({name, name == "flex-grow" || name == "flex-shrink" || name == "aspect-ratio" ? value : length(value)});
  }
  return box;
}

struct Core {
  peach_core* core = nullptr;
  peach_surface surface{};
  peach_txn* txn = nullptr;
  void ok(peach_status status, const char* what) {
    if (status != PEACH_OK) fail(std::string(what) + " gave " + std::to_string(status));
  }
  static Styles wordStyle(int width) {
    return {{"display", "block"}, {"float", "left"}, {"width", std::to_string(width) + "px"}, {"height", "10px"}};
  }
  void style(peach_node node, const Styles& declarations) {
    std::vector<uint8_t> record;
    const auto word = [&](uint32_t value) {
      const auto* bytes = reinterpret_cast<const uint8_t*>(&value);
      record.insert(record.end(), bytes, bytes + sizeof(value));
    };
    const auto text = [&](std::string_view value) {
      word(static_cast<uint32_t>(value.size()));
      record.insert(record.end(), value.begin(), value.end());
    };
    word(1 | 16);
    text("div");
    word(static_cast<uint32_t>(declarations.size()));
    for (const auto& [name, value] : declarations) { text(name); word(0); text(value); }
    ok(peach_txn_css_element(txn, node, record.data(), record.size()), "styling a box");
  }
  peach_node make(peach_node parent, const Styles& declarations) {
    peach_node node;
    ok(peach_txn_create(txn, PEACH_NODE_BOX, &node), "making a box");
    if (parent) ok(peach_txn_insert(txn, parent, node, PEACH_NODE_NONE), "placing a box");
    style(node, declarations);
    ok(peach_txn_observe(txn, node, PEACH_CLOSURE_FRAME), "watching a box");
    return node;
  }
  // a page of its own keeps the floats of one tree out of the next
  struct Laid { std::vector<int> owners; std::vector<peach_node> nodes; peach_node page; std::vector<std::pair<peach_node, int>> words; };
  Laid lay(peach_node page, const Tree& tree) {
    begin();
    std::vector<int> path;
    Laid laid;
    laid.page = make(page, {{"display", "flow-root"}});
    for (const auto& box : tree.boxes) {
      path.resize(box.depth);
      auto declarations = box.styles;
      if (!box.depth) declarations.push_back({"width", length(tree.width)});
      laid.owners.push_back(box.depth ? path.back() : -1);
      laid.nodes.push_back(make(box.depth ? laid.nodes[path.back()] : laid.page, declarations));
      path.push_back(static_cast<int>(laid.nodes.size()) - 1);
      for (int width : box.words) laid.words.push_back({make(laid.nodes.back(), wordStyle(width)), width});
    }
    commit();
    frame();
    return laid;
  }
  std::string read(const Laid& laid) {
    std::vector<std::array<double, 4>> frames;
    std::string line;
    for (size_t index = 0; index < laid.nodes.size(); ++index) {
      peach_rect rect;
      ok(peach_node_frame(core, laid.nodes[index], &rect), "reading a box");
      std::array<double, 4> frame{rect.x, rect.y, rect.width, rect.height};
      for (int side = 0; side < 2; ++side) frame[side] = laid.owners[index] < 0 ? 0 : frame[side] + frames[laid.owners[index]][side];
      frames.push_back(frame);
      char text[128];
      std::snprintf(text, sizeof text, "%s%.3f,%.3f,%.3f,%.3f", index ? " " : "", frame[0], frame[1], frame[2], frame[3]);
      line += text;
    }
    return line;
  }
  void take(const Laid& laid) {
    begin();
    ok(peach_txn_remove(txn, laid.page), "taking a tree away");
    commit();
  }
  void begin() { ok(peach_txn_begin(core, surface, &txn), "beginning"); }
  void commit() { ok(peach_txn_commit(txn), "committing"); }
  void frame() { ok(peach_core_frame(core, surface, 0), "a frame"); }
};

int layTrees(const char* file) {
  std::ifstream in(file);
  if (!in) fail(std::string("no file is at ") + file);
  std::vector<Tree> trees;
  for (std::string line; std::getline(in, line);) {
    if (line.rfind("tree ", 0) == 0) trees.push_back({line.substr(5), {}});
    else if (!line.empty()) trees.back().boxes.push_back(readBox(line));
  }
  Core one;
  one.ok(peach_core_create(nullptr, &one.core), "the core");
  peach_device device{};
  device.width = 1000; device.height = 1000; device.scale = 1;
  one.ok(peach_surface_create(one.core, &device, &one.surface), "the surface");
  one.begin();
  const auto page = one.make(PEACH_NODE_NONE, {{"display", "block"}, {"width", "1000px"}, {"font-size", "0"}, {"line-height", "0"}});
  one.ok(peach_surface_set_root(one.core, one.surface, page), "the page");
  one.commit();
  const char* const edits = std::getenv("EDITS");
  const char* const counted = std::getenv("CHANGES");
  const int changes = counted ? std::atoi(counted) : 0;
  const bool every = std::getenv("EVERY");
  const bool all = edits && std::string_view(edits) == "all";
  double spent = 0;
  for (size_t at = 0; at < trees.size(); ++at) {
    const auto& tree = trees[at];
    const auto started = std::chrono::steady_clock::now();
    const auto laid = one.lay(page, tree);
    const auto first = one.read(laid);
    spent += std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - started).count();
    // the last word of the page takes another width, so many times
    for (int turn = 0; turn < changes; ++turn) {
      one.begin();
      if (every) for (const auto& [word, width] : laid.words) one.style(word, Core::wordStyle(width + (turn % 2 ? 0 : 5)));
      else one.style(laid.words.back().first, Core::wordStyle(25 + turn % 2 * 5));
      one.commit();
      one.frame();
    }
    if (!edits) std::printf("%s\n", first.c_str());
    else for (size_t turn = 1; turn < laid.nodes.size(); ++turn) {
      const size_t changed = all ? turn : 1 + at % (laid.nodes.size() - 1);
      Tree other = tree;
      other.boxes[changed].styles.push_back({"width", "77px"});
      const auto change = [&](const Tree& to) {
        one.begin();
        one.style(laid.nodes[changed], to.boxes[changed].styles);
        one.commit();
        one.frame();
        return one.read(laid);
      };
      const auto held = [&](const char* what, const std::string& kept, const std::string& fresh) {
        if (kept != fresh) std::printf("tree %zu, box %zu %s\n  fresh %s\n  kept  %s\n", at, changed, what, fresh.c_str(), kept.c_str());
      };
      const auto edited = change(other);
      const auto again = change(tree);
      const auto beside = one.lay(page, other);
      held("at 77", edited, one.read(beside));
      one.take(beside);
      held("back", again, first);
      if (!all) break;
    }
    one.take(laid);
  }
  std::fprintf(stderr, "%zu trees, %.0f ms\n", trees.size(), spent);
  return 0;
}
}

int main(int argc, char** argv) {
  if (argc != 2) return 2;
  return layTrees(argv[1]);
}
#endif
