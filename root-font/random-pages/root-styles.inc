// Lays drawn pages out with One's whole core and prints what each says: `whole` writes the style of <html> on <body>'s
// node, as the client of `main` does, `apart` writes what inherits on <html> and the rest on <body>, as the branch does.
// No page draws a rem, an rlh or a rule, which is where the two have to differ. `plain` sets no style on either and
// changes one row at a time, for a count of instructions.
#include <random>
#include <vector>

namespace {
using Styles = std::vector<std::pair<std::string, std::string>>;
using Pool = std::vector<std::pair<std::string, std::vector<std::string>>>;

const Pool inherited{
    {"font-size", {"20px", "200%", "1.5em", "larger", "x-large"}}, {"line-height", {"1.5", "30px", "150%", "normal"}},
    {"letter-spacing", {"2px", "0.1em"}}, {"word-spacing", {"3px", "0.2em"}}, {"font-weight", {"700", "bold", "300"}},
    {"font-style", {"italic", "normal"}}, {"font-family", {"serif", "Menlo, monospace"}},
    {"font", {"italic 700 18px/1.4 serif"}}, {"font-variant-numeric", {"tabular-nums"}},
    {"text-align", {"center", "right", "end"}}, {"text-transform", {"uppercase"}}, {"white-space", {"nowrap", "pre-wrap"}},
    {"word-break", {"break-all"}}, {"overflow-wrap", {"anywhere"}}, {"visibility", {"hidden", "visible"}},
    {"pointer-events", {"none", "auto"}}, {"cursor", {"pointer"}},
    {"text-underline-offset", {"2px"}}, {"hyphens", {"none"}},
    {"image-rendering", {"pixelated"}}, {"list-style-type", {"square"}}, {"list-style", {"inside square"}},
    {"caption-side", {"bottom"}}, {"border-collapse", {"collapse"}}, {"border-spacing", {"4px 6px"}},
    {"text-size-adjust", {"none", "120%"}}, {"text-wrap", {"balance"}},
    {"--gap", {"7px", "2em"}}, {"--tone", {"red", "rgb(4 5 6)", "light-dark(red, blue)"}}};
const Pool box{
    {"color", {"red", "#123456", "light-dark(red, blue)", "var(--tone, green)"}}, {"color-scheme", {"dark", "light", "light dark"}},
    {"caret-color", {"red"}}, {"accent-color", {"blue"}}, {"text-shadow", {"1px 1px 2px", "1px 1px black"}}, {"-webkit-text-fill-color", {"green"}},
    {"background-color", {"red", "var(--tone, blue)"}}, {"padding", {"10px", "2em", "5%"}}, {"direction", {"rtl", "ltr"}},
    {"overflow", {"hidden"}}, {"opacity", {"0.5"}}, {"width", {"80%", "300px"}}, {"margin-left", {"var(--gap, 3px)"}},
    {"display", {"flex", "block"}}, {"border", {"2px solid"}}, {"text-indent", {"4px"}}, {"user-select", {"none"}}};
const Pool child{
    {"width", {"50%", "10em", "100px"}}, {"height", {"2em", "20px", "1lh"}}, {"padding", {"1em", "var(--gap, 2px)"}},
    {"color", {"inherit", "var(--tone, black)", "blue"}}, {"font-size", {"inherit", "150%", "0.5em", "14px"}},
    {"border", {"1px solid currentcolor"}}, {"display", {"flex", "block"}}, {"letter-spacing", {"inherit", "normal"}},
    {"line-height", {"inherit", "2"}}, {"text-align", {"inherit", "start"}}, {"pointer-events", {"auto"}},
    {"visibility", {"visible", "inherit"}}, {"margin-inline-start", {"1em"}}, {"color-scheme", {"light"}}};

struct Page {
  peach_core* core = nullptr;
  peach_surface surface{};
  peach_txn* txn = nullptr;
  std::vector<peach_node> nodes;
  std::vector<uint8_t> record;

