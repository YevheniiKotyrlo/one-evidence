// Draws random pages with One's own core, built for the desktop: four SVG files, each as an <img>, a border, a mask and a
// background, in elements that come, change and go while the files load in any order. Prints a line a page: its seed, how
// many rasters it made of an SVG, whether an <img> and a border ever took one file, the screen's scale, and the sum of
// each picture it drew. Stands in for closure/host.cpp (pictures-check.sh).
// Usage: abi <first page> <pages> [<file>], which writes the pictures of the first page alone there
#include "../core/core.h"
#include "../core/css.h"
#include "../peach_core_mount.h"
#include "../peach_core_css.h"
#include "peach_core_closure.h"
#include "../../native/core/style/style_entries.h"
#include "../../native/paint/svg_image.h"
#include <cstdio>
#include <cstdlib>
#include <map>
#include <random>
#include <set>
#include <source_location>
#include <string>
#include <string_view>
#include <vector>

extern "C" double peach_host_now() { return 0; }
extern "C" peach_status peach_closure_pixels(peach_core*, peach_surface, const uint8_t**, size_t*);

namespace {
using Styles = std::vector<std::pair<std::string, std::string>>;

void check(bool value, std::source_location location = std::source_location::current()) {
  if (value) return;
  std::fprintf(stderr, "failed at line %u\n", location.line());
  std::exit(1);
}

const std::vector<std::pair<std::string, std::string>> files = {
    {"whole.svg", R"svg(<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="#2a6"/><circle cx="15" cy="15" r="11" fill="#e42"/></svg>)svg"},
    {"part.svg", R"svg(<svg xmlns="http://www.w3.org/2000/svg" width="33.4" height="21.7" viewBox="0 0 100 65"><path d="M4 60 L50 5 L96 60 Z" fill="#137" fill-opacity=".7"/></svg>)svg"},
    {"soft.svg", R"svg(<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><defs><filter id="b"><feGaussianBlur stdDeviation="3"/></filter><linearGradient id="g"><stop stop-color="#fd0"/><stop offset="1" stop-color="#07c"/></linearGradient></defs><rect x="10" y="10" width="44" height="44" fill="url(#g)" filter="url(#b)"/></svg>)svg"},
    {"cut.svg#m", R"svg(<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><mask id="m" maskContentUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".45" fill="white"/></mask><rect width="50" height="50" fill="#808"/></svg>)svg"},
};

struct Page {
  static constexpr int width = 240, height = 180;
  std::mt19937 random;
  peach_core* core = nullptr;
  peach_surface surface{};
  peach_txn* txn = nullptr;
  peach_node root{};
  struct Item { peach_node node; bool image; };
  std::vector<Item> items;
  std::vector<std::pair<peach_resource, std::string>> asked;
  double now = 0;
  std::FILE* kept = nullptr;
  std::string told;
  // no <img> and border take one file
  bool split = false;
  // the step each file is there at
  int there[4]{};
  std::set<std::string> shown, bordering;

  int pick(int below) { return int(random() % unsigned(below)); }
  std::string px(int from, int to) { return std::to_string(from + pick(to - from)) + "px"; }

  void style(peach_node node, const Styles& declarations, std::string_view tag) {
    std::vector<uint8_t> record;
    const auto word = [&](uint32_t value) {
      const auto* bytes = reinterpret_cast<const uint8_t*>(&value);
      record.insert(record.end(), bytes, bytes + sizeof value);
    };
    const auto text = [&](std::string_view value) {
      word(uint32_t(value.size()));
      record.insert(record.end(), value.begin(), value.end());
    };
    word(1 | 16);
    text(tag);
    word(uint32_t(declarations.size()));
    for (const auto& [name, value] : declarations) { text(name); word(0); text(value); }
    check(peach_txn_css_element(txn, node, record.data(), record.size()) == PEACH_OK);
  }

  Styles looks(bool image) {
    Styles made{{"position", "absolute"}, {"left", px(0, 180)}, {"top", px(0, 130)}, {"width", px(12, 100)}, {"height", px(12, 80)}};
    const auto url = [&] { return "url(" + files[pick(int(files.size()))].first + ")"; };
    if (!image && pick(2)) made.push_back({"background-color", pick(2) ? "#c33" : "#39c"});
    if (!image && pick(2)) made.push_back({"background-image", url()});
    if (pick(3) == 0) made.push_back({"mask-image", url()});
    if (pick(3) == 0) {
      made.push_back({"border", px(4, 12) + " solid #222"});
      const auto file = "url(" + files[split ? 2 + pick(2) : pick(4)].first + ")";
      bordering.insert(file);
      made.push_back({"border-image", file + " " + std::to_string(4 + pick(8))});
    }
    if (image && pick(2)) made.push_back({"object-fit", pick(2) ? "contain" : "cover"});
    if (pick(6) == 0) made.push_back({"opacity", "0.6"});
    return made;
  }

  void show(peach_node node) {
    peach_resource resource{};
    const auto& name = files[split ? pick(2) : pick(4)].first;
    shown.insert("url(" + name + ")");
    check(peach_resource_create(core, name.data(), name.size(), &resource) == PEACH_OK);
    check(peach_txn_set_image(txn, node, resource) == PEACH_OK);
    peach_resource_release(core, resource);
  }

  void change() {
    check(peach_txn_begin(core, surface, &txn) == PEACH_OK);
    for (int at = 1 + pick(3); at > 0; --at) {
      const int what = pick(6);
      if (items.empty() || what < 3) {
        Item made{{}, pick(2) == 0};
        check(peach_txn_create(txn, made.image ? PEACH_NODE_IMAGE : PEACH_NODE_BOX, &made.node) == PEACH_OK);
        check(peach_txn_insert(txn, root, made.node, PEACH_NODE_NONE) == PEACH_OK);
        style(made.node, looks(made.image), made.image ? "img" : "div");
        if (made.image) show(made.node);
        items.push_back(made);
        continue;
      }
      const int which = pick(int(items.size()));
      const auto item = items[which];
      if (what == 3) {
        check(peach_txn_remove(txn, item.node) == PEACH_OK);
        items.erase(items.begin() + which);
      } else if (what == 4 && item.image) show(item.node);
      else style(item.node, looks(item.image), item.image ? "img" : "div");
    }
    check(peach_txn_commit(txn) == PEACH_OK);
  }

  void arrive(int step) {
    for (size_t which = 0; which < files.size(); ++which) {
      if (there[which] > step) continue;
      const auto& [file, text] = files[which];
      for (size_t at = 0; at < asked.size();) {
        const auto [resource, name] = asked[at];
        if (name != file) { ++at; continue; }
        asked.erase(asked.begin() + at);
        peach_core_resource_ready(core, resource, reinterpret_cast<const uint8_t*>(text.data()), text.size());
      }
    }
  }

  void draw() {
    check(peach_core_frame(core, surface, now += 16) == PEACH_OK);
    const uint8_t* bytes = nullptr;
    size_t length = 0;
    check(peach_closure_pixels(core, surface, &bytes, &length) == PEACH_OK && length);
    uint64_t sum = 1469598103934665603ull;
    for (size_t at = 0; at < length; ++at) sum = (sum ^ bytes[at]) * 1099511628211ull;
    char line[24];
    std::snprintf(line, sizeof line, " %016llx", static_cast<unsigned long long>(sum));
    told += line;
    if (kept) std::fwrite(bytes, 1, length, kept);
  }

  void play(unsigned seed) {
    random.seed(seed);
    peach_host_services services{};
    services.user = this;
    services.load_resource = [](void* user, peach_resource resource, const char* url, size_t length) {
      static_cast<Page*>(user)->asked.emplace_back(resource, std::string(url, length));
    };
    check(peach_core_create(&services, &core) == PEACH_OK);
    peach_device device{};
    device.personality = pick(2) ? PEACH_PERSONALITY_ANDROID : PEACH_PERSONALITY_IOS;
    device.width = width; device.height = height; device.scale = 1 + pick(3);
    check(peach_surface_create(core, &device, &surface) == PEACH_OK);
    check(peach_txn_begin(core, surface, &txn) == PEACH_OK);
    check(peach_txn_create(txn, PEACH_NODE_BOX, &root) == PEACH_OK);
    style(root, {{"display", "block"}, {"position", "relative"}, {"width", "240px"}, {"height", "180px"}, {"background-color", "white"}}, "div");
    check(peach_surface_set_root(core, surface, root) == PEACH_OK);
    check(peach_txn_commit(txn) == PEACH_OK);
    split = pick(2);
    for (int& step : there) step = pick(14);
    const long before = peach_paint::svgRasters;
    for (int step = 0; step < 14; ++step) {
      if (pick(3)) change();
      arrive(step);
      if (pick(3)) draw();
    }
    draw();
    draw();
    bool both = false;
    for (const auto& file : shown) both |= bordering.contains(file);
    std::printf("%u %ld %d %d%s\n", seed, peach_paint::svgRasters - before, both, int(device.scale), told.c_str());
    peach_core_destroy(core);
  }
};
}  // namespace

int main(int argc, char** argv) {
  if (argc < 3) return 2;
  const unsigned first = unsigned(std::atoi(argv[1])), pages = unsigned(std::atoi(argv[2]));
  for (unsigned seed = first; seed < first + pages; ++seed) {
    Page page;
    if (argc > 3) page.kept = std::fopen(argv[3], "wb");
    page.play(seed);
    if (page.kept) std::fclose(page.kept);
  }
}
