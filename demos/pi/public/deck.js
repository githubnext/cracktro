// Shared visual vocabulary for the Pi product explainer; slide content lives in deck/<id>.js.
(() => {
  const TITLE = "Headless Pi in GitHub Agentic Workflows";
  // Talk-specific adaptations of pinned TUI colors, not Pi brand swatches.
  const paper = "#F8F6F1";
  const card = "#FFFFFF";
  const ink = "#1F2328";
  const secondary = "#424A53";
  const rule = "#716D77";
  const css = `
    :where(.pi-slide, .minimal) {
      display: grid; align-content: start; gap: 40px; padding: 104px 140px;
      color: var(--pi-ink); font: 400 44px/1.28 var(--sans);
    }
    .minimal, .pi-slide--center { align-content: center; }
    :where(.pi-slide, .minimal) h1 { margin: 0; font: 700 114px/1.04 var(--display); }
    :where(.pi-slide, .minimal) h2 { margin: 0; font: 700 80px/1.08 var(--display); }
    :where(.pi-slide, .minimal) p { margin: 0; max-width: 1260px; }
    .minimal p, .pi-note { color: var(--pi-secondary); }
    .pi-note { font-size: 34px; }
    .pi-label {
      color: var(--pi-secondary); font: 600 28px/1.2 var(--mono);
      letter-spacing: .08em; text-transform: uppercase;
    }
    .pi-records { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 40px; }
    .pi-record {
      min-width: 0; padding: 36px 40px; display: grid; align-content: start; gap: 24px;
      border: 2px solid var(--pi-rule); border-radius: 12px; background: var(--surface);
    }
    .pi-record h3 { margin: 0; font: 700 48px/1.12 var(--display); }
    .pi-record hr { width: 100%; margin: 0; border: 0; border-top: 2px solid var(--pi-rule); }
    .pi-literal { margin: 0; font: 500 42px/1.24 var(--mono); font-variant-ligatures: none; }
    pre.pi-literal { white-space: pre-wrap; }
    .pi-rejection { color: var(--pi-rejection); font-weight: 700; }
    /* A legible still; the owning slide may reveal it on its step. */
    .pi-return {
      display: flex; align-items: center; gap: 24px; color: var(--pi-return);
      font: 600 34px/1.2 var(--sans);
    }
    .pi-return-arrow { display: block; flex: none; fill: none; stroke: currentColor; }
    html.motion-off .pi-return, html.motion-off .pi-return * { animation: none; transition: none; }
    @media (prefers-reduced-motion: reduce) {
      .pi-return, .pi-return * { animation: none; transition: none; }
    }
  `;
  const TOURS = {
    "gh-aw": {
      title: "Headless Pi: from issue to reply",
      summary: "Trace Pi's tool calls in the Unified Agent Session (UAS). Did the reply reach GitHub?",
      slides: [
        "how-pi-works", "before-the-call", "who-edits", "the-return-arrow",
        "steer-the-run", "whose-permissions", "providers-and-mcp", "embed-and-rpc", "what-changed",
      ],
    },
  };
  const skins = {
    "two-records": {
      title: "Two Records",
      summary: "Warm editorial paper, white records and neutral rules",
      scheme: "light",
      imageStyle: "No generated imagery. Use flat, labeled editorial records and one violet return arrow.",
      light: {
        base: [248, 246, 241],
        pattern: "none",
        glow: 0,
        drift: 0,
        accent: [ink, secondary, ink, card],
      },
      tokens: {
        "--surface": card,
        "--pi-paper": paper,
        "--pi-ink": ink,
        "--pi-secondary": secondary,
        "--pi-rule": rule,
        "--pi-return": "#6532A5",
        "--pi-rejection": "#8D4400",
        "--ui-accent": ink,
        "--ui-bg": card,
        "--ui-line": rule,
        "--ui-fg": secondary,
        "--ui-hi": ink,
        "--ui-dot": rule,
      },
      loader: { "--ld-bg": paper, "--ld-fg": ink, "--ld-muted": secondary, "--ld-accent": ink, "--ld-track": rule },
      css: `
        html[data-scheme="light"][data-skin="two-records"] { background: var(--pi-paper); }
        body.light .stage .l-grad .ch { color: var(--pi-ink); background: none; }
        body.light :is(.cr-dots, .cr-dots .cr-drow, .cr-stp, .cr-stp.end) { opacity: 1; }
        body.light .cr-dots button, body.light .cr-dots button.sub { background: var(--ui-dot); }
        body.light .cr-dots button.hd {
          background: transparent; border: 2px solid var(--ui-dot); box-shadow: none;
        }
        body.light .cr-dots button.on { background: var(--ui-hi); border-color: var(--ui-hi); }
        body.light .cr-stp i { box-shadow: inset 0 0 0 1.5px var(--ui-dot); }
        body.light .cr-stp.end i.d { background: var(--ui-dot); }
        body.light :is(.cr-snd, .cr-fzb, .cr-smb, .cr-mrb, .cr-ksb, .cr-ccb, .cr-vcb, .cr-wzb, .cr-vnb, .cr-dock-action, .cr-arrows button) {
          background: var(--ui-bg); color: var(--ui-fg); border-color: var(--ui-line);
        }
        body.light .cr-vnb.head { background: var(--ui-hi); border-color: var(--ui-hi); color: var(--ui-bg); }
      `,
    },
  };
  window.CracktroDeck.create({
    scheme: "light",
    skins,
    skin: "two-records",
    width: 1920,
    height: 1080,
    css,
    tours: TOURS,
    // Title and finale groups have no band headers.
    bands: {
      product: ["Two matches. Zero changes.", "A rejected tool result can shape the next model request", "product"],
      control: ["Control and context", "Steer the run, keep the session, respect the permissions", "control"],
      extensibility: ["Extend the harness", "Choose the seam: instructions, code, providers or an embedded session", "extensibility"],
    },
    last: "finale",
    sound: false,
    type: {
      sans: '"Mona Sans", -apple-system, "Segoe UI", sans-serif',
      mono: '"Monaspace Neon", ui-monospace, Menlo, monospace',
      faces: [
        { family: "Mona Sans", src: 'url("fonts/MonaSansVF.woff2") format("woff2")', weight: "200 900", stretch: "100% 125%", display: "block" },
        { family: "Monaspace Neon", src: 'url("fonts/MonaspaceNeonVF.woff") format("woff")', weight: "200 800", display: "block" },
      ],
    },
    captions: window.CracktroCaptions,
    voice: window.CracktroVoice,
    kit: () => ({ TITLE }),
  });
})();