  static void ok(bool value, std::source_location at = std::source_location::current()) {
    if (!value) { std::fprintf(stderr, "failed at line %u\n", at.line()); std::exit(1); }
  }
  void word(uint32_t value) {
    const auto* bytes = reinterpret_cast<const uint8_t*>(&value);
    record.insert(record.end(), bytes, bytes + 4);
  }
  void text(std::string_view value) {
    word(value.size());
    record.insert(record.end(), value.begin(), value.end());
  }
  void style(peach_node node, std::string_view tag, const Styles& styles, bool stands = false) {
    record.clear();
    word(1 | 16 | (stands ? 32 : 0));
    text(tag);
    word(styles.size());
    for (const auto& [name, value] : styles) { text(name); word(0); text(value); }
    ok(peach_txn_css_element(txn, node, record.data(), record.size()) == PEACH_OK);
  }
  void begin() { ok(peach_txn_begin(core, surface, &txn) == PEACH_OK); }
  void show() {
    ok(peach_txn_commit(txn) == PEACH_OK);
    ok(peach_core_frame(core, surface, 0) == PEACH_OK);
  }
  peach_node add(peach_node parent, std::string_view tag, const Styles& styles, bool stands = false) {
    peach_node node;
    ok(peach_txn_create(txn, PEACH_NODE_BOX, &node) == PEACH_OK);
    if (parent) ok(peach_txn_insert(txn, parent, node, PEACH_NODE_NONE) == PEACH_OK);
    style(node, tag, styles, stands);
    ok(peach_txn_observe(txn, node, PEACH_CLOSURE_FRAME) == PEACH_OK);
    nodes.push_back(node);
    return node;
  }
  Page() {
    peach_device device{};
    device.width = 400; device.height = 800; device.scale = 2;
    ok(peach_core_create(nullptr, &core) == PEACH_OK);
    ok(peach_surface_create(core, &device, &surface) == PEACH_OK);
    begin();
    ok(peach_surface_set_root(core, surface, add(PEACH_NODE_NONE, "body", {{"margin", "0"}}, true)) == PEACH_OK);
  }
  ~Page() { peach_core_destroy(core); }
  std::string says() {
    std::string out;
    static const std::vector<std::string> extra{"--gap", "--tone"};
    for (const auto node : nodes) {
      peach_rect frame;
      ok(peach_node_frame(core, node, &frame) == PEACH_OK);
      char line[160];
      std::snprintf(line, sizeof line, "[%g %g %g %g]", frame.x, frame.y, frame.width, frame.height);
      out += line;
      const auto ask = [&](const std::string& name) {
        std::string value(peach_node_computed_value(core, node, name.data(), name.size(), nullptr, 0), '\0');
        peach_node_computed_value(core, node, name.data(), name.size(), value.data(), value.size());
        out += name + ":" + value + ";";
      };
      for (const auto* pool : {&inherited, &box, &child}) for (const auto& entry : *pool) ask(entry.first);
      for (const auto& name : extra) ask(name);
      out += '\n';
    }
    return out;
  }
};

struct Drawn {
  std::mt19937 random;
  explicit Drawn(unsigned seed) : random(seed) {}
  unsigned below(unsigned count) { return random() % count; }
  Styles of(const Pool& pool, unsigned most) {
    Styles styles;
    for (unsigned left = below(most + 1); left--;) {
      const auto& [name, values] = pool[below(pool.size())];
      std::erase_if(styles, [&](const auto& entry) { return entry.first == name; });
      styles.push_back({name, values[below(values.size())]});
    }
    return styles;
  }
};

std::string played(unsigned seed, bool apart) {
  Drawn drawn(seed);
  Page page;
  for (unsigned count = 2 + drawn.below(8); count--;)
    page.add(page.nodes[drawn.below(page.nodes.size())], drawn.below(4) ? "div" : "p", drawn.of(child, 4));
  page.show();
  std::string out = page.says();
  for (int turn = 0; turn < 4; ++turn) {
    const auto html = drawn.of(inherited, 5);
    auto rest = drawn.of(box, 4);
    // the branch's client writes an em of <html>'s own box in rem
    if (apart) for (auto& [name, value] : rest) if (value.ends_with("em")) value.insert(value.size() - 2, "r");
    Styles body{{"margin", "0"}};
    if (!apart) body.insert(body.end(), html.begin(), html.end());
    body.insert(body.end(), rest.begin(), rest.end());
    page.begin();
    page.style(page.nodes[0], "body", body, true);
    if (apart) page.style(page.nodes[0], "html", html, true);
    page.show();
    out += page.says();
  }
  return out;
}

// asks for html from the root node by the selector the client compiles, and for the sizes of both
int lookup(const char* file) {
  std::vector<uint8_t> selector;
  std::FILE* read = std::fopen(file, "rb");
  Page::ok(read != nullptr);
  for (int byte; (byte = std::fgetc(read)) != EOF;) selector.push_back(uint8_t(byte));
  std::fclose(read);
  Page page;
  page.style(page.nodes[0], "body", {{"font-size", "20px"}}, true);
  page.style(page.nodes[0], "html", {{"font-size", "32px"}}, true);
  page.show();
  peach_node html = PEACH_NODE_NONE;
  const auto found = peach_css_query_selector(page.core, page.nodes[0], PEACH_SELECTOR_CLOSEST, selector.data(), selector.size(), &html, 1);
  const auto size = [&](peach_node node) {
    char value[32]{};
    peach_node_computed_value(page.core, node, "font-size", 9, value, sizeof value - 1);
    return std::string(value);
  };
  std::printf("found %zu, another node than the root's: %s, html %s, body %s\n", found,
      html != page.nodes[0] ? "yes" : "no", size(html).c_str(), size(page.nodes[0]).c_str());
  return !(found == 1 && html != page.nodes[0] && size(html) == "32px" && size(page.nodes[0]) == "20px");
}

int plain(int changes) {
  Page page;
  for (int row = 0; row < 400; ++row) {
    const auto line = page.add(page.nodes[0], "div", {{"display", "flex"}, {"padding", "0.5rem"}});
    page.add(line, "div", {{"width", "2rem"}, {"height", "2rem"}});
    page.add(line, "p", {{"font-size", "0.875rem"}, {"height", "1em"}});
  }
  page.show();
  for (int at = 0; at < changes; ++at) {
    page.begin();
    page.style(page.nodes[1 + at % 1200], "div", {{"height", at % 2 ? "3rem" : "2rem"}});
    page.show();
  }
  return 0;
}
}

