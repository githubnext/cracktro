// A changed caption mutes its old recording: this slide's captions are recorded, played, then one word changes
window.CracktroDeck.slide({
  id: "how-the-voice-works",
  css: `
    /* A changed caption mutes its old recording (#how-the-voice-works): captions → recorded table → V; one edit flips the hash */
    .ct-vo-body { display: grid; gap: 22px; align-content: start; min-height: 0; }
    .ct-vo { display: grid; grid-template-columns: minmax(0, 1.3fr) 84px minmax(0, 1.1fr) 84px minmax(0, 1fr); align-items: stretch; }
    .ct-vo-col { display: grid; gap: 14px; align-content: start; padding: 24px 26px; border-radius: 22px; background: #151b23e0; border: 1px solid #30363d; }
    .ct-vo-col .ct-lbl { font: 500 19px/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #9198a1; }
    .ct-vo-arr { display: grid; justify-items: center; align-self: center; gap: 6px; font: 700 40px/1 var(--mono); color: var(--ac); }
    .ct-vo-arr small { font: 500 15px/1.2 var(--mono); color: #9198a1; text-align: center; }
    .ct-vo-lines { margin: 0; padding: 0; list-style: none; display: grid; gap: 10px; }
    .ct-vo-lines li { display: grid; grid-template-columns: 30px 1fr; gap: 10px; font-size: 22px; line-height: 1.35; color: #c9d1d9; }
    .ct-vo-lines li i { font: 600 17px/1.9 var(--mono); font-style: normal; color: #8b949e; }
    .ct-vo-lines ins, .ct-vo-lines del { text-decoration: none; }
    .ct-vo-lines ins { display: none; }
    .ct-vo.edit .ct-vo-lines li.ed { color: #f0f6fc; }
    .ct-vo.edit .ct-vo-lines del { color: #8b949e; text-decoration: line-through; margin-right: .3em; }
    .ct-vo.edit .ct-vo-lines ins { display: inline; color: var(--ac); font-weight: 700; border-bottom: 2px solid var(--ac); }
    .ct-vo-hash { display: flex; align-items: baseline; gap: 12px; padding: 10px 16px; border-radius: 12px; background: #0d1117; border: 1px solid #3d444d; }
    .ct-vo-hash small, .ct-vo-gate small { font: 500 15px/1 var(--mono); color: #9198a1; text-transform: uppercase; letter-spacing: .08em; }
    .ct-vo-hash b, .ct-vo-gate b, .ct-vo-rec b { font: 600 26px/1.2 var(--mono); color: #f0f6fc; transition: color .3s; }
    .ct-vo-tag { display: none; margin-left: auto; padding: 2px 10px; border-radius: 999px; font: 600 15px/1.4 var(--mono); letter-spacing: .06em; text-transform: uppercase; color: #0d1117; background: var(--ac); }
    .ct-vo.edit .ct-vo-hash .ct-vo-tag, .ct-vo.stale .ct-vo-file .ct-vo-tag:not(.ok), .ct-vo.fresh .ct-vo-file .ct-vo-tag.ok { display: inline-block; }
    .ct-vo.edit .ct-vo-hash { border-color: var(--ac); }
    .ct-vo.edit :is(.ct-vo-hash b, .ct-vo-gate span:first-child b), .ct-vo.fresh :is(.ct-vo-rec b, .ct-vo-gate span:last-child b) { color: var(--ac); }
    .ct-vo-rec { padding: 18px 20px; font-size: 22px; }
    .ct-vo-file { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 12px; border: 1px solid #3d444d; background: #0d1117; font: 500 15px/1.3 var(--mono); color: #c9d1d9; white-space: nowrap; overflow: hidden; transition: opacity .4s; }
    .ct-vo-file > span:first-child { color: var(--ac); }
    .ct-vo.stale .ct-vo-file { opacity: .55; text-decoration: line-through; }
    .ct-vo.stale .ct-vo-file .ct-vo-tag { text-decoration: none; }
    .ct-vo-ill { margin: 0; font: 400 18px/1.35 var(--sans); color: #8b949e; }
    .ct-vo-gate { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 16px; border-radius: 12px; background: #0d1117; border: 1px solid #3d444d; }
    .ct-vo-gate > span:not(.ct-vo-sign) { display: grid; gap: 6px; }
    .ct-vo-sign { font: 700 40px/1 var(--mono); color: #8b949e; }
    .ct-vo.stale .ct-vo-sign { color: var(--ac); }
    .ct-vo-out { display: grid; gap: 4px; padding: 12px 16px; border-radius: 12px; border: 1px solid #30363d; opacity: .4; transition: opacity .4s, border-color .4s; }
    .ct-vo-out b { font: 700 24px/1.25 var(--display); font-variation-settings: "wght" 700, "wdth" var(--wdth); color: #f0f6fc; }
    .ct-vo-out span { font-size: 19px; line-height: 1.3; color: #9198a1; }
    .ct-vo:not(.stale) .ct-vo-out.rec, .ct-vo.stale .ct-vo-out.tts { opacity: 1; border-color: var(--ac); background: color-mix(in srgb, var(--ac) 10%, transparent); }
    .ct-vo.stale .ct-vo-out.rec b { text-decoration: line-through; }
    .ct-vo-term { padding: 16px 24px; font-size: 21px; }
    @media (prefers-reduced-motion: reduce) { .ct-vo :is(b, .ct-vo-file, .ct-vo-out) { transition: none; } }
  `,
  build: ({ h, head, em, at, steps }) => {
    const ID = "how-the-voice-works";
    // this slide's Captions in slides.md; the generated caption script wins when the deck has it (as in runtime.js)
    const CAPS = [
      "Last week you recorded the voice. Today you change one caption.",
      "Does the recording still say the old words?",
      "Never. It carries a fingerprint of its words; change one and a browser voice takes over.",
      "Then voice check names the clip to rebuild.",
    ];
    const FROM = "Last week",
      TO = "Yesterday";
    // captionHash from the skill's build/slides.js, kept identical in runtime.js: FNV-1a 32-bit over the joined lines
    const fnv = lines => {
      const text = lines.join("\n");
      let x = 0x811c9dc5;
      for (let i = 0; i < text.length; i++) x = Math.imul(x ^ text.charCodeAt(i), 0x01000193) >>> 0;
      return x.toString(16).padStart(8, "0");
    };
    // captions.js loads before deck.js, so the lines are known here
    const lines = (a => (Array.isArray(a) && a.length ? a.map(String) : CAPS))(window.CracktroCaptions?.scripts?.[ID] ?? window.CracktroReading?.[ID]?.captions);
    // the edit at the peak: one word in one caption; both hashes are computed from the real lines, never typed in
    const found = lines.findIndex(l => l.includes(FROM));
    const k = Math.max(0, found);
    const [cut, del, ins] = found >= 0 ? [lines[k].indexOf(FROM), FROM, TO] : [lines[k].length, "", " (edited)"];
    const was = fnv(lines),
      now = fnv(lines.map((line, i) => (i === k ? line.slice(0, cut) + ins + line.slice(cut + del.length) : line)));
    const list = h(
      "ol",
      { class: "ct-vo-lines" },
      ...lines.map((line, i) =>
        h(
          "li",
          { class: i === k ? "ed" : "" },
          h("i", {}, i % 2 ? "B" : "A"),
          i === k ? h("span", {}, line.slice(0, cut), h("del", {}, del), h("ins", {}, ins), line.slice(cut + del.length)) : h("span", {}, line)
        )
      )
    );
    const hLive = h("b", {}),
      hRec = h("b", {}),
      gLive = h("b", {}),
      gRec = h("b", {}),
      sign = h("span", { class: "ct-vo-sign" });
    const fig = h(
      "div",
      { class: "ct-vo", role: "img" },
      h(
        "div",
        { class: "ct-vo-col" },
        h("div", { class: "ct-lbl" }, "slides.md · Captions"),
        list,
        at(1, h("div", { class: "ct-vo-hash" }, h("small", {}, "caption hash"), hLive, h("span", { class: "ct-vo-tag" }, "changed")))
      ),
      at(1, h("div", { class: "ct-vo-arr" }, h("small", {}, "voice.mjs build"), "→")),
      at(
        1,
        h(
          "div",
          { class: "ct-vo-col" },
          h("div", { class: "ct-lbl" }, "voice/index.js · recorded"),
          h("pre", { class: "ct-code ct-vo-rec" }, `"${ID}":\n  [ "`, hRec, `", `, h("i", {}, "seconds"), " ]"),
          h("div", { class: "ct-vo-file" }, h("span", {}, "▶"), `voice/${ID}.webm`, h("span", { class: "ct-vo-tag" }, "stale"), h("span", { class: "ct-vo-tag ok" }, "new")),
          h("p", { class: "ct-vo-ill" }, "Real recording; the one-word edit is simulated.")
        )
      ),
      at(2, h("div", { class: "ct-vo-arr" }, h("small", {}, "press V"), "→")),
      at(
        2,
        h(
          "div",
          { class: "ct-vo-col" },
          h("div", { class: "ct-lbl" }, "V · runtime.js checks"),
          h("div", { class: "ct-vo-gate" }, h("span", {}, h("small", {}, "live"), gLive), sign, h("span", {}, h("small", {}, "table"), gRec)),
          h("div", { class: "ct-vo-out rec" }, h("b", {}, "▶ The recording plays"), h("span", {}, "only while the hashes match")),
          h("div", { class: "ct-vo-out tts" }, h("b", {}, "Browser voice reads the new words"), h("span", {}, "local voices only; A and B alternate"))
        )
      )
    );
    const term = at(
      4,
      h(
        "pre",
        { class: "ct-code ct-vo-term" },
        h("i", {}, "$ "),
        "voice.mjs check   ",
        h("i", {}, `#${ID}: captions changed since its voice was generated`),
        "\n",
        h("i", {}, "$ "),
        "voice.mjs build && voice.mjs check   ",
        h("b", {}, "voice track in sync")
      )
    );
    const el = h(
      "section",
      { class: "slide ct build ct-vo-s" },
      head("Build · voice", ["A changed caption ", em("mutes"), " its old recording"], "Press → to record this slide's own captions, play them, then change one word."),
      h("div", { class: "ct-vo-body" }, fig, term)
    );
    const aria = [
      `This slide's captions in slides.md: ${lines.length} lines, alternating hosts A and B.`,
      `voice.mjs build records them as voice/${ID}.webm and stamps voice/index.js with their caption hash, ${was}. This starter ships that recording.`,
      `Press V: runtime.js hashes the live captions, ${was}, finds the same hash in the table, and the recording plays.`,
      `Peak: "${FROM}" becomes "${TO}" in one caption. The live hash is now ${now}, the table still says ${was}, so the stale recording is muted and a local browser voice reads the new words.`,
      `voice.mjs check names this slide; voice.mjs build re-records it, the table says ${now}, and the recording plays again.`,
    ];
    const st = steps(el, 4);
    const paint = () => {
      const s = Number(el.dataset.step);
      const edited = s >= 3,
        stale = s === 3;
      hLive.textContent = gLive.textContent = edited ? now : was;
      hRec.textContent = gRec.textContent = s >= 4 ? now : was;
      sign.textContent = stale ? "≠" : "=";
      fig.classList.toggle("edit", edited);
      fig.classList.toggle("stale", stale);
      fig.classList.toggle("fresh", s >= 4);
      fig.setAttribute("aria-label", aria[s]);
    };
    paint();
    return {
      id: "how-the-voice-works",
      group: "build",
      reading: {
        blocks: [
          {
            type: "text",
            text: `The voice is built from the captions. voice.mjs build records each slide's caption lines as voice/<id>.webm and stamps voice/index.js with [caption hash, seconds]; the hash is FNV-1a over the joined lines. Press V and runtime.js hashes the slide's live captions: a match plays the recording; a mismatch, a missing clip or no track at all hands the lines to a local browser voice. On this slide, changing "${FROM}" to "${TO}" turns the hash from ${was} to ${now}, so the old recording never speaks. voice.mjs check names the stale slide; voice.mjs build re-records it. This starter ships a recording for every slide, so V plays them until a caption changes; the one-word edit here is simulated.`,
          },
          { type: "code", text: `// voice/index.js\n"${ID}": ["${was}", seconds]\n\n$ voice.mjs check\n#${ID}: captions changed since its voice was generated\n$ voice.mjs build && voice.mjs check\nvoice track in sync` },
        ],
      },
      notes:
        "What: This slide's own captions go through the voice pipeline: voice.mjs build records them as voice/<id>.webm and stamps voice/index.js with their caption hash (FNV-1a over the lines); V hashes the live captions and plays the clip only on a match. The peak changes one word, the hash changes, and the stale clip is muted while a local browser voice reads the new words; voice.mjs check then names the slide to rebuild. Hashes on screen are computed from the real lines; the starter ships this slide's real recording; only the one-word edit is simulated.\nWhy: A recording can never speak words the slide no longer says, and nothing goes silent while you rebuild: the browser voice covers any changed, missing or unrecorded slide.\nWhen: Rebuild clips with the /cracktro voice guide in the same change as any caption edit; run voice.mjs check before you publish.",
      el,
      enter(dir) {
        st.enter(CracktroDeck.reducedMotion() ? -1 : dir);
        paint();
      },
      steps: st.steps,
      onNext() {
        const moved = st.onNext();
        paint();
        return moved;
      },
      onPrev() {
        const moved = st.onPrev();
        paint();
        return moved;
      },
    };
  },
});
