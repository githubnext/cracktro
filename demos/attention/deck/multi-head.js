(() => {
  const model = new URL("multi-head-model.js", document.currentScript.src).href;
  window.CracktroDeck.slide({
    id:"multi-head",
    scope:true,
    css:`
      .multi-head-slide { padding:70px 120px; }
      .slide.attention.multi-head-slide .kicker { margin-bottom:22px; }
      .multi-head-slide.active .kicker { animation:none; }
      .slide.attention.multi-head-slide h2 { max-width:none; }
      .multi-head-slide .head-controls { display:grid; grid-template-columns:310px repeat(3, 1fr); align-items:center; gap:20px; margin:34px 0 20px; font-size:26px; }
      .multi-head-slide button { padding:14px; border:2px solid #61dafb; border-radius:12px; background:#102740; color:#edf8ff; font:700 29px var(--mono); cursor:pointer; }
      .multi-head-slide button[aria-pressed="true"] { background:#61dafb; color:#102740; }
      .multi-head-slide button:focus-visible { outline:4px solid #ffd166; outline-offset:4px; }
      .multi-head-slide .heads { display:grid; gap:15px; }
      .multi-head-slide .head-row { display:grid; grid-template-columns:272px repeat(3, 1fr); gap:19px; align-items:center; padding:16px 21px; border-radius:16px; background:#102740; color:#edf8ff; }
      .multi-head-slide .head-row:nth-child(2) { --head:#ffd166; }
      .multi-head-slide .head-row:first-child { --head:#61dafb; }
      .multi-head-slide .head-name { color:var(--head); font-weight:800; font-size:27px; }
      .multi-head-slide .head-winner { font-size:24px; color:#b5d0e0; }
      .multi-head-slide .head-word { padding:11px 15px; border:2px solid transparent; border-radius:12px; background:#132f48; }
      .multi-head-slide .head-word[data-favorite="true"] { border-color:var(--head); }
      .multi-head-slide .head-value { display:flex; align-items:baseline; justify-content:space-between; gap:6px; font:700 29px var(--mono); }
      .multi-head-slide .head-value strong { color:var(--head); }
      .multi-head-slide .head-track { height:11px; margin-top:10px; border-radius:5px; background:#4e718a; overflow:hidden; }
      .multi-head-slide .head-weight { height:100%; background:var(--head); transform:scaleX(0); transform-origin:left center; --cr-tween:transform 530ms ease-out; }
      .slide.attention.multi-head-slide .head-status { margin-top:15px; font-size:24px; color:#b5d0e0; background:#102740; border-radius:12px; padding:9px 16px; }
      .multi-head-slide .head-join { display:grid; grid-template-columns:310px 1fr 1fr 1.4fr; align-items:center; min-height:115px; margin-top:10px; gap:0; font-size:24px; }
      .multi-head-slide .head-strip { display:grid; place-items:center; padding:14px; color:#102740; background:#61dafb; font-weight:800; border-radius:10px 0 0 10px; }
      .multi-head-slide .head-strip.second { background:#ffd166; border-radius:0 10px 10px 0; }
      .multi-head-slide .head-project { justify-self:end; text-align:center; }
      .multi-head-slide .head-project strong { display:block; font-size:31px; }
      .multi-head-slide [data-head-beat]:not(.active), .multi-head-slide:not([data-ready]) :is(.heads,.head-join) { visibility:hidden; }
      .multi-head-slide[data-cr-reframe]:not([data-ready]) .heads { visibility:visible; }
      .multi-head-slide[data-cr-reframe]:not([data-ready]) .head-track { visibility:hidden; }
      .multi-head-slide [data-head-beat].active { animation: head-in 650ms ease-out both paused; }
      .multi-head-slide .head-strip.active { animation: head-join 650ms ease-out both paused; --offset:-54px; }
      .multi-head-slide .head-strip.second.active { --offset:54px; }
      @keyframes head-in { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
      @keyframes head-join { from { opacity:0; transform:translateX(var(--offset)); } to { opacity:1; transform:translateX(0); } }
      .multi-head-slide.cr-still [data-head-beat].active, .still .multi-head-slide [data-head-beat].active,
      .motion-off .multi-head-slide [data-head-beat].active { animation:none; }
      .multi-head-slide.cr-still .head-weight, .still .multi-head-slide .head-weight,
      .motion-off .multi-head-slide .head-weight { --cr-tween:none; }
      @media (prefers-reduced-motion:reduce) {
        .multi-head-slide [data-head-beat].active { animation:none; }
        .multi-head-slide .head-weight { --cr-tween:none; }
      }
    `,
    build:({ h, stepper, uid, preview }) => {
      const words = ["Robots", "carry", "crates"];
      const buttons = words.map(word => h("button", { type:"button", "aria-pressed":"false", disabled:true }, word));
      const rows = [1, 2].map(number => {
        const winner = h("div", { class:"head-winner" });
        const marks = words.map(word => {
          const value = h("strong");
          const bar = h("div", { class:"head-weight", "data-cr-chart-mark":"" });
          const wordMark = h("div", { class:"head-word" },
            h("div", { class:"head-value" }, h("span", {}, word), value),
            h("div", { class:"head-track", "aria-hidden":"true" }, bar));
          return { wordMark, value, bar };
        });
        return { winner, marks, el:h("section", { class:"head-row", "aria-label":`Head ${number}`, "data-cr-chart":"" },
          h("div", {}, h("div", { class:"head-name" }, `HEAD ${number}`), winner),
          ...marks.map(mark => mark.wordMark)) };
      });
      const status = h("p", { class:"head-status", role:"status" }, "Starting the attention model…");
      const beat = (n, className, ...children) => h("div", { class:className, "data-head-beat":n }, ...children);
      const el = h("section", { class:"slide attention multi-head-slide" },
        h("p", { class:"kicker" }, "SYNTHETIC EXAMPLE  /  TWO HEADS, ONE SENTENCE"),
        preview(h("h2", {}, "Each head reads the sentence for something different"), "title", [.05, .05, .90, .28]),
        h("div", { class:"head-controls", role:"group", "aria-labelledby":uid("choose") },
          h("span", { id:uid("choose") }, "Choose a query word:"), ...buttons),
        preview(h("div", { class:"heads" }, ...rows.map(row => row.el)), "visual", [.04, .36, .92, .59]),
        status,
        h("div", { class:"head-join" },
          beat(1, "", h("strong", {}, "CONCATENATE"), h("div", {}, "Keep both outputs")),
          beat(1, "head-strip", "Head 1 output"),
          beat(1, "head-strip second", "Head 2 output"),
          beat(2, "head-project", h("strong", {}, "→  Learned projection"), h("span", {}, "One layer output"))));
      let sim, currentQuery = 1, queuedQuery, step = 0;
      const clear = message => {
        el.removeAttribute("data-ready");
        status.textContent = message;
        buttons.forEach(button => { button.disabled = true; });
      };
      const paint = ({ query, headOne, headTwo }) => {
        currentQuery = query;
        const winners = [headOne, headTwo].map((weights, index) => {
          const row = rows[index];
          const favorite = weights.indexOf(Math.max(...weights));
          row.winner.textContent = `Most weight: ${words[favorite]}`;
          weights.forEach((weight, i) => {
            const mark = row.marks[i];
            const percent = `${Math.round(weight * 100)}%`;
            mark.value.textContent = percent;
            mark.bar.style.transform = `scaleX(${weight})`;
            mark.wordMark.dataset.favorite = String(i === favorite);
          });
          return words[favorite];
        });
        buttons.forEach((button, i) => {
          button.disabled = false;
          button.setAttribute("aria-pressed", String(i === query));
        });
        el.dataset.ready = "true";
        const summary = winners[0] === winners[1] ? `Both heads focus most on ${winners[0]}` :
          `Head 1 favors ${winners[0]}; Head 2 favors ${winners[1]}`;
        status.textContent = `For “${words[query]}”: ${summary}. Bars show attention weights, not value magnitudes.`;
      };
      const fail = error => {
        clear("Attention model unavailable.");
        console.error("Multi-head attention model:", error);
      };
      const choose = async query => {
        const active = sim;
        if (!active) { queuedQuery = query; return; }
        try {
          await active.input({ query });
        } catch (error) {
          if (sim === active) fail(error);
        }
      };
      buttons.forEach((button, query) => button.addEventListener("click", () => choose(query)));
      const simulation = {
        autostart:false,
        sims:{ attention:{ model, seed:1 } },
        ready({ attention }) {
          if (!attention.ready || attention.status === "FAILED") { fail(attention.error); return; }
          sim = attention;
          attention.onFrame(({ state }) => { if (sim === attention) paint(state); });
          if (queuedQuery !== undefined) {
            choose(queuedQuery);
            queuedQuery = undefined;
          }
        }
      };
      return {
        group:"mechanism", stepNav:true, el,
        graph:{ sim:simulation, soundtrack:{
          headA:{ instrument:"glass", motif:"headA", everyBars:2, pan:-.45, gain:.008, cutoff:2200 },
          headB:{ instrument:"glass", motif:"headB", everyBars:2, transpose:-12, pan:.45, gain:.008, cutoff:2000 },
          merge:{ instrument:"glass", notes:[64, 69, 71], gain:.007, cutoff:2200, cue:{ step:2 } },
        } },
        ...stepper(2, {
          el,
          describe:[
            "Try a different query, then keep both head output vectors by concatenating them end to end.",
            "A learned output projection combines the concatenation into the layer output."
          ],
          onStep(next, count, { instant }) {
            if (!instant && next === 1 && step === 0) choose(currentQuery === 0 ? 2 : 0);
            step = next;
            el.querySelectorAll("[data-head-beat]").forEach(node => node.classList.toggle("active", Number(node.dataset.headBeat) <= step));
          }
        }),
        leave() {
          sim = null;
          currentQuery = 1;
          queuedQuery = undefined;
          clear("Starting the attention model…");
        },
        notes:"What: Choose a query word in a synthetic comparison of two attention heads.\nWhy: Each head scores the same positions with its own projections and can favor different tokens.\nWhen: Look for a change in the two patterns before revealing concatenation and the learned output projection.",
      };
    },
  });
})();