int main(int argc, char** argv) {
  const std::string_view way = argc > 1 ? argv[1] : "";
  if (way == "plain") return plain(200);
  if (way == "schema") { Page page; std::printf("%.0f\n", double(peach_core_style_schema(page.core))); return 0; }
  if (way == "lookup") return lookup(argv[2]);
  const unsigned pages = argc > 2 ? std::atoi(argv[2]) : 0;
  if (way == "whole" || way == "apart") {
    for (unsigned seed = 0; seed < pages; ++seed)
      std::printf("%u %016zx\n", seed, std::hash<std::string>{}(played(seed, way == "apart")));
    return 0;
  }
  if (way != "differ") return 2;
  unsigned differ = 0;
  for (unsigned seed = 0; seed < pages; ++seed) {
    const auto whole = played(seed, false), apart = played(seed, true);
    if (whole == apart) continue;
    size_t at = 0;
    while (whole[at] == apart[at]) ++at;
    const size_t from = at < 60 ? 0 : at - 60;
    if (++differ <= 12) std::printf("page %u\n  whole %s\n  apart %s\n", seed, whole.substr(from, 110).c_str(), apart.substr(from, 110).c_str());
  }
  std::printf("%u of %u pages differ\n", differ, pages);
  return differ != 0;
}
#endif
