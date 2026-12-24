// Light authoring skeleton: edit this file and the matching sections of the canonical slide list together.
// Rerunning scaffold.mjs updates engine files but preserves this talk, even without --scheme light.
// The scheme is the author's choice: `scheme: "light"` keeps every band light for every viewer (the runtime never
// follows the viewer's prefers-color-scheme), so colours below are written for a pale canvas only.
(() => {
  const TITLE = "%TITLE%";
  const css = `
    .minimal { display: grid; align-content: center; gap: 36px; padding: 140px; color: #1f2328;
      font: 400 40px/1.4 var(--sans); }
    .minimal h1, .minimal h2 { margin: 0; font: 700 100px/1.1 var(--display); }
    .minimal p { margin: 0; max-width: 1400px; color: #424a53; }
  `;
  // Partial band theme over the runtime's light default (light: true, blend: "multiply", glow: 0.5): glows tint the
  // canvas, the pattern is faint dark ink and accent[2] is dark enough for band header text. Dots and crosses draw
  // 2.5x the major alpha, so keep them off light bands or lower grid[3] and grid[4] to match.
  const theme = {
    base: [246, 248, 250],
    pal: ["#aceebb", "#b6e3ff", "#6fdd8b", "#d8b9ff"],
    grid: [31, 35, 40, 0.03, 0.05],
    accent: ["#1a7f37", "#2da44e", "#116329", "#dafbe1"],
    cell: 40,
    ang: 0,
    prog: [0],
  };
  window.CracktroDeck.create({
    width: 1920,
    height: 1080,
    scheme: "light",
    css,
    themes: { intro: theme, story: theme, finale: theme },
    // The runtime inserts this header before the first slide in the story band.
    bands: { story: ["Your story", "Replace this band with your first chapter", "your-story"] },
    last: "finale",
    tokens: { "--ui-accent": "#1a7f37" },
    // Light skins overlay bands through `light`; T cycles them. None can make the deck dark.
    skins: {
      paper: { title: "Paper", summary: "Soft grey canvas with green and blue glows" },
      print: {
        title: "Print",
        summary: "Pure white, no glow or pattern, for bright projectors and print",
        light: { base: [255, 255, 255], glow: 0, pattern: "none" },
      },
      sky: {
        title: "Sky",
        summary: "Pale blue canvas with faint horizontal rules",
        light: { base: [241, 248, 255], pal: ["#b6e3ff", "#80ccff", "#d8b9ff", "#b6e3ff"], pattern: "lines", accent: ["#0969da", "#218bff", "#0550ae", "#ddf4ff"] },
        tokens: { "--ui-accent": "#0969da" },
      },
      // Built-in: the GitHub look (theme.md, Built-in skins).
      github: window.CracktroDeck.skins.github,
      academic: window.CracktroDeck.skins.academic,
      dracula: window.CracktroDeck.skins.dracula,
      science: window.CracktroDeck.skins.science,
      business: window.CracktroDeck.skins.business,
      editorial: window.CracktroDeck.skins.editorial,
      fieldbook: window.CracktroDeck.skins.fieldbook,
      workshop: window.CracktroDeck.skins.workshop,
      poster: window.CracktroDeck.skins.poster,
      gallery: window.CracktroDeck.skins.gallery,
      circuit: window.CracktroDeck.skins.circuit,
      folio: window.CracktroDeck.skins.folio,
      tempo: window.CracktroDeck.skins.tempo,
      transit: window.CracktroDeck.skins.transit,
      storybook: window.CracktroDeck.skins.storybook,
      broadcast: window.CracktroDeck.skins.broadcast,
      courtroom: window.CracktroDeck.skins.courtroom,
      weather: window.CracktroDeck.skins.weather,
      flightdeck: window.CracktroDeck.skins.flightdeck,
      playbill: window.CracktroDeck.skins.playbill,
      tabletop: window.CracktroDeck.skins.tabletop,
      comics: window.CracktroDeck.skins.comics,
      recipe: window.CracktroDeck.skins.recipe,
      pattern: window.CracktroDeck.skins.pattern,
      chalkboard: window.CracktroDeck.skins.chalkboard,
      labpaper: window.CracktroDeck.skins.labpaper,
      koka: window.CracktroDeck.skins.koka,
    },
    skin: "%SKIN%",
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
