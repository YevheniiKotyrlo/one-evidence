// Lays out the trees of `trees.lines` with one build of One's Yoga, as One sets it for boxes styled by CSS, and prints
// each box as browse.mjs does: x,y,width,height, a line a tree. On stderr: the size of a node, how often a text was
// asked for its size, and with REPEAT=<n> the ms the trees took, laid out n times. EDITS=<n> changes n boxes of each
// tree in turn and holds what the change left in place to a layout from scratch, printing the trees that differ, and
// TOGETHER=<m> makes m of those changes in one commit. EDITS=all makes each box 77 wide in its turn and gives it its own
// width back, and prints the trees that then differ from new ones, with SHOW=1 their boxes too. LEGACY=1
// lays the trees out as One does a React Native view, whose sizes take no keyword.
// Usage: lay <trees.lines>
#include <yoga/Yoga.h>
#include <yoga/algorithm/CalculateLayout.h>
#include <yoga/node/Node.h>

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <memory>
#include <random>
#include <sstream>
#include <string>
#include <vector>

namespace {
constexpr float kLine = 10;
size_t measures = 0, leastMeasures = 0;

struct Text { std::vector<float> words; };

YGSize sizeOf(const Text& text, float width, YGMeasureMode widthMode, float height, YGMeasureMode heightMode) {
  float widest = 0, whole = 0;
  for (const float word : text.words) widest = std::max(widest, word), whole += word;
  const float used = widthMode == YGMeasureModeExactly ? width
      : widthMode == YGMeasureModeAtMost ? std::min(std::max(widest, width), whole) : whole;
  float line = 0, lines = 1;
  for (const float word : text.words) {
    if (line > 0 && line + word > used + 0.01f) ++lines, line = 0;
    line += word;
  }
  return {used, heightMode == YGMeasureModeExactly ? height : lines * kLine};
}
YGSize measure(YGNodeConstRef node, float width, YGMeasureMode widthMode, float height, YGMeasureMode heightMode) {
  ++measures;
  return sizeOf(*static_cast<Text*>(YGNodeGetContext(node)), width, widthMode, height, heightMode);
}
YGSize measureLeast(YGNodeConstRef node, float width, YGMeasureMode widthMode, float height, YGMeasureMode heightMode) {
  ++leastMeasures;
  return sizeOf(*static_cast<Text*>(YGNodeGetContext(node)), width, widthMode, height, heightMode);
}

using facebook::yoga::Dimension;
using facebook::yoga::StyleSizeLength;
StyleSizeLength sizeLength(const std::string& value) {
  if (value == "min-content") return StyleSizeLength::ofMinContent();
  if (value == "max-content") return StyleSizeLength::ofMaxContent();
  if (value == "fit-content") return StyleSizeLength::ofFitContent();
  const float number = std::stof(value);
  return value.back() == '%' ? StyleSizeLength::percent(number) : StyleSizeLength::points(number);
}
YGAlign alignment(const std::string& value) {
  if (value == "flex-start") return YGAlignFlexStart;
  if (value == "flex-end") return YGAlignFlexEnd;
  if (value == "center") return YGAlignCenter;
  if (value == "stretch") return YGAlignStretch;
  std::fprintf(stderr, "an alignment the trees do not hold: %s\n", value.c_str());
  std::exit(2);
}

std::vector<std::unique_ptr<Text>> texts;

void set(YGNodeRef node, const std::string& key, const std::string& value) {
  auto& style = facebook::yoga::resolveRef(node)->style();
  if (key == "width") style.setDimension(Dimension::Width, sizeLength(value));
  else if (key == "height") style.setDimension(Dimension::Height, sizeLength(value));
  else if (key == "minWidth") style.setMinDimension(Dimension::Width, sizeLength(value));
  else if (key == "maxWidth") style.setMaxDimension(Dimension::Width, sizeLength(value));
  else if (key == "minHeight") style.setMinDimension(Dimension::Height, sizeLength(value));
  else if (key == "maxHeight") style.setMaxDimension(Dimension::Height, sizeLength(value));
  else if (key == "flexBasis") style.setFlexBasis(sizeLength(value));
  else if (key == "flexGrow") YGNodeStyleSetFlexGrow(node, std::stof(value));
  else if (key == "flexShrink") YGNodeStyleSetFlexShrink(node, std::stof(value));
  else if (key == "alignSelf") YGNodeStyleSetAlignSelf(node, alignment(value));
  else if (key == "alignItems") YGNodeStyleSetAlignItems(node, alignment(value));
  else if (key == "direction") YGNodeStyleSetFlexDirection(node, value == "column" ? YGFlexDirectionColumn : YGFlexDirectionRow);
  else if (key == "justifyContent") YGNodeStyleSetJustifyContent(node, value == "center" ? YGJustifyCenter
      : value == "flex-end" ? YGJustifyFlexEnd : value == "space-around" ? YGJustifySpaceAround : YGJustifySpaceBetween);
  else if (key == "wrap") YGNodeStyleSetFlexWrap(node, YGWrapWrap);
  else if (key == "gap") YGNodeStyleSetGap(node, YGGutterAll, std::stof(value));
  else if (key == "padding") (value.back() == '%' ? YGNodeStyleSetPaddingPercent : YGNodeStyleSetPadding)(node, YGEdgeHorizontal, std::stof(value));
  else if (key == "marginLeft" || key == "marginRight") {
    const auto edge = key == "marginLeft" ? YGEdgeLeft : YGEdgeRight;
    if (value == "auto") YGNodeStyleSetMarginAuto(node, edge);
    else (value.back() == '%' ? YGNodeStyleSetMarginPercent : YGNodeStyleSetMargin)(node, edge, std::stof(value));
  }
  else if (key == "overflow") YGNodeStyleSetOverflow(node, YGOverflowHidden);
  else if (key == "boxSizing") YGNodeStyleSetBoxSizing(node, YGBoxSizingContentBox);
  else if (key == "position") YGNodeStyleSetPositionType(node, value == "absolute" ? YGPositionTypeAbsolute : YGPositionTypeRelative);
  else if (key == "left") YGNodeStyleSetPosition(node, YGEdgeLeft, std::stof(value));
  else if (key == "right") YGNodeStyleSetPosition(node, YGEdgeRight, std::stof(value));
  else if (key == "words") {
    auto text = std::make_unique<Text>();
    std::stringstream words(value);
    for (std::string word; std::getline(words, word, ',');) text->words.push_back(std::stof(word));
    YGNodeSetContext(node, text.get());
    texts.push_back(std::move(text));
    YGNodeSetMeasureFunc(node, measure);
    YGNodeSetMinContentMeasureFunc(node, measureLeast);
  } else {
    std::fprintf(stderr, "a property the trees do not hold: %s\n", key.c_str());
    std::exit(2);
  }
}

void print(YGNodeRef node, float x, float y, bool first) {
  const auto& layout = facebook::yoga::resolveRef(node)->getLayout();
  if (!first) x += YGNodeLayoutGetLeft(node), y += YGNodeLayoutGetTop(node);
  std::printf("%s%.3f,%.3f,%.3f,%.3f", first ? "" : " ", x, y, layout.dimension(Dimension::Width), layout.dimension(Dimension::Height));
  for (size_t at = 0; at < YGNodeGetChildCount(node); ++at) print(YGNodeGetChild(node, at), x, y, false);
}
void dirty(YGNodeRef node) {
  if (YGNodeHasMeasureFunc(node)) YGNodeMarkDirty(node);
  for (size_t at = 0; at < YGNodeGetChildCount(node); ++at) dirty(YGNodeGetChild(node, at));
}
}  // namespace

