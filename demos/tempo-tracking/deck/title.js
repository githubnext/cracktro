window.CracktroDeck.slide({
  id:"title", scope:true,
  css:`
    .slide.tempo.cover { grid-template:40px 136px 1fr 82px 50px / 47% 1fr; gap:23px 42px; }
    .cover .tempo-tag, .cover h1, .cover .tempo-foot { grid-column:1/-1; }
    .slide.cover h1 { font-size:60px; line-height:1.08; max-width:1250px; }
    .cover .question { align-self:center; display:grid; gap:22px; }
    .cover .question strong { font-size:76px; letter-spacing:-.055em; line-height:1.04; }
    .cover .question p { color:var(--muted); font-size:32px; }
    .cover svg.trace { width:100%; align-self:center; }
    .cover .choices { display:flex; align-items:center; gap:15px; }
    .cover .choices button { font-size:27px; }
    .cover .math-row { justify-self:end; align-self:center; }
    .slide .s-title-math { display:inline-flex; align-items:center; gap:10px; width:auto; height:auto; opacity:1; }
    .cover.active .pulse { animation:impact .8s ease-out both paused; transform-origin:550px 220px; }
    @keyframes impact { from { transform:scaleY(.08); } to { transform:scaleY(1); } }
    .cover.cr-still .pulse, html.motion-off .cover .pulse { animation:none; }
    @media (prefers-reduced-motion:reduce) { .cover.active .pulse { animation:none; } }
  `,
  build({ h, s, hbib, stepper }) {
    const ink = "var(--ink)", amber = "var(--amber)", teal = "var(--teal)";
    const label = (x, y, value, size, fill = ink) => s("text", {
      x, y, "text-anchor":"middle", fill, "font-size":size, "font-weight":720,
    }, value);
    const trace = s("svg", { class:"trace tempo-mono", viewBox:"0 0 810 510", role:"img", "data-cr-chart":"",
      "aria-label":"A loud click above position 24 of 25 at 120 beats per minute. The next frame is blank." },
      label(550, 36, "LOUD CLICK", 31, amber),
      s("path", { d:"M550 55 l21 21 -21 21 -21 -21 Z", stroke:amber, "stroke-width":6, fill:"none" }),
      s("path", { d:"M550 98 V353", stroke:amber, "stroke-width":3, "stroke-dasharray":"6 8" }),
      s("g", { class:"pulse", fill:teal, "data-cr-chart-mark":"" },
        ...Array.from({ length:57 }, (_, i) => {
          const height = i < 54 ? 8 + 17 * Math.sin(i * 1.6) ** 2 : [64, 218, 105][i - 54];
          return s("rect", { x:10 * i - 3.5, y:220 - height / 2, width:7, height, rx:3.5, fill:i >= 54 ? amber : teal });
        })),
      s("path", { d:"M0 380 H550", stroke:teal, "stroke-width":6 }),
      ...[21, 22, 23, 24].map((n, i) => s("g", {},
        s("circle", { cx:70 + i * 160, cy:380, r:i === 3 ? 51 : 40, fill:i === 3 ? amber : teal }),
        label(70 + i * 160, 393, String(n), 38, "var(--paper)"))),
      s("circle", { cx:710, cy:380, r:40, stroke:ink, "stroke-width":4, "stroke-dasharray":"7 7", fill:"none" }),
      label(710, 394, "?", 40), label(550, 479, "NOW", 28, amber), label(710, 479, "NEXT", 28));
    const math = window.CracktroDeck.explain({
      title:"Why 25 positions?",
      steps:() => [
        { text:"The highlighted 24 is the current position in a beat with 25 frames. The diamond is an observation, not the clock. See Krebs, Böck & Widmer (2015), §2.1 and p. 74, Eq. 7." },
        { text:"The paper counts positions M in a four-beat bar. T is tempo in beats per minute and d is seconds per frame. There are 60 seconds in a minute.", math:"M = round((4 * 60)/(T * d))" },
        { text:"Our synthetic clock guesses 120 beats per minute. Each observation step lasts 20 milliseconds.", math:"M = round(240/(120 * 0.020)) = 100" },
        { text:"Here the bar splits evenly into four beats. We count from 1 within each beat.", math:"100/4 = 25" },
        { text:"We paused at 24 by choice. This calculation counts positions; it does not tell us what the next move is." },
      ],
    });
    math.classList.add("s-title-math");
    math.append(h("span", {}, "Show the math"));
    const choices = ["Yes, slow down", "No, stay at 120", "Not sure"].map(answer =>
      h("button", { type:"button", "aria-pressed":"false" }, answer));
    function choose(selected) {
      choices.forEach(button => button.setAttribute("aria-pressed", String(button === selected)));
    }
    choices.forEach(button => button.addEventListener("click", () =>
      choose(button.getAttribute("aria-pressed") === "true" ? null : button)));
    const el = h("section", { class:"slide tempo cover" },
      h("p", { class:"tempo-tag" }, "Synthetic trace  /  Beat 1 of 4"),
      h("h1", {}, "An Efficient State-Space Model for Joint Tempo and Meter Tracking"),
      h("div", { class:"question" },
        h("p", {}, "The tracker guesses 120 beats per minute (BPM). It’s at position 24 of 25 in a beat."),
        h("strong", {}, "Can a loud click slow it to 100 BPM on the next frame?"),
        h("p", {}, "One frame is one observation step: here, 20 milliseconds.")),
      trace, h("div", { class:"choices", role:"group", "aria-label":"Your prediction, select again to clear" }, ...choices),
      h("div", { class:"math-row" }, math),
      h("div", { class:"tempo-foot" }, hbib("krebs2015", "Florian Krebs, Sebastian Böck & Gerhard Widmer"), " · ISMIR 2015 · §2.1 and Eq. 7"));
    return {
      el, group:"intro", ...stepper(0, { el, onStep:() => {
        choose(null);
        for (const effect of trace.getAnimations({ subtree:true })) effect.currentTime = 0;
      } }),
      notes:"What: A loud click lands at position 24 of 25 on a synthetic 120 BPM clock.\nWhy: The sound is observed, but the clock is only a guess.\nWhen: Take a prediction before asking what 24 counts. Leave the verdict open.",
    };
  },
});