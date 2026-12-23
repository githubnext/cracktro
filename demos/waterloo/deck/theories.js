window.CracktroDeck.slide({
  id: "theories",
  scope: true,
  css: `
    .wl-theories .wl-description { top: 220px; left: 160px; width: 1600px; text-align: center; }
    .wl-theories .theory-shelf { position: absolute; inset: 438px 64px auto; list-style: none; display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; }
    .wl-theories .theory-shelf li { padding: 22px 24px; height: 408px; }
    .wl-theories .theory-claim { display: grid; align-items: center; height: 98px; padding-bottom: 16px;
      border-bottom: 3px solid var(--line); font: 800 34px/1.15 var(--sans); text-wrap: balance; }
    .wl-theories .theory-result[hidden] + span { display: block; text-align: center; color: var(--gold); font: 800 116px/2 var(--mono); }
    .wl-theories .theory-result:not([hidden]) + span { display: none; }
    .wl-theories .theory-verdict { display: inline-block; margin: 20px 0 14px; background: var(--parchment); color: var(--brown);
      padding: 6px 12px; font: 800 26px/1.1 var(--mono); }
    .wl-theories .theory-result p { font-size: 26px; line-height: 1.22; text-wrap: pretty; }
    .wl-theories .theory-verdict { background: var(--allied); color: var(--ink); }
    .wl-theories li:nth-child(3) .theory-verdict { background: var(--gold); }
    .wl-theories li:last-child .theory-verdict { background: #8ee0b6; }
    .wl-theories .theory-verdict::before { content: "× "; }
    .wl-theories li:nth-child(3) .theory-verdict::before { content: "? "; }
    .wl-theories li:last-child .theory-verdict::before { content: "✓ "; }
    .wl-theories .theory-shelf li[data-current] { box-shadow: inset 0 8px var(--gold); }
  `,
  build({ h, C, diorama, lights }) {
    const theories = [
      {
        claim: "Tambora erupted after Waterloo", verdict: "FALSE",
        explanation: "The main blast came on 10 April, before 18 June 1815. The Year Without a Summer was 1816. A link to Waterloo’s rain is unproven.",
        prompt: "Which came later, the blast or the cold summer?",
        art: [
          ".......sss.......",
          "....sssssaaa.....",
          "...ssaaaaaasss...",
          ".....aaassaaa....",
          "....o..aaa..o....",
          "......o.r.o......",
          ".....rryoyrr.....",
          "....ggorrrrgg....",
          "...gggroggrgaa...",
          "..sgggorggggaaa..",
          ".sgggroggggggaaa.",
          "sggggrggggggggaaa",
        ],
      },
      {
        claim: "Napoleon could not ride", verdict: "FALSE",
        explanation: "Jardin Aîné, his horse attendant, reports him on horseback around 09:30 that day. Painful haemorrhoids are possible, not confirmed.",
        prompt: "You rode that morning. Could anyone tell if it hurt?",
        art: [
          "www.......www",
          "sww.......sww",
          "ssg.......ssg",
          "skg.......skg",
          "ssg.......ssg",
          "skg.......skg",
          "ssgg.....ssgg",
          ".skgg...sskg.",
          ".sssgggsssgg.",
          "..sssksssgg..",
          "...gssssgg...",
          "....ggggg....",
        ],
      },
      {
        claim: "The Allies read Grouchy’s orders", verdict: "NOT ESTABLISHED",
        explanation: "British officer Scovell read some coded French messages in Spain in 1812. No such evidence for this order at Waterloo.",
        prompt: "What did the British actually read, and where?",
        art: [
          "wwwwwwwwwwwwwwww",
          "wbbwwwwwwwwwwbbw",
          "wppbbwwwwwwbbppw",
          "wppppbbwwbbppppw",
          "wppppprrrrpppppw",
          "wpppprrorrrppppw",
          "wpppbrrrrrrbpppw",
          "wppbppprrpppbppw",
          "wpbppppppppppbpw",
          "wppppppppppppppw",
          "bbbbbbbbbbbbbbbb",
        ],
      },
      {
        claim: "Mud could stop a cannonball", verdict: "SUPPORTED",
        explanation: "Some iron balls lodged in the mud instead of bouncing. That doesn’t mean every shot stopped.",
        prompt: "Mud could stop a cannonball. Could it stop an army?",
        art: [
          ".......ssss......",
          ".....ssgggggg....",
          "....sswwwggggg...",
          "....swssggggkk...",
          "...sggsgggggkkk..",
          "...sgggggggkkkk..",
          ".b.gggggggkkkkk..",
          "..bgggggkkkkkk.b.",
          ".bbbkkkkkkkkkbbb.",
          "bbmmbbbkkkkbbbmmm",
          "mmmmmmmbbbbmmmmmm",
        ],
      },
    ];
    const results = theories.map(({ verdict, explanation }) => h("div", { class: "theory-result", hidden: true },
      h("strong", { class: "theory-verdict" }, verdict), h("p", {}, explanation)));
    const shelf = h("ol", { class: "theory-shelf", "aria-label": "Four theories about Waterloo" },
      theories.map(({ claim }, i) => h("li", { class: "wl-panel" }, h("h3", { class: "theory-claim" }, claim),
        results[i], h("span", { "aria-hidden": "true" }, "?"))));
    const colours = { w: C.white, s: C.steel, a: C.smokeDark, g: C.prussian, k: C.dark, r: C.red, o: C.ember, y: C.flash,
      p: C.cream, b: C.thatch, m: C.mudWet };
    const alt = "On the shelf, from left to right: an erupting volcano, a horseshoe, a sealed letter and an iron ball in mud.";
    const slide = diorama({
      id: "theories", group: "after", title: "Which theories hold up?", alt, ms: 400, first: 400,
      beats: [
        { cam: { p: [0, 5, 100], t: [0, -5, 0], f: 20.2 }, light: { ...lights.noon, top: lights.night.top, low: lights.night.low, fog: [120, 180] },
          alt, say: "Pick one you can prove and one you can rule out." },
        ...theories.map(({ prompt }) => ({ alt, say: prompt })),
      ],
      onBeat(n) { results.forEach((result, i) => {
        result.hidden = i >= n;
        result.parentElement.toggleAttribute("data-current", i === n - 1);
      }); },
      layers: ["ground"],
      statics({ ground }) {
        // Half-unit tiles on quarter-unit relief. The wax seal stands proud of the paper.
        theories.forEach(({ art }, i) => {
          ground.at((i - 1.5) * 15, 0, 0).box(0, -.5, 0, 13.5, 1, 5, C.woodDark).box(0, -.125, 0, 13.5, .25, 5, C.brass);
          art.forEach((row, y) => [...row].forEach((key, x) => {
            if (key !== ".") ground.box((x - (row.length - 1) / 2) * .5, (art.length - y - .5) * .5, 0,
              .5, .5, key === "r" || key === "o" ? 1.5 : 1, colours[key]);
          }));
        });
      },
      paint() {},
    });
    slide.el.querySelector(".wl-head").after(shelf);
    return slide;
  },
});
