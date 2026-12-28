  // Drawn pages, each after every one of its drawn changes: every box, its computed style and the events the core told.
  // It goes into the contract of main, right after the helper that writes a sheet, and uses its helpers.
  {
    peach_core_destroy(core);
    uint32_t state = 1;
    const auto draw = [&](uint32_t below) {
      state ^= state << 13;
      state ^= state >> 17;
      state ^= state << 5;
      return state % below;
    };
    const auto of = [&](std::initializer_list<std::string_view> values) { return *(values.begin() + draw(values.size())); };
    const auto length = [&] { return of({"0", "4px", "10px", "24px", "60px", "25%", "50%", "100%", "auto", "2em"}); };
    const auto drawnStyle = [&] {
      Styles style;
      const auto maybe = [&](uint32_t chance, std::string_view name, std::string_view value) {
        if (!draw(chance)) style.emplace_back(name, value);
      };
      maybe(3, "display", of({"block", "flex", "grid", "inline-block", "none", "flow-root", "inline-flex"}));
      maybe(5, "position", of({"relative", "absolute", "static", "sticky"}));
      maybe(2, "width", length());
      maybe(2, "height", length());
      maybe(6, "min-height", of({"0", "20px", "50%"}));
      maybe(4, "margin", of({"0", "4px", "auto", "10px 2px", "-4px"}));
      maybe(4, "padding", of({"0", "4px", "10px 2px", "5%"}));
      maybe(8, "border", "2px solid red");
      maybe(6, "top", length());
      maybe(6, "left", length());
      maybe(6, "direction", of({"ltr", "rtl"}));
      maybe(8, "visibility", of({"hidden", "visible", "collapse"}));
      maybe(6, "overflow", of({"hidden", "visible", "auto"}));
      maybe(3, "appearance", of({"none", "auto"}));
      maybe(8, "transform", of({"translate(4px, 50%)", "scale(1.5)", "none"}));
      maybe(8, "box-shadow", "0 2px 6px black");
      maybe(6, "flex-direction", of({"column", "row", "row-reverse"}));
      maybe(6, "align-items", of({"center", "flex-end", "stretch"}));
      maybe(6, "pointer-events", of({"none", "auto"}));
      maybe(8, "z-index", of({"1", "-1", "auto"}));
      maybe(8, "opacity", of({"0.02", "1"}));
      maybe(5, "color", of({"red", "gold"}));
      maybe(8, "box-sizing", of({"border-box", "content-box"}));
      return style;
    };
    const auto attributes = [&](peach_node node) {
      std::string record;
      const auto word = [&](uint32_t value) { record.append(reinterpret_cast<const char*>(&value), sizeof value); };
      const auto text = [&](std::string_view value) { word(value.size()); record += value; };
      word(8);
      word(4);
      text("type"); text(of({"range", "range", "RANGE", "checkbox", "radio", "text", "button", "color"}));
      text("value"); text(of({"25", "80", "", "x"}));
      text("min"); text(of({"0", "-10", "90"}));
      text("placeholder"); text(of({"Name", ""}));
      check(peach_txn_css_element(txn, node, reinterpret_cast<const uint8_t*>(record.data()), record.size()) == PEACH_OK);
    };
    const int pages = std::atoi(std::getenv("DRAWN_PAGES"));
    size_t boxes = 0, ranges = 0, told = 0;
    // a page that ends the core ends its own process alone; DRAWN_SKIP names such pages for one process to pass over
    const char* skipped = std::getenv("DRAWN_SKIP");
    for (int page = 0; page < pages; ++page) {
      if (skipped) {
        if (std::strstr(skipped, ("," + std::to_string(page) + ",").c_str())) continue;
      } else {
        std::fflush(stdout);
        const pid_t child = fork();
        if (child) {
          int status = 0;
          waitpid(child, &status, 0);
          if (status) std::printf("%d ended by %d\n", page, status);
          continue;
        }
      }
      state = uint32_t(page) * 2654435761u + 1;
      now = 0;
      check(peach_core_create(nullptr, &core) == PEACH_OK);
      check(peach_surface_create(core, &device, &surface) == PEACH_OK);
      check(peach_txn_begin(core, surface, &txn) == PEACH_OK);
      root = cssNode(PEACH_NODE_BOX, PEACH_NODE_NONE, {{"width", "320px"}, {"height", "240px"}});
      check(peach_surface_set_root(core, surface, root) == PEACH_OK);
      struct Drawn { peach_node node; std::string_view tag; };
      std::vector<Drawn> elements{{root, "div"}};
      const auto isInput = [](std::string_view tag) { return tag == "input"; };
      const auto grow = [&] {
        const auto parent = elements[draw(uint32_t(elements.size()))];
        const auto tag = of({"div", "div", "input", "input", "span", "button", "li", "fieldset", "progress", "main"});
        const auto node = cssNode(PEACH_NODE_BOX, isInput(parent.tag) ? root : parent.node, drawnStyle(), tag);
        if (isInput(tag)) { attributes(node); ++ranges; }
        elements.push_back({node, tag});
      };
      for (uint32_t left = 4 + draw(24); left; --left) grow();
      check(peach_txn_commit(txn) == PEACH_OK && framed());
      std::array<bool, 3> sheets{};
      for (int step = 0; step < 10; ++step) {
        std::printf("%d.%d", page, step);
        peach_event events[64];
        for (size_t count; (count = peach_core_drain_events(core, events, 64));)
          for (size_t at = 0; at < count; ++at, ++told) std::printf(" %d:%llu", int(events[at].type), (unsigned long long)events[at].node);
        {
          const peach_core_impl::SurfaceScope scope(core, root);
          std::vector<int> pending{peach_core_impl::slotOf(core, root)};
          while (!pending.empty()) {
            const int slot = pending.back();
            pending.pop_back();
            if (slot < 0) continue;
            ++boxes;
            const auto* lanes = core->table->doubles(slot);
            const auto* links = core->table->integers(slot);
            std::printf("|%d<%d %g %g %g %g", slot, links[peach_scene::kParent], lanes[peach_scene::kX], lanes[peach_scene::kY],
                lanes[peach_scene::kWidth], lanes[peach_scene::kHeight]);
            pending.push_back(links[peach_scene::kNextSibling]);
            pending.push_back(links[peach_scene::kFirstChild]);
          }
        }
        for (const auto& [node, tag] : elements) {
          std::vector<peach_style_entry> style(peach_node_computed_style(core, node, nullptr, 0) / sizeof(peach_style_entry));
          peach_node_computed_style(core, node, reinterpret_cast<uint8_t*>(style.data()), style.size() * sizeof(peach_style_entry));
          uint64_t hash = 14695981039346656037u;
          for (size_t at = 0; at < style.size() * sizeof(peach_style_entry); ++at)
            hash = (hash ^ reinterpret_cast<const uint8_t*>(style.data())[at]) * 1099511628211u;
          std::printf("|%llx", (unsigned long long)hash);
        }
        std::printf("\n");
        const size_t at = draw(uint32_t(elements.size()));
        const auto [node, tag] = elements[at];
        const uint32_t kind = draw(7);
        if (kind == 0) {
          const uint32_t which = draw(3);
          using peach::css::GeneratedPseudo;
          const std::initializer_list<PseudoRule> rules[]{{{GeneratedPseudo::Placeholder, "color", "red"}},
              {{GeneratedPseudo::Selection, "background-color", "red"}}, {{GeneratedPseudo::Marker, "color", "gold"}}};
          sheet(sheets[which] ? PEACH_CSS_SHEET_REMOVE : PEACH_CSS_SHEET_ADD, which + 1, rules[which]);
          sheets[which] = !sheets[which];
          continue;
        }
        if (kind == 1) {
          const uint32_t bits = 1u << draw(6);
          const bool set = draw(2);
          check(peach_css_state(core, surface, node, set ? bits : 0, set ? 0 : bits) == PEACH_OK && framed());
          continue;
        }
        check(peach_txn_begin(core, surface, &txn) == PEACH_OK);
        if (kind == 2) grow();
        else if (kind == 3 && isInput(tag)) attributes(node);
        else if (kind == 4 && at && isInput(tag)) {
          check(peach_txn_remove(txn, node) == PEACH_OK && peach_txn_release(txn, node) == PEACH_OK);
          elements.erase(elements.begin() + at);
        } else if (at) cssStyle(node, drawnStyle(), tag);
        else cssStyle(root, {{"width", "320px"}, {"height", "240px"}, {"direction", of({"ltr", "rtl"})}});
        check(peach_txn_commit(txn) == PEACH_OK && framed());
      }
      peach_core_destroy(core);
      if (!skipped) {
        std::printf("%d has %zu boxes in its states, %zu inputs, %zu events\n", page, boxes, ranges, told);
        std::fflush(stdout);
        _exit(0);
      }
    }
    std::exit(0);
  }
