// Asks One's own PeachBackground.read, built for the desktop, for what Android draws of random boxes as their styles change,
// and One's own mount for the revision that makes Android ask again. A color a background-clip ends early is handed over with
// the edges css gives it, and an edge that moves makes a new revision. A box without such a clip and without a blend mode is
// handed over word for word as by any other build, which the two sums at the end tell.
// It stands in for closure/host.cpp beside HoistedCheck.cpp, whose page and stand-in for Java it takes.
#define main hoistedMain
#include "HoistedCheck.cpp"
#undef main

// clips by text, inline pieces and masks, which the desktop core leaves out, are no part of this
namespace peach_core_impl {
void painterBackgroundTextPaint(peach_core*, int, std::vector<double>&) {}
// whether the box is an inline one that wraps, whose lines clip its color
bool wraps = false;
bool painterInlineFillClip(peach_core*, int, std::vector<double>&) { return wraps; }
void painterLayerMasks(peach_core*, int, std::vector<double>&) {}
}

namespace {
struct Doubles : _jdoubleArray { std::vector<double> values; };
const JNINativeInterface kReads = [] {
  JNINativeInterface jni = kJni;
  jni.NewDoubleArray = [](JNIEnv*, jsize count) -> jdoubleArray { auto* made = new Doubles; made->values.resize(count); return made; };
  jni.SetDoubleArrayRegion = [](JNIEnv*, jdoubleArray array, jsize from, jsize count, const jdouble* in) {
    std::copy_n(in, count, static_cast<Doubles*>(array)->values.begin() + from);
  };
  return jni;
}();

struct Look {
  int border[4], padding[4];
  int clip = 0;
  bool filled = true, blended = false;
};
const char* const kSides[] = {"top", "right", "bottom", "left"};
const char* const kClips[] = {"border-box", "padding-box", "content-box"};

std::vector<double> words(Page& page, peach_node box) {
  page.env.functions = &kReads;
  auto* made = static_cast<Doubles*>(Java_dev_peach_core_PeachBackground_read(&page.env, nullptr,
      reinterpret_cast<jlong>(page.core), jlong(box)));
  page.env.functions = &kJni;
  std::vector<double> out;
  if (made) out = std::move(made->values);
  delete made;
  return out;
}
uint64_t revision(Page& page, peach_node box) {
  struct Seen { peach_node node; uint64_t revision; } seen{box, 0};
  Page::ok(peach_core_impl::readMount(page.core, page.surface, [](void* user, const peach_mount_node* node) {
    auto& seen = *static_cast<Seen*>(user);
    if (node->node == seen.node) seen.revision = node->background_revision;
  }, &seen, false, false, nullptr, nullptr), __LINE__);
  return seen.revision;
}
uint64_t mixed(uint64_t sum, uint64_t word) { return (sum ^ word) * 1099511628211ull; }
}

