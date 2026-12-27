// Find any slide by name: search, share by #id, then a slide inserted in front shifts the number but not the id
window.CracktroDeck.slide({
  id: "search-map-and-links",
  css: `

    /* Find any slide by name: live deck strip, three journey cards, an inserted tile shifts numbers but not ids */
    .ct-sml { gap: 36px; }
    .ct-sml-body { display: grid; gap: 26px; align-content: start; min-height: 0; }
    .ct-sml-strip { display: flex; gap: 16px; min-height: 150px; }
    .ct-sml-tile { flex: 1 1 0; min-width: 0; display: grid; grid-template-rows: auto 1fr auto; gap: 8px; padding: 16px 20px; border: 1px solid #30363d; border-radius: 16px; background: #151b23e0;
      --cr-tween: flex-grow .6s cubic-bezier(.65,0,.35,1), opacity .5s, padding .6s, margin .6s, border-color .4s, background .4s; }
    .ct-sml-tile.new { flex-grow: 0; padding-inline: 0; margin-right: -16px; border-width: 0; opacity: 0; overflow: hidden; border-style: dashed; }
    .ct-sml-n { font: 600 26px/1 var(--mono); color: #8b949e; white-space: nowrap; }
    .ct-sml-n s { text-decoration: none; }
    .ct-sml-n span { display: none; margin-left: 12px; color: #f0f6fc; }
    .ct-sml-t { font: 600 22px/1.25 var(--sans); color: #c9d1d9; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .ct-sml-tile code { font-size: 18px; color: #8b949e; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ct-sml:not([data-step="0"]) .ct-sml-tile.me { border-color: var(--ac); background: #0c2d6b80; }
    .ct-sml:not([data-step="0"]):not([data-step="1"]) .ct-sml-tile.me code { color: var(--ac); }
    .ct-sml:is([data-step="3"], [data-step="4"]) .ct-sml-tile.new { flex-grow: 1; padding-inline: 20px; margin-right: 0; border-width: 2px; border-color: #6e7681; opacity: 1; }
    .ct-sml:is([data-step="3"], [data-step="4"]) .ct-sml-n s { text-decoration: line-through; opacity: .6; }
    .ct-sml:is([data-step="3"], [data-step="4"]) .ct-sml-n span { display: inline; }
    .ct-sml-steps { display: grid; grid-template-columns: 1fr 1fr 1.1fr; gap: 24px; align-items: stretch; }
    .ct-sml-steps .cr-card { padding: 22px 28px; gap: 16px; }
    .ct-sml-q { display: flex; gap: 14px; align-items: center; padding: 10px 14px; border: 1px solid #3d444d; border-radius: 12px; background: #0d1117; font: 400 24px/1.3 var(--mono); color: #f0f6fc; min-width: 0; }
    .ct-sml-q > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ct-sml-q i { display: inline-block; width: 3px; height: 1.1em; margin-left: 2px; vertical-align: -3px; background: var(--ac); }
    .ct-sml-url { color: var(--ac); font-size: 21px; }
    .ct-sml-hit { display: flex; gap: 14px; align-items: center; padding: 8px 14px; border-radius: 12px; background: #0c2d6b80; font-size: 24px; color: #f0f6fc; white-space: nowrap; overflow: hidden; }
    .ct-sml-hit mark { background: none; color: var(--ac); font-weight: 700; }
    .ct-sml-hit > span:first-child, .ct-sml-link > span:first-child { font: 600 24px/1 var(--mono); color: #8b949e; }
    .ct-sml-steps .ct-note { font-size: 22px; }
    .ct-sml-steps .ct-note kbd { font-size: 18px; padding: 1px 8px; }
    .ct-sml-link { display: grid; grid-template-columns: 28px auto 1fr; gap: 12px; align-items: baseline; font-size: 24px; color: #9198a1; }
    .ct-sml-link code { font-size: 22px; }
    .ct-sml-link.bad code { color: #8b949e; text-decoration: line-through; }
    .ct-sml-link.ok { grid-template-columns: 28px 1fr; }
    .ct-sml-link.ok > span:last-child { grid-column: 2; }
    .ct-sml-link.ok, .ct-sml-link.ok b, .ct-sml-link.ok > span:first-child { color: var(--ac); }
    .ct-sml-link b { color: #e6edf3; }
    .ct-sml-out { margin: 0; font-size: 28px; color: #9198a1; }
    .ct-sml-out em { font-style: normal; font-weight: 700; color: var(--ac); }
    @media (prefers-reduced-motion: reduce) { .ct-sml-tile { --cr-tween: none; } }
  `,
  build: ({ h, kbd, head, em, card, at, steps }) => {
    const ID = "search-map-and-links";
    const strip = h("div", { class: "ct-sml-strip", role: "img", "aria-label": "This slide and its neighbours in the deck, each with its number and id" });
    const num = h("code", {}, "#N");
    const numTo = h("b", {}, "the slide in front");
    let built = false;
    // live: the slides around this one with their real numbers and ids; the inserted tile is illustrative
    const build = () => {
      const deck = window.CracktroDeck.deck?.();
      if (!deck) return;
      built = true;
      const list = deck.list(),
        me = list.findIndex(s => s.id === ID);
      if (me < 0) return;
      const tile = (s, i) =>
        h(
          "div",
          { class: `ct-sml-tile${i === me ? " me" : ""}` },
          h("b", { class: "ct-sml-n" }, i < me ? `#${i + 1}` : [h("s", {}, `#${i + 1}`), h("span", {}, `#${i + 2}`)]),
          h("span", { class: "ct-sml-t" }, s.heading || s.id),
          h("code", {}, `#${s.id}`)
        );
      const fresh = h("div", { class: "ct-sml-tile new" }, h("b", { class: "ct-sml-n" }, `#${me + 1}`), h("span", { class: "ct-sml-t" }, "A new slide"), h("code", {}, "#a-new-slide"));
      const from = Math.max(0, me - 2),
        tiles = list.slice(from, Math.min(list.length, me + 2)).map((s, k) => tile(s, from + k));
      tiles.splice(me - from, 0, fresh);
      strip.replaceChildren(...tiles);
      num.textContent = `#${me + 1}`;
      numTo.textContent = "A new slide";
    };
    const el = h(
      "section",
      { class: "slide ct nav ct-sml" },
      head("Navigate · find", ["Find any slide by ", em("name"), ", never by number"], "Press → to find this slide, share it, then add a slide in front of it."),
      h(
        "div",
        { class: "ct-sml-body" },
        strip,
        h(
          "div",
          { class: "ct-sml-steps" },
          at(
            1,
            card(
              "1 · Search",
              null,
              h("div", { class: "ct-sml-q", "data-cr-preview": "visual" }, kbd("/"), h("span", {}, "find any", h("i", {}))),
              h("div", { class: "ct-sml-hit" }, h("span", {}, "↵"), h("span", {}, h("mark", {}, "Find any"), " slide by name…")),
              h("p", { class: "ct-note" }, "Or ", kbd("Ctrl+K"), " ", kbd("⌘+K"), ". Matches headings, slide text and notes.")
            )
          ),
          at(
            2,
            card(
              "2 · Share",
              null,
              h("div", { class: "ct-sml-q", "data-cr-preview": "visual" }, kbd("S"), h("span", { class: "ct-sml-url" }, `?slide=${ID}`)),
              h("p", { class: "ct-note" }, "The link names the slide. The address bar already reads ", h("code", {}, `#${ID}`), ".")
            )
          ),
          at(
            3,
            card(
              "3 · Add a slide in front",
              null,
              h("div", { class: "ct-sml-link bad" }, h("span", {}, "✗"), num, h("span", {}, "now opens ", numTo)),
              h("div", { class: "ct-sml-link ok" }, h("span", {}, "✓"), h("code", {}, `#${ID}`), h("span", {}, "still lands ", h("b", {}, "here")))
            )
          )
        ),
        at(4, h("p", { class: "ct-sml-out" }, em("Search by name, share by id."), " No ", h("code", {}, "id"), "? The heading's slug is used; set one so a rename keeps old links."))
      )
    );
    const st = steps(el, 4);
    return {
      id: "search-map-and-links",
      group: "move",
      notes:
        "What: A live strip of this slide and its neighbours with their real numbers and ids. The steps search for this slide, share its link, then insert an illustrative new slide in front of it.\nWhy: A number counts a position and shifts whenever a slide is added; search matches words and an #id link names the slide, so both keep working as the deck grows.\nWhen: Press / or Ctrl/⌘+K to find a slide and S to share it; set id on a slide so a new heading keeps its old links.",
      el,
      enter(dir) {
        if (!built) build();
        if (!built) Promise.resolve().then(build);
        st.enter(dir);
      },
      steps: st.steps,
      onNext: st.onNext,
      onPrev: st.onPrev,
    };
  },
});
