// CracktroCheckpoint: deck-wide ontology review (checkpoints.md). The runtime loads this file when the viewer reaches
// the optional checkpoint:
//
//   CracktroCheckpoint.questions(graph, plan, rand)   multiple-choice and fill-in-the-blank questions for one checkpoint
//   CracktroCheckpoint.session(count)                 a round: score, streak, and missed questions that come back
//   CracktroCheckpoint.mount(options)                 the slide's interactive view (browser only)
//
// Questions are data: ontology labels only ever reach the DOM as text. Nothing is stored; a reload starts over.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CracktroCheckpoint = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";
  const LIMIT = 6, OPTIONS = 4;
  const PROMPT_ICONS = ["tag", "comment", "repo", "discussion", "tasklist", "globe", "package", "star"];
  const maskSummary = ({ label, summary }) =>
    summary.split(new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")).join("___");

  function shuffled(list, rand) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  const promptIcons = seed => shuffled(PROMPT_ICONS, root.CracktroDeck.aw.rand(seed ^ 0x434b));

  function promptIcon(name) {
    const svg = root.CracktroDeck.aw.iconSvg(name, "currentColor");
    svg.setAttribute("class", "ck-prompt-icon");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    return svg;
  }

  // One question per planned relationship, alternating a choice of the target concept with a blank for the verb, then
  // one per concept with a summary. Wrong answers are never true in the ontology. Above LIMIT a seeded sample keeps
  // the order.
  function questions(graph, plan, rand) {
    const byId = new Map(graph.nodes.map(node => [node.id, node]));
    const shuffle = list => shuffled(list, rand);
    const known = plan.known.map(id => byId.get(id));
    const list = [];
    const ask = (kind, parts, right, wrong, fact, concept) => {
      const distractors = [...new Set(wrong)].filter(text => text !== right).slice(0, OPTIONS - 1);
      if (!distractors.length) return;
      const options = shuffle([right, ...distractors]);
      list.push({ kind, parts, options, answer: options.indexOf(right), fact, concept });
    };
    // Viewers see labels, not ids: every relationship whose source reads the same states something about this source.
    const label = id => byId.get(id).label;
    plan.edges.forEach((index, k) => {
      const edge = graph.edges[index], from = byId.get(edge.source), to = byId.get(edge.target);
      const fact = `${from.label} ${edge.label} ${to.label}.`;
      const out = graph.edges.filter(e => label(e.source) === from.label);
      if (k % 2) {
        const valid = new Set(out.filter(e => label(e.target) === to.label).map(e => e.label));
        const own = new Set(out.map(e => e.label));
        const verbs = shuffle([...new Set(graph.edges.map(e => e.label))].filter(label => !valid.has(label)));
        // Verbs the source uses elsewhere read as half-true, so they are offered last.
        const wrong = [...verbs.filter(label => !own.has(label)), ...verbs.filter(label => own.has(label))];
        if (wrong.length) return ask("blank", [`${from.label} `, ` ${to.label}.`], edge.label, wrong, fact, to.id);
      }
      // Anything the source relates to, itself included through a self-relationship, could read as true, so it is
      // never offered.
      const related = new Set(out.map(e => label(e.target)));
      const pool = shuffle(known.filter(node => !related.has(node.label)));
      const wrong = [...pool.filter(node => node.type === to.type), ...pool.filter(node => node.type !== to.type)].map(node => node.label);
      return k % 2 ? ask("blank", [`${from.label} ${edge.label} `, "."], to.label, wrong, fact, to.id)
        : ask("choice", [`${from.label} ${edge.label} …?`], to.label, wrong, fact, to.id);
    });
    for (const id of plan.concepts) {
      const node = byId.get(id);
      if (!node.summary) continue;
      const masked = maskSummary(node), summary = node.summary.trim(), prompt = masked.trim();
      // Concepts with the same summary or masked prompt can't be wrong answers.
      const matches = new Set(graph.nodes.filter(other => other.summary
        && (other.summary.trim() === summary || maskSummary(other).trim() === prompt)).map(other => other.label));
      const wrong = shuffle(known.filter(other => !matches.has(other.label))).map(other => other.label);
      ask("choice", [`Which concept is this? “${masked}”`], node.label, wrong, `${node.label}: ${node.summary}`, id);
    }
    if (list.length <= LIMIT) return list;
    const keep = new Set(shuffle(list.map((_, i) => i)).slice(0, LIMIT));
    return list.filter((_, i) => keep.has(i));
  }

  // The review order, after flashrepo's session: a missed question returns once at the end of the queue. `score`
  // counts questions answered correctly the first time.
  function session(count) {
    const s = {
      queue: Array.from({ length: count }, (_, i) => i), pos: 0, score: 0, streak: 0, missed: new Set(), answered: false,
      current: () => (s.pos < s.queue.length ? s.queue[s.pos] : -1),
      answer(correct) {
        const q = s.current();
        if (q < 0 || s.answered) return false;
        s.answered = true;
        if (correct) {
          s.streak++;
          if (!s.missed.has(q)) s.score++;
        } else {
          s.streak = 0;
          if (!s.missed.has(q)) {
            s.missed.add(q);
            s.queue.push(q);
          }
        }
        return true;
      },
      next() {
        if (!s.answered) return false;
        s.pos++;
        s.answered = false;
        return true;
      },
    };
    return s;
  }

  function mountRoom({ el, id, title, graph, plan, seed, services, isLive }) {
    const list = questions(graph, plan, root.CracktroDeck.aw.rand(seed));
    const index = list.findIndex(q => q.parts.join("_____").length <= 280);
    if (index < 0) {
      el.append(services.h("p", { class: "ck-room-empty", role: "status" }, "No questions available for the live room."));
      return {};
    }
    const question = list[index];
    style(services.h);
    const hooks = root.CracktroQuiz.mountQuestion(el, {
      id, question: question.parts.join("_____"), answers: question.options, correct: question.answer,
      kicker: `Checkpoint · ${title}`, seconds: null, music: false, identities: "letters",
    }, services, isLive);
    hooks.el.querySelector(".cq-q").prepend(promptIcon(promptIcons(seed)[index]));
    return hooks;
  }

  // Inherit the deck's backdrop and type families. The checkpoint row's --ck-ac marks the kicker, hover, focus
  // and next button; answer cards use the deck's --surface.
  const CSS = `
.cr-checkpoint .ck{--ink:#f0f6fc;--line:#8191a5;--hit:var(--ck-ac);--card:color-mix(in srgb,var(--surface) 88%,transparent);
  --good:#3fb950;--bad:#ff7b72;
  position:absolute;inset:0;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;gap:28px;
  padding:96px 160px;color-scheme:dark;color:var(--ink);font:500 32px/1.35 var(--sans)}
body.light .cr-checkpoint .ck{color-scheme:light;--ink:#1f2328;--line:#596979;--good:#1a7f37;--bad:#cf222e}
.ck [hidden]{display:none}
.ck p{margin:0}
.ck-kicker,.ck-status{font:600 24px/1.2 var(--mono);letter-spacing:.06em}
.ck-kicker{text-transform:uppercase;color:var(--hit)}
.ck-body{display:flex;flex-direction:column;gap:28px}
.ck-q{font:700 52px/1.15 var(--display);font-variation-settings:"wght" 700,"wdth" var(--wdth);text-wrap:balance}
.cr-checkpoint .ck-prompt-icon{display:inline-block;inline-size:.8em;block-size:.8em;margin-inline-end:.4em;vertical-align:-.03em}
.ck-q .ck-prompt-icon,.ck-sheet .ck-prompt-icon{color:var(--hit)}
.ck-gap{display:inline-block;min-width:5em;padding:0 .3em;border-bottom:4px solid var(--line);text-align:center}
.ck-gap.right{border-color:var(--good)}
.ck-options{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.ck-options.ck-bank{display:flex;flex-wrap:wrap}
.ck button{min-height:72px;padding:14px 24px;border:2px solid var(--line);border-radius:12px;background:var(--card);
  color:inherit;font:inherit;text-align:start;cursor:pointer}
.ck button:hover:not(:disabled){border-color:var(--hit)}
.ck button:disabled{cursor:default}
.ck :focus-visible{outline:4px solid var(--hit);outline-offset:2px}
.ck-option.right{border-color:var(--good)}
.ck-option.wrong{border-color:var(--bad)}
.ck-feedback{min-height:1.35em}
.ck-review{display:flex;flex-wrap:wrap;align-items:center;gap:8px 20px;font-size:26px}
.ck-review :is(a,button){min-height:0;padding:0;border:0;background:none;color:var(--hit);font-size:inherit;text-decoration:underline}
.ck .ck-next{align-self:flex-start;border-color:var(--hit)}
.ck-sheet{margin:0;padding-inline-start:1.4em;display:grid;grid-template-columns:1fr 1fr;gap:20px 48px;font-size:26px}
.ck-sheet small{display:block;font-size:22px}
`;
  let styled = false;

  function style(h) {
    if (!styled) {
      styled = true;
      root.document.head.append(h("style", { textContent: CSS }));
    }
  }

  function mount({ el, title, graph, plan, seed, links }) {
    const D = root.CracktroDeck, h = D.h;
    style(h);
    const byId = new Map(graph.nodes.map(node => [node.id, node]));
    const status = h("p", { class: "ck-status" });
    const body = h("div", { class: "ck-body" });
    el.append(h("div", { class: "ck", role: "group", "aria-label": `Checkpoint: ${title}` },
      h("p", { class: "ck-kicker" }, `Checkpoint · ${title}`), status, body));
    // `saved` holds the interactive view (status text and body nodes) while an export's worksheet replaces it.
    let round = 0, list, icons, run, saved = null;
    const start = () => {
      list = questions(graph, plan, D.aw.rand(seed + round));
      icons = promptIcons(seed + round);
      run = session(list.length);
    };
    const tally = () => {
      status.textContent = `Question ${run.pos + 1} of ${run.queue.length} · Score ${run.score} · Streak ${run.streak}`;
    };
    const prompt = (question, icon, filled) => h("p", { class: "ck-q" }, promptIcon(icon), question.parts[0],
      question.kind === "blank" ? [h("span", { class: filled ? "ck-gap right" : "ck-gap" }, filled || "\u00a0"), question.parts[1]] : null);
    function result(focus) {
      status.textContent = `Done · Score ${run.score} of ${list.length}`;
      const again = h("button", { class: "ck-next", type: "button", onclick: () => { round++; start(); draw(true); } }, "Play again");
      const missed = [...new Set([...run.missed].map(i => list[i].concept))].map(id => byId.get(id));
      body.replaceChildren(h("p", { class: "ck-q" }, `${run.score} of ${list.length} on the first try`),
        ...missed.map(node => h("div", { class: "ck-review" }, `Review ${node.label}:`, links(node))), again);
      if (focus) again.focus();
    }
    function draw(focus) {
      const index = run.current();
      if (index < 0) return result(focus);
      const question = list[index];
      const icon = icons[index];
      tally();
      const ask = prompt(question, icon);
      const feedback = h("p", { class: "ck-feedback", role: "status" });
      const review = h("div", { class: "ck-review", hidden: true });
      const next = h("button", { class: "ck-next", type: "button", hidden: true, onclick: () => { run.next(); draw(true); } });
      const options = question.options.map((text, i) => h("button", { class: "ck-option", type: "button", onclick: () => answer(i) }, text));
      function answer(i) {
        const correct = i === question.answer;
        if (!run.answer(correct)) return;
        tally();
        options.forEach((button, k) => {
          button.disabled = true;
          if (k === question.answer) button.classList.add("right"), button.prepend("✓ ");
          else if (k === i) button.classList.add("wrong"), button.prepend("✗ ");
        });
        if (question.kind === "blank") ask.replaceWith(prompt(question, icon, question.options[question.answer]));
        feedback.textContent = `${correct ? "Correct." : "Not quite."} ${question.fact}`;
        if (!correct) {
          review.append("Review:", ...links(byId.get(question.concept)).filter(Boolean));
          review.hidden = false;
        }
        next.textContent = run.pos + 1 < run.queue.length ? "Next question" : "See result";
        next.hidden = false;
        next.focus();
        D.uiSound(correct ? "on" : "stop");
      }
      // The group names its question, so focus landing on the first answer announces the new prompt too.
      const named = question.kind === "blank" ? `Word bank: ${question.parts.join("blank")}` : `Answers: ${question.parts[0]}`;
      body.replaceChildren(ask, h("div", { class: question.kind === "blank" ? "ck-options ck-bank" : "ck-options", role: "group",
        "aria-label": named }, options), feedback, review, next);
      if (focus) options[0].focus();
    }
    start();
    if (list.length) draw(false);
    else status.textContent = "No questions with distinct answer choices.";
    return {
      // The stage keeps its state between visits; after an export the interactive view comes back as it was.
      enter() {
        if (!saved) return;
        status.textContent = saved.status;
        body.replaceChildren(...saved.nodes);
        saved = null;
      },
      leave() {},
      // The export page: every question of the round as a worksheet.
      still() {
        if (!list.length) return;
        saved ??= { status: status.textContent, nodes: [...body.childNodes] };
        status.textContent = `${list.length} question${list.length === 1 ? "" : "s"}`;
        body.replaceChildren(h("ol", { class: "ck-sheet" }, list.map((question, i) =>
          h("li", {}, promptIcon(icons[i]), question.parts.join("_____"), h("small", {}, question.options.join(" · "))))));
      },
    };
  }

  return Object.freeze({ LIMIT, questions, session, mount, mountRoom });
});