using Styles = std::vector<std::pair<std::string, std::string>>;
struct Box { size_t depth; Styles styles; YGNodeRef node = nullptr; };
struct Tree { YGNodeRef root; float width; std::vector<Box> boxes; };
const bool legacy = std::getenv("LEGACY");
YGConfigRef config;

YGNodeRef make(const Styles& styles) {
  const auto node = YGNodeNewWithConfig(config);
  if (!legacy) {
    YGNodeStyleSetFlexDirection(node, YGFlexDirectionRow);
    YGNodeStyleSetAlignContent(node, YGAlignStretch);
    YGNodeStyleSetFlexShrink(node, 1);
    YGNodeStyleSetPositionType(node, YGPositionTypeStatic);
  }
  for (const auto& [key, value] : styles)
    if (!legacy || value.find("content") == std::string::npos || key == "boxSizing" || key == "justifyContent") set(node, key, value);
  return node;
}
YGNodeRef build(std::vector<Box>& boxes, float width) {
  std::vector<YGNodeRef> path;
  for (auto& box : boxes) {
    box.node = make(box.styles);
    path.resize(box.depth);
    if (path.empty()) YGNodeStyleSetWidth(box.node, width);
    else YGNodeInsertChild(path.back(), box.node, YGNodeGetChildCount(path.back()));
    path.push_back(box.node);
  }
  return path.front();
}
void lay(YGNodeRef root, float width) {
  facebook::yoga::FORGET();
  YGNodeCalculateLayout(root, width, YGUndefined, YGDirectionLTR);
}
bool same(YGNodeRef one, YGNodeRef other) {
  const auto near = [](float a, float b) { return std::abs(a - b) < 0.05f; };
  const auto& layout = facebook::yoga::resolveRef(one)->getLayout();
  const auto& fresh = facebook::yoga::resolveRef(other)->getLayout();
  if (!near(YGNodeLayoutGetLeft(one), YGNodeLayoutGetLeft(other)) || !near(YGNodeLayoutGetTop(one), YGNodeLayoutGetTop(other)) ||
      !near(layout.dimension(Dimension::Width), fresh.dimension(Dimension::Width)) ||
      !near(layout.dimension(Dimension::Height), fresh.dimension(Dimension::Height))) return false;
  for (size_t at = 0; at < YGNodeGetChildCount(one); ++at)
    if (!same(YGNodeGetChild(one, at), YGNodeGetChild(other, at))) return false;
  return true;
}
int edits(std::vector<Tree>& trees, int count) {
  const char* const held = std::getenv("TOGETHER");
  const int together = held ? std::atoi(held) : 1;
  size_t wrong = 0, tried = 0, asked = 0;
  for (size_t at = 0; at < trees.size(); ++at) {
    auto& tree = trees[at];
    std::mt19937 random(static_cast<unsigned>(at));
    lay(tree.root, tree.width);
    for (int edit = 0; edit < count; ++edit) {
      // the changes before the last one of a commit, whose layout they wait for
      for (int beside = 1; beside < together; ++beside) {
        auto& other = tree.boxes[1 + random() % (tree.boxes.size() - 1)];
        if (YGNodeHasMeasureFunc(other.node)) continue;
        auto width = std::find_if(other.styles.begin(), other.styles.end(), [](const auto& each) { return each.first == "width"; });
        if (width == other.styles.end()) width = other.styles.insert(width, {"width", ""});
        width->second = std::to_string(20 + random() % 120);
        YGNodeStyleSetWidth(other.node, std::stof(width->second));
      }
      auto& box = tree.boxes[1 + random() % (tree.boxes.size() - 1)];
      auto style = std::find_if(box.styles.begin(), box.styles.end(), [](const auto& each) { return each.first == "words" || each.first == "width"; });
      if (style == box.styles.end()) style = box.styles.insert(style, {"width", ""});
      style->second = style->first == "words" ? std::to_string(5 + random() % 60) + ",20," + std::to_string(5 + random() % 90) : std::to_string(20 + random() % 120);
      const size_t before = measures + leastMeasures;
      if (style->first == "words") {
        auto& words = static_cast<Text*>(YGNodeGetContext(box.node))->words;
        words.clear();
        std::stringstream all(style->second);
        for (std::string word; std::getline(all, word, ',');) words.push_back(std::stof(word));
        YGNodeMarkDirty(box.node);
      } else YGNodeStyleSetWidth(box.node, std::stof(style->second));
      lay(tree.root, tree.width);
      asked += measures + leastMeasures - before;
      auto boxes = tree.boxes;
      const auto fresh = build(boxes, tree.width);
      lay(fresh, tree.width);
      ++tried;
      if (!same(tree.root, fresh)) {
        ++wrong;
        std::printf("tree %zu, %.0f wide, after edit %d\n", at, tree.width, edit);
        for (const auto& each : tree.boxes) {
          std::printf("%*s", static_cast<int>(each.depth) * 2 + 2, "");
          for (const auto& [key, value] : each.styles) std::printf("%s%s=%s ", &each == &box && key == style->first ? "[edited] " : "", key.c_str(), value.c_str());
          std::printf("\n");
        }
        std::printf("  kept  ");
        print(tree.root, 0, 0, true);
        std::printf("\n  fresh ");
        print(fresh, 0, 0, true);
        std::printf("\n");
        YGNodeFreeRecursive(fresh);
        break;
      }
      YGNodeFreeRecursive(fresh);
    }
  }
  std::fprintf(stderr, "%zu of %zu edits left another layout than one from scratch; %zu texts asked in all\n", wrong, tried, asked);
  return wrong != 0;
}

