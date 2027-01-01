// Plays drawn pages of raised boxes on which most frames move, turn or grow few boxes, as an animation does, between
// scrolls, changes of style and boxes that come, go or move in the tree, and prints one number over which views stood after every
// change, so two commits print the same where nothing differs. With IOS=1 the pages stand on an iPhone's surface, and the
// number is one over every word its host is handed. With COST=1 it times a frame that turns one box instead, among BOXES
// of them.
// Its page is that of HoistedCheck.cpp, which hoisted-check.sh lays beside it.
#include <algorithm>
#include <functional>
#include <set>
#define main hoistedMain
#include "HoistedCheck.cpp"
#undef main

namespace {
Style shifted(Style style, int x, int y) {
  std::erase_if(style, [](const auto& each) { return each.first == "transform"; });
  style.emplace_back("transform", "translate(" + std::to_string(x) + "px, " + std::to_string(y) + "px)");
  return style;
}

Style grown(Style style, int width) {
  std::erase_if(style, [](const auto& each) { return each.first == "width"; });
  style.emplace_back("width", std::to_string(width) + "px");
  return style;
}

Style turnedBy(Style style, int degrees) {
  std::erase_if(style, [](const auto& each) { return each.first == "transform"; });
  style.emplace_back("transform", "rotate(" + std::to_string(degrees) + "deg)");
  return style;
}

// an iphone's host takes what changed of its layers as numbers
struct ApplePage : Page {
  ApplePage() : Page(PEACH_PERSONALITY_IOS) {}
  void shows(const std::string& what) {
    at = what;
    ++frames;
    ok(peach_layers_read(core, surface, [](void*, const double* values, size_t count) {
      sent += long(count);
      for (size_t word = 0; word < count; ++word) stands = (stands ^ std::bit_cast<uint64_t>(values[word])) * 1099511628211ull;
    }, nullptr, nullptr), __LINE__);
  }
};

template <typename Drawn> void turning(uint32_t seed) {
  std::mt19937 dice(seed);
  const auto roll = [&](int sides) { return int(dice() % uint32_t(sides)); };
  Drawn page;
  page.judges = false;
  std::map<peach_node, Style> styled;
  std::vector<peach_node> scrollers, holders, boxes;
  // a turned box, or one painted past what it stands in, is asked in every read, and so is all that holds it. half of the
  // pages begin with no turned box, and on a quarter of them nothing is positioned
  const bool turned = roll(2), plain = !roll(4);
  const auto add = [&](peach_node parent, const Style& style) {
    const auto made = page.box(parent, style);
    styled[made] = style;
    return made;
  };
  const auto look = [&] {
    Style style = plain ? Style{} : kLooks[roll(std::size(kLooks))];
    for (const char* side : {"width", "height"}) style.emplace_back(side, std::to_string(1 + roll(30)) + "px");
    style.emplace_back("background-color", "red");
    if (turned && !plain && !roll(8)) style.emplace_back("transform", "rotate(30deg)");
    return style;
  };
  const auto fill = [&](peach_node row) {
    auto parent = row;
    for (int depth = plain ? 0 : roll(4); depth > 0; --depth) holders.push_back(parent = add(parent, kWrappers[roll(std::size(kWrappers))]));
    for (int count = 1 + roll(3); count > 0; --count) boxes.push_back(add(parent, look()));
  };
  const auto scroller = [&](peach_node parent, const char* height, int rows) {
    Style style{{"height", height}, {"overflow-y", "auto"}};
    if (!plain && roll(2)) style.emplace_back("position", "relative");
    const auto made = add(parent, style);
    scrollers.push_back(made);
    for (int index = 0; index < rows; ++index) {
      const auto row = add(made, plain || roll(3) ? Style{{"height", "40px"}} : Style{{"height", "40px"}, {"position", "relative"}});
      holders.push_back(row);
      fill(row);
    }
  };
  const auto within = [&](peach_node node) {
    std::set<peach_node> all;
    page.walk(page.slot(node), false, [&](int at, bool) { all.insert(page.core->table->handle(at)); });
    return all;
  };
  // unless it takes the last few with it, which the steps after it move
  const auto leaves = [&](peach_node node) {
    const auto all = within(node);
    const auto goes = [&](peach_node at) { return all.contains(at); };
    if (std::ranges::count_if(holders, std::not_fn(goes)) < 5 || std::ranges::count_if(boxes, std::not_fn(goes)) < 5) return;
    for (auto* each : {&scrollers, &holders, &boxes}) std::erase_if(*each, goes);
    page.remove(node);
  };
  // into another holder or among its own siblings, with all that stands in it
  const auto moves = [&](peach_node node) {
    const auto parent = page.core->table->handle(page.integers(page.slot(node))[peach_scene::kParent]);
    const auto into = roll(2) ? parent : holders[roll(int(holders.size()))];
    if (within(node).contains(into)) return;
    std::vector<peach_node> before{PEACH_NODE_NONE};
    for (int child = page.integers(page.slot(into))[peach_scene::kFirstChild]; child >= 0; child = page.integers(child)[peach_scene::kNextSibling])
      if (const auto sibling = page.core->table->handle(child); sibling != node) before.push_back(sibling);
    Page::ok(peach_txn_insert(page.txn, into, node, before[roll(int(before.size()))]), __LINE__);
  };
  scroller(page.root, "300px", 70);
  if (roll(2)) scroller(holders[roll(int(holders.size()))], "80px", 20);
  // a scroller among many boxes that stand beside it
  if (plain || roll(2)) {
    const auto among = add(roll(2) ? page.root : holders[roll(int(holders.size()))], {});
    const int before = roll(20);
    for (int index = 0; index < 20; ++index) {
      if (index == before) scroller(among, "60px", 12);
      boxes.push_back(add(among, look()));
    }
  }
  fill(page.root);
  page.commit();
  const std::string name = "seed " + std::to_string(seed);
  page.shows(name + ", mounted");
  for (int step = 0; step < 60; ++step) {
    const std::string which = name + ", step " + std::to_string(step);
    const int act = roll(14);
    if (act < 2) {
      const auto moved = scrollers[roll(int(scrollers.size()))];
      const int from = int(page.doubles(page.slot(moved))[peach_scene::kScrollY]), reach = int(page.reach(moved));
      // a scroll of less than half the scroller's height changes nothing until something else does
      page.scroll(moved, double(roll(2) ? std::clamp(from + roll(41) - 20, 0, reach) : roll(reach + 1)));
      page.shows(which + ", scrolled");
      continue;
    }
    // an animation of one to three boxes, a frame each step, now and then of a holder or a scroller with all in it
    if (act < 10) {
      std::vector<peach_node> moving;
      // now and then a hundred move at once, so frames of few changes and of many follow each other
      for (int count = roll(6) ? 1 + roll(3) : 100; count > 0; --count)
        moving.push_back(roll(4) ? boxes[roll(int(boxes.size()))] : roll(5) ? holders[roll(int(holders.size()))] : scrollers[roll(int(scrollers.size()))]);
      const int far = roll(3) ? 40 : 1500;
      // boxes that grow have their parents visited, whose answers may then be kept as what holds them turns
      const int how = roll(6);
      for (int frame = 0; frame < 4; ++frame) {
        page.begin();
        for (const auto box : moving)
          page.style(box, styled[box] = how == 0 ? turnedBy(styled[box], 30 * roll(12))
              : how == 1 ? grown(styled[box], 1 + roll(60)) : shifted(styled[box], roll(20), roll(2 * far) - far));
        page.commit();
        page.shows(which + ", moved");
      }
      continue;
    }
    page.begin();
    const auto some = roll(3) ? boxes[roll(int(boxes.size()))] : holders[roll(int(holders.size()))];
    if (act == 10 && !roll(3)) scroller(holders[roll(int(holders.size()))], "50px", 6);
    else if (act == 10) fill(holders[roll(int(holders.size()))]);
    else if (act == 12) leaves(some);
    else if (act == 13) moves(some);
    else { const auto box = boxes[roll(int(boxes.size()))]; page.style(box, styled[box] = look()); }
    page.commit();
    page.shows(which + ", changed");
  }
}

// `further` boxes are painted by an element further up than their parent, `own` ones by their parent, a stacking context
void turned(const char* what, int further, int own, bool wide) {
  at = what;
  Page page;
  const auto list = page.box(page.root, {{"height", "300px"}, {"overflow-y", "auto"}});
  const auto body = page.box(list, {{"height", "900px"}, {"position", "relative"}});
  const Style look{{"width", "40px"}, {"height", "40px"}, {"background-color", "blue"}, {"position", "absolute"}};
  const auto turning = page.box(body, look);
  const Style dot{{"position", "absolute"}, {"width", "6px"}, {"height", "6px"}, {"background-color", "teal"}};
  const auto plain = page.box(body, {});
  for (int index = 0; index < further; ++index) page.box(wide ? page.box(plain, {}) : plain, dot);
  const auto painter = page.box(body, {{"position", "absolute"}, {"width", "300px"}, {"height", "300px"}, {"z-index", "0"}});
  for (int index = 0; index < own; ++index) page.box(painter, dot);
  page.commit();
  page.shows(at);
  std::vector<double> took;
  for (int step = 1; step <= 600; ++step) {
    page.begin();
    page.style(turning, shifted(look, step % 20, 0));
    page.commit();
    const auto began = std::chrono::steady_clock::now();
    page.frame();
    took.push_back(std::chrono::duration<double, std::micro>(std::chrono::steady_clock::now() - began).count());
  }
  std::ranges::sort(took);
  std::printf("one box turns beside %s: %.1f us a frame\n", what, took[took.size() / 10]);
}

// what a frame costs that the change is not for: many boxes turn at once, a box above grows and moves all the others, and a
// whole page of boxes comes in
void others(int count, bool raised) {
  const std::string kind = std::to_string(count) + (raised ? " raised boxes" : " flat boxes");
  at = kind;
  Page page;
  const auto list = page.box(page.root, {{"height", "300px"}, {"overflow-y", "auto"}});
  const auto body = page.box(list, {{"position", "relative"}});
  const auto above = page.box(body, {{"height", "10px"}});
  const Style dot{{"width", "6px"}, {"height", "6px"}, {"background-color", "teal"}, {"position", raised ? "relative" : "static"}};
  const auto told = [&](const std::string& what, auto change) {
    // ONLY=<words> plays the one case that begins with them, for a count of its instructions
    if (const char* only = std::getenv("ONLY"); only && !what.starts_with(only)) return;
    // FRAMES=0 stops where the frames begin, for a count of what comes before them
    const int frames = std::getenv("FRAMES") ? std::atoi(std::getenv("FRAMES")) : 200;
    std::vector<double> took;
    for (int step = 1; step <= frames; ++step) {
      page.begin();
      change(step);
      page.commit();
      const auto began = std::chrono::steady_clock::now();
      page.frame();
      took.push_back(std::chrono::duration<double, std::micro>(std::chrono::steady_clock::now() - began).count());
    }
    if (took.empty()) return;
    std::ranges::sort(took);
    std::printf("%s: %.1f us a frame\n", what.c_str(), took[took.size() / 10]);
  };
  std::vector<peach_node> boxes;
  peach_node holder = page.box(body, {});
  for (int index = 0; index < count; ++index) boxes.push_back(page.box(holder, dot));
  page.commit();
  page.shows(at);
  for (const int many : std::set{1, 16, 64, 65, 300, count})
    if (many <= count) told(std::to_string(many) + " of " + kind + " turn", [&](int step) {
      for (int index = 0; index < many; ++index) page.style(boxes[index], shifted(dot, step % 20, 0));
    });
  for (const int few : {1, 2, 3})
    told(std::to_string(few) + " between all of " + kind + " turn", [&](int step) {
      for (int index = 0; index < (step % (few + 1) ? 1 : count); ++index) page.style(boxes[index], shifted(dot, step % 20, 0));
    });
  told("a box above " + kind + " grows", [&](int step) { page.style(above, {{"height", std::to_string(10 + step % 20) + "px"}}); });
  told(kind + " come in and leave by turns", [&](int step) {
    if (step % 2) return page.remove(holder);
    holder = page.box(body, {});
    for (int index = 0; index < count; ++index) page.box(holder, dot);
  });
}
}