int main() {
  int wrongModes = 0, wrongEdges = 0, stale = 0, needless = 0, clipped = 0, plain = 0, blends = 0;
  uint64_t plainSum = 14695981039346656037ull, restSum = plainSum, blendSum = plainSum, revisedSum = plainSum;
  for (uint32_t seed = 1; seed <= 300; ++seed) {
    std::mt19937 dice(seed);
    const auto roll = [&](int sides) { return int(dice() % uint32_t(sides)); };
    Page page;
    const auto box = page.box(page.root, {{"width", "100px"}, {"height", "60px"}});
    page.commit();
    page.frame();
    Look look;
    Style extras;
    std::vector<double> before;
    uint64_t revised = 0;
    bool wasPlain = false;
    std::array<double, 4> edgesBefore{-1, -1, -1, -1};
    for (int step = 0; step < 30; ++step) {
      // half the steps change the color alone
      const bool colorAlone = step > 0 && roll(2);
      if (!colorAlone) {
        for (int side = 0; side < 4; ++side) { look.border[side] = roll(3) ? roll(7) : 0; look.padding[side] = roll(3) ? roll(13) : 0; }
        look.clip = roll(2) ? 0 : 1 + roll(2);
        extras.clear();
        if (!roll(3)) extras.emplace_back("background-image", "linear-gradient(red, blue)");
        look.blended = !extras.empty() && !roll(3);
        if (look.blended) {
          extras.front().second = "linear-gradient(red, blue), linear-gradient(blue, red)";
          extras.emplace_back("background-blend-mode", "multiply, screen");
        }
        if (!roll(4)) extras.emplace_back("box-shadow", "0 2px 4px black");
        if (!roll(5)) extras.emplace_back("filter", "blur(3px)");
        if (!roll(5)) extras.emplace_back("clip-path", "inset(4px)");
        if (!roll(3)) for (const char* corner : {"top-left", "top-right", "bottom-right", "bottom-left"})
          extras.emplace_back(std::string("border-") + corner + "-radius", std::to_string(1 + roll(20)) + "px");
      }
      look.filled = colorAlone ? look.filled : roll(5) > 0;
      Style style{{"width", "100px"}, {"height", "60px"}, {"background-clip", kClips[look.clip]}};
      for (int side = 0; side < 4; ++side) {
        const std::string name = kSides[side];
        style.emplace_back("border-" + name + "-width", std::to_string(look.border[side]) + "px");
        style.emplace_back("border-" + name + "-style", "solid");
        style.emplace_back("border-" + name + "-color", "rgba(0, 0, 0, 0.5)");
        style.emplace_back("padding-" + name, std::to_string(look.padding[side]) + "px");
      }
      style.insert(style.end(), extras.begin(), extras.end());
      style.emplace_back("background-color", look.filled ? "rgb(" + std::to_string(roll(256)) + ", 80, 160)" : "transparent");
      at = "seed " + std::to_string(seed) + ", step " + std::to_string(step);
      page.begin();
      page.style(box, style);
      page.commit();
      page.frame();
      const auto said = words(page, box);
      const auto now = revision(page, box);
      const auto* d = page.core->table->doubles(page.slot(box));
      std::array<double, 4> edges{};
      const bool ends = look.clip > 0;
      if (ends) for (int side = 0; side < 4; ++side)
        edges[side] = (look.border[side] + (look.clip == 2 ? look.padding[side] : 0)) / d[side % 2 ? peach_scene::kWidth : peach_scene::kHeight];
      std::vector<double> told, rest, modes;
      for (size_t index = 0; index + 1 < said.size();) {
        const size_t length = size_t(said[index + 1]);
        // the mode of the layer after it, which One 3.26.3 has no word for
        if (int(said[index]) == 26) {
          modes.push_back(said[index + 2]);
          index += 2 + length;
          continue;
        }
        auto& into = int(said[index]) == int(peach_composite::kPaintFillItem) ? told : rest;
        into.insert(into.end(), said.begin() + index + (&into == &told ? 2 : 0), said.begin() + index + 2 + length);
        index += 2 + length;
      }
      const auto sum = [&](uint64_t& into, const std::vector<double>& of) {
        for (const double word : of) into = mixed(into, std::bit_cast<uint64_t>(word));
      };
      const bool again = step > 0 && now != revised;
      // the lowest layer first
      const std::vector<double> wanted = look.blended ? std::vector<double>{double(SkBlendMode::kScreen), double(SkBlendMode::kMultiply)}
                                                        : std::vector<double>{};
      if (modes != wanted && ++wrongModes <= 3) std::printf("MODES, %s: %zu told\n", at.c_str(), modes.size());
      if (look.blended) ++blends, sum(blendSum, rest);
      if (!look.clip && !look.blended) {
        ++plain;
        sum(plainSum, said);
        if (wasPlain) revisedSum = mixed(revisedSum, again);
      } else if (look.clip) {
        ++clipped;
        sum(restSum, rest);
        const bool right = ends ? told.size() == 4 && std::ranges::equal(told, edges, [](double a, double b) { return std::abs(a - b) < 1e-9; }) : told.empty();
        // a clear color draws nothing, whatever its edges
        const bool shows = look.filled;
        if (shows && !right && ++wrongEdges <= 3) std::printf("EDGES, %s: %zu told\n", at.c_str(), told.size());
        if (step > 0 && shows && edges != edgesBefore && !again && ++stale <= 3) std::printf("STALE, %s\n", at.c_str());
      }
      if (step > 0 && colorAlone && said == before && again) ++needless;
      wasPlain = !look.clip && !look.blended;
      before = said;
      revised = now;
      edgesBefore = edges;
    }
  }
  // looks whose edges One 3.26.3 tells nothing of and that stay so: a color its lines clip, and one that scrolls with its box
  int kept = 0;
  {
    at = "a color that stays as it was";
    Page page;
    const Style bordered{{"width", "100px"}, {"height", "60px"}, {"border", "4px solid black"}, {"background-color", "red"}};
    auto wrapped = bordered, scrolled = bordered, around = bordered;
    wrapped.insert(wrapped.end(), {{"padding", "6px"}, {"background-clip", "padding-box"}});
    scrolled.insert(scrolled.end(), {{"overflow", "auto"}, {"background-attachment", "local"}});
    around.insert(around.end(), {{"overflow", "auto"}, {"background-attachment", "local"}, {"background-clip", "border-area"}});
    const auto line = page.box(page.root, wrapped), list = page.box(page.root, scrolled), area = page.box(page.root, around);
    for (const auto scroller : {list, area}) page.box(scroller, {{"height", "300px"}});
    page.commit();
    page.frame();
    const auto toldEdges = [&](peach_node box) {
      const auto said = words(page, box);
      for (size_t index = 0; index + 1 < said.size(); index += 2 + size_t(said[index + 1]))
        if ((int(said[index]) & 0xff) == int(peach_composite::kPaintFillItem) && said[index + 1] > 0) return true;
      return false;
    };
    peach_core_impl::wraps = true;
    kept += toldEdges(line);
    peach_core_impl::wraps = false;
    kept += toldEdges(list) + toldEdges(area);
  }
  // boxes that draw nothing, which need no view of their own whatever their background-clip
  int drawn = 0;
  {
    at = "a box that draws nothing";
    Page page;
    std::vector<peach_node> bare;
    for (const char* clip : kClips) for (const char* padding : {"0px", "6px"})
      bare.push_back(page.box(page.root, {{"width", "100px"}, {"height", "60px"}, {"padding", padding}, {"background-clip", clip}}));
    page.commit();
    page.frame();
    for (const auto box : bare) drawn += revision(page, box) != 0;
  }
  // a layout alone moves the edges of this box, whose shadow keeps them out of the sum that is its revision
  bool widened = false;
  {
    at = "a box its parent makes wider";
    Page page;
    const auto holder = page.box(page.root, {{"width", "100px"}});
    const auto box = page.box(holder, {{"width", "100%"}, {"height", "60px"}, {"border", "4px solid black"},
        {"background-clip", "padding-box"}, {"background-color", "red"}, {"box-shadow", "0 2px 4px black"}});
    page.commit();
    page.frame();
    const auto revised = revision(page, box);
    const double narrow = page.doubles(page.slot(box))[peach_scene::kWidth];
    page.begin();
    page.style(holder, {{"width", "200px"}});
    page.commit();
    page.frame();
    const double wide = page.doubles(page.slot(box))[peach_scene::kWidth];
    const auto said = words(page, box);
    for (size_t index = 0; index + 1 < said.size(); index += 2 + size_t(said[index + 1]))
      if (int(said[index]) == int(peach_composite::kPaintFillItem) && said[index + 1] == 4)
        widened = wide > narrow && std::abs(said[index + 3] - 4 / wide) < 1e-9 && revision(page, box) != revised;
  }
  std::printf("a box its parent makes wider is read again with its new edges: %s\n", widened ? "yes" : "no");
  std::printf("%d of 6 boxes that draw nothing ask for a view\n", drawn);
  std::printf("%d of 3 colors that have to stay as they were are told edges\n", kept);
  std::printf("%d looks whose color ends early: %d without css's edges, %d whose edges moved unseen, what else they hold %016llx\n",
      clipped, wrongEdges, stale, (unsigned long long)restSum);
  std::printf("%d looks without such a clip: the same words where %016llx, new revisions at the same changes where %016llx\n", plain,
      (unsigned long long)plainSum, (unsigned long long)revisedSum);
  std::printf("%d blended looks: %d without css's modes, what else they hold %016llx\n%d colors that changed alone made Android read a background again\n",
      blends, wrongModes, (unsigned long long)blendSum, needless);
  const bool failed = drawn || kept || wrongModes || wrongEdges || stale || !widened;
  std::printf(failed ? "failed\n" : "passed\n");
  return failed;
}