// makes each box of each page 77 wide in its turn and gives it its own width back, and names the pages that then stand
// elsewhere than new ones, with the first box and step of each
int editsOfAll(std::vector<Tree>& trees) {
  size_t wrong = 0;
  for (size_t at = 0; at < trees.size(); ++at) {
    auto& tree = trees[at];
    lay(tree.root, tree.width);
    size_t steps = 0;
    std::string first;
    for (size_t box = 1; box < tree.boxes.size(); ++box) {
      const auto& styles = tree.boxes[box].styles;
      const auto own = std::find_if(styles.begin(), styles.end(), [](const auto& each) { return each.first == "width"; });
      for (const bool isBack : {false, true}) {
        const std::string width = !isBack ? "77" : own == styles.end() ? "auto" : own->second;
        if (width == "auto") YGNodeStyleSetWidthAuto(tree.boxes[box].node);
        else set(tree.boxes[box].node, "width", width), facebook::yoga::resolveRef(tree.boxes[box].node)->markDirtyAndPropagate();
        lay(tree.root, tree.width);
        auto boxes = tree.boxes;
        if (!isBack) boxes[box].styles.push_back({"width", "77"});
        const auto fresh = build(boxes, tree.width);
        lay(fresh, tree.width);
        if (!same(tree.root, fresh)) {
          if (!steps++) first = std::to_string(box) + (isBack ? " back" : " at 77");
          if (std::getenv("SHOW")) std::printf("%zu %s: ", at, isBack ? "back" : "at 77"), print(tree.root, 0, 0, true), std::putchar('\n');
        }
        YGNodeFreeRecursive(fresh);
      }
    }
    if (steps) ++wrong, std::printf("%zu: %zu steps, first box %s\n", at, steps, first.c_str());
  }
  std::fprintf(stderr, "%zu of %zu pages left otherwise than new ones\n", wrong, trees.size());
  return wrong != 0;
}