int main() {
  if (std::getenv("COST")) {
    const int count = std::getenv("BOXES") ? std::atoi(std::getenv("BOXES")) : 1200;
    others(count, false);
    others(count, true);
    if (std::getenv("COST_OTHERS")) return 0;
    turned("nothing", 0, 0, false);
    turned("300 boxes painted further up", 300, 0, false);
    turned("600 boxes painted further up", 600, 0, false);
    turned("1200 boxes painted further up", 1200, 0, false);
    turned("1200 boxes painted further up, each in a box of its own", 1200, 0, true);
    turned("1200 boxes painted by their parent", 0, 1200, false);
    return 0;
  }
  const uint32_t from = std::getenv("FROM") ? uint32_t(std::atoi(std::getenv("FROM"))) : 0;
  const bool apple = std::getenv("IOS");
  for (uint32_t seed = from; seed < from + 50; ++seed) apple ? turning<ApplePage>(seed) : turning<Page>(seed);
  std::printf("pages %u to %u: %ld frames, %ld %s, ", from, from + 49, frames, sent, apple ? "numbers handed to the host" : "nodes sent");
  if (!apple) std::printf("%ld views held, ", held);
  std::printf("the same %s where %016llx\npassed\n", apple ? "layers" : "views", (unsigned long long)stands);
}
