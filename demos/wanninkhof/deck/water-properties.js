window.CracktroDeck.slide({
  id: "water-properties",
  scope: true,
  build({ art, slide, label, text, line, rect, dot, reveal }) {
    const visual = art("At 20 degrees Celsius, the paper uses Schmidt number 600 for CO2 in fresh water and 660 in seawater. A second branch shows why solubility is a separate input.", [
      rect(0, 58, 1440, 406, "deep", 16),
      line("M56 272H1384"),
      label(56, 114, "FRESH WATER", "foam"), label(56, 329, "SEAWATER", "foam"),
      dot(234, 173, 9, "foam"), dot(265, 195, 8, "foam"), dot(299, 174, 12, "foam"),
      dot(234, 384, 9, "foam"), dot(266, 407, 8, "foam"), dot(303, 378, 12, "foam"),
      text(392, 211, "600", "big"), text(392, 427, "660", "big"),
      label(56, 28, "REFERENCE CONDITIONS  /  CO₂ AT 20°C", "mist"),
      label(575, 183, "SCHMIDT NUMBER", "lime"), label(575, 398, "SCHMIDT NUMBER", "lime"),
      reveal(1, [
        rect(883, 98, 506, 320, "shelf", 14),
        label(923, 151, "A SEPARATE INPUT TO FLUX", "foam"), text(923, 218, "Solubility", "value"),
        text(923, 275, "How much gas dissolves"),
        text(923, 315, "at a given partial pressure."),
        text(923, 368, "Depends on gas, temperature and salinity.", "axis-label"),
      ]),
      label(0, 514, "Sc = WATER'S KINEMATIC VISCOSITY ÷ GAS DIFFUSIVITY", "mist"),
    ]);
    return { ...slide({
      tag: "08 / Transfer to another setting", title: "Same wind, different water.",
      lead: "Diffusion and solubility need their own inputs. The wind does not tell you either one.", visual,
      source: "EQ. 1 AND APPENDIX: TABLE A1 (SCHMIDT NUMBER) · TABLE A2 (SOLUBILITY)",
      steps: ["Separate the Schmidt number used to scale transfer velocity from solubility used to calculate flux."],
    }), group: "What wind leaves out" };
  },
});