int main(int argc, char** argv) {
  if (argc != 2) return std::fprintf(stderr, "Usage: lay <trees.lines>\n"), 2;
  config = YGConfigNew();
  YGConfigSetErrata(config, legacy ? YGErrataAll : YGErrataNone);
  YGConfigSetPointScaleFactor(config, 0);
  std::vector<Tree> trees;
  std::ifstream lines(argv[1]);
  float width = 0;
  for (std::string line; std::getline(lines, line);) {
    std::istringstream words(line);
    std::string word;
    words >> word;
    if (word == "tree") {
      words >> width;
      trees.push_back({nullptr, width, {}});
      continue;
    }
    Box box{std::stoul(word), {}};
    while (words >> word) {
      const auto at = word.find('=');
      box.styles.push_back({word.substr(0, at), word.substr(at + 1)});
    }
    trees.back().boxes.push_back(std::move(box));
  }
  for (auto& tree : trees) tree.root = build(tree.boxes, tree.width);
  if (const char* count = std::getenv("EDITS")) return std::string(count) == "all" ? editsOfAll(trees) : edits(trees, std::atoi(count));
  const char* repeat = std::getenv("REPEAT");
  const int rounds = repeat ? std::atoi(repeat) : 1;
  // CHANGE=one changes one text a round, each in its turn, and not all of them
  const char* change = std::getenv("CHANGE");
  const bool onlyOne = change && std::string(change) == "one";
  const auto begun = std::chrono::steady_clock::now();
  for (int round = 0; round < rounds; ++round) {
    for (const auto& tree : trees) {
      if (round && onlyOne) {
        std::vector<YGNodeRef> texts;
        for (const auto& box : tree.boxes) if (YGNodeHasMeasureFunc(box.node)) texts.push_back(box.node);
        YGNodeMarkDirty(texts[static_cast<size_t>(round) * 7 % texts.size()]);
      } else if (round) dirty(tree.root);
      lay(tree.root, tree.width);
    }
  }
  const double took = std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - begun).count();
  if (!repeat) for (const auto& tree : trees) print(tree.root, 0, 0, true), std::putchar('\n');
  std::fprintf(stderr, "a node is %zu bytes; %zu trees, a text asked %zu times for its size and %zu for its least width; %.1f ms\n",
               sizeof(facebook::yoga::Node), trees.size(), measures, leastMeasures, took);
}
