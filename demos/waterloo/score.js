// The march. The drum patterns are original to this deck, written in the style of 1815. None is a transcription
// of a period call: the ordinance plates could not be read while building it. The tunes are original too, except
// two written from memory: the opening of La Marseillaise (1792) and a fife line after The British Grenadiers.
(() => {
  "use strict";

  // A layer enters at one step and leaves at another: gain opens it, intensity closes it.
  const between = (from, to, gain) => ({
    gain,
    bind: {
      ...(from ? { gain: { source: `--reveal-${from}`, range: [0, gain], smooth: .12 } } : {}),
      ...(to ? { intensity: { source: `--reveal-${to}`, range: [1, 0], smooth: .08 } } : {}),
    },
  });
  const drum = (motif, gain, extra = {}) => ({ instrument: "tambour", motif, beats: .5, everyBars: 2, sync: "deck", gain, ...extra });
  const corps = (motif, gain, extra = {}) => drum(motif, gain, { transpose: -2, delay: .014, ...extra });
  const tune = (motif, gain, extra = {}) => ({ instrument: "chip", motif, beats: .5, everyBars: 4, sync: "deck", gain, cutoff: 2600, ...extra });
  const fife = (motif, gain, extra = {}) => tune(motif, gain, { pan: -.6, transpose: 12, cutoff: 4200, ...extra });
  const prussian = (motif, gain, extra = {}) => drum(motif, gain, { pan: .65, transpose: -5, ...extra });
  const low = (motif, gain, extra = {}) => ({ instrument: "bass", motif, beats: 1, everyBars: 4, sync: "deck", transpose: -12, gain, ...extra });

  // Gains below set the balance between slides. One factor brings the loudest, the Guard's attack, under the mix limit.
  const LEVEL = .54;
  const level = rows => rows && Object.fromEntries(Object.entries(rows).map(([name, { bind, ...row }]) => [name, { ...row, gain: row.gain * LEVEL,
    ...(bind ? { bind: { ...bind, ...(bind.gain ? { gain: { ...bind.gain, range: bind.gain.range.map(g => g * LEVEL) } } : {}) } } : {}) }]));
  const scopes = all => Object.fromEntries(Object.entries(all).map(([id, rows]) => [id, level(rows)]));

  window.WaterlooScore = {
    key: "D", scale: "major", bpm: 100, seed: 1815,
    motifs: {
      march: { degrees: [3, null, 1, 1, 2, null, 1, null, 3, null, 1, 1, 5, null, 2, null] },
      assembly: { degrees: [2, 1, 1, 2, null, 1, 3, null, 2, 1, 1, 2, 5, null, null, 3] },
      dawn: { degrees: [1, null, null, 1, 2, null, null, null, 1, null, 4, null, null, 2, null, null] },
      alarm: { degrees: [3, 3, null, 2, 3, 3, null, 2, 4, 2, 4, 2, 5, null, null, 2] },
      charge: { degrees: [2, 1, 2, 1, 2, 1, 2, 1, 3, 1, 2, 1, 4, 1, 3, 1] },
      grenadier: { degrees: [3, null, 3, null, 4, 1, 2, null, 3, null, 3, null, 5, null, null, 2] },
      broken: { degrees: [2, 1, null, 1, 2, null, null, 1, null, null, 3, null, null, null, null, null] },
      recall: { degrees: [4, null, 2, null, null, null, 4, null, 2, null, null, null, null, null, null, null] },
      retreat: { degrees: [1, null, null, null, 2, null, null, null, 1, null, null, null, 4, null, null, null] },
      parley: { degrees: [5, null, null, null, 2, null, null, null, 5, null, null, null, 2, null, null, null] },
      steady: { degrees: [2, null, 1, 1, 2, null, 1, 1, 2, null, 1, 1, 3, null, 4, null] },
      heart: { degrees: [1, null, 1, null, 1, null, 1, null, 1, null, 1, null, 1, null, 1, null] },
      drill: { degrees: [2, null, 1, null, 1, null, 1, null, 1, null, 1, null, 1, null, 1, null, 1, null, 1, null] },
      eagle: { degrees: [8, null, 8, 10, 12, null, 12, 10, 9, null, 9, 11, 10, null, 8, null, 8, null, 8, 10, 13, null, 12, 10, 11, 10, 9, 7, 8, null, null, null] },
      answer: { degrees: [12, null, 12, 13, 12, null, 10, 8, 9, null, 10, 9, 8, null, 5, null, 12, null, 12, 13, 15, null, 13, 12, 10, 9, 8, 9, 8, null, null, null] },
      flank: { degrees: [8, 8, 10, 8, 12, null, 10, null, 9, 9, 11, 9, 13, null, 12, null, 8, 8, 10, 12, 15, null, 13, 12, 11, 9, 10, 9, 8, null, 8, null] },
      grenadiers: { degrees: [5, 8, null, 5, 8, 9, 10, null, 8, 10, 12, null, 11, 9, 8, null, 5, 8, null, 5, 8, 9, 10, 12, 11, 9, 7, 9, 8, null, null, null] },
      king: { degrees: [1, null, 5, null, 8, null, 5, null, 6, null, 4, null, 5, null, null, null] },
      road: { degrees: [1, null, 5, null, 4, null, 5, null, 6, null, 4, null, 5, null, 1, null] },
      marseillaise: { degrees: [5, 5, 8, 8, 9, 9, 12, null, 10, null, null, null] },
      rain: { degrees: [8, null, 7, null, 5, null, null, 6, null, 5, null, 3, null, null, null, null] },
      cold: { degrees: [15, null, null, null, 13, null, null, 12, null, null, null, null, 10, null, null, null] },
      watch: { degrees: [8, null, null, 9, null, 7, null, null, 8, null, null, 5, null, 6, null, null] },
      island: { degrees: [12, null, 13, 12, 10, null, 8, null, 9, null, 10, 9, 6, null, 8, null, 12, null, 13, 15, 13, null, 12, 10, 9, null, 7, null, 8, null, null, null] },
      night: { degrees: [6, null, null, 5, null, 3, null, null, 4, null, null, 3, null, 1, null, null] },
    },
    bands: scopes({
      road: { ground: { instrument: "drone", notes: [38, 45], gain: .014, cutoff: 420 } },
      // No drone under the battle: when the Guard stops, everything has to stop.
      after: { ground: { instrument: "pad", notes: [50, 57], gain: .01, cutoff: 700 } },
    }),
    slides: scopes({
      title: {
        drum: drum("march", .05), corps: corps("march", .024, { pan: .25 }),
        lead: tune(["eagle", "answer"], .03), bass: low("road", .03),
      },
      "count-the-enemy": {
        heart: drum("heart", .045),
        lead: { instrument: "bloom", motif: "watch", beats: .5, everyBars: 2, sync: "deck", gain: .03 },
      },
      "flight-of-the-eagle": {
        drum: drum("march", .04), corps: corps("march", .03, between(3, 0, .03)),
        call: drum("assembly", .04, { pan: -.2, ...between(4, 0, .04) }),
        lead: tune(["eagle", "answer"], .028, between(0, 0, .028)),
        song: { instrument: "bell", motif: "marseillaise", beats: .5, everyBars: 4, sync: "deck", ...between(2, 3, .03) },
        bass: low("road", .034, between(4, 0, .034)),
      },
      "night-of-rain": {
        rain: { instrument: "air", cutoff: 1500, ...between(0, 2, .022) },
        muffled: drum("retreat", .035, { transpose: -5, ...between(0, 2, .035) }),
        dawn: drum("dawn", .045, between(2, 0, .045)),
        lead: { instrument: "bloom", motif: "rain", beats: .5, everyBars: 2, sync: "deck", gain: .034 },
      },
      "cannon-versus-mud": {
        crisp: drum("steady", .045, { pan: -.4 }),
        dull: drum("dawn", .04, { pan: .4, transpose: -12, cutoff: 420, ...between(2, 0, .04) }),
        skip: { instrument: "pluck", notes: [62], gain: .05, transpose: 12, cue: { step: 1 } },
        thud: { instrument: "kick", gain: .08, transpose: -5, cue: { step: 2 } },
        lead: { instrument: "pluck", motif: ["eagle", "answer"], beats: .5, everyBars: 4, sync: "deck", gain: .03 },
      },
      "year-without-summer": {
        rumble: { instrument: "drone", notes: [26, 33], cutoff: 220, gain: .035 },
        lead: { instrument: "glass", motif: "cold", beats: .5, everyBars: 2, sync: "deck", gain: .024 },
      },
      "the-hill-is-a-trap": {
        hush: { instrument: "drone", notes: [38], gain: .012, cutoff: 300 },
        lead: { instrument: "bloom", motif: "watch", beats: .5, everyBars: 2, sync: "deck", ...between(0, 5, .03) },
        hides: { instrument: "tambour", gain: .06, cue: { step: 1 } },
        shields: { instrument: "tambour", gain: .06, transpose: 2, cue: { step: 2 } },
        exhausts: { instrument: "tambour", gain: .06, transpose: 3, cue: { step: 3 } },
        blinds: { instrument: "tambour", gain: .06, transpose: 5, cue: { step: 4 } },
        volley: { instrument: "texture", gain: .08, cutoff: 2400, cue: { step: 5 } },
        fife: fife("grenadiers", .028, between(5, 0, .028)),
      },
      "sixty-paces": {
        drill: drum("drill", .045, { beats: 1, everyBars: 5 }),
        lead: { instrument: "bloom", motif: "watch", beats: .5, everyBars: 2, sync: "deck", gain: .032 },
      },
      "reach-and-rate": {
        drill: drum("drill", .045, { beats: 1, everyBars: 5 }),
        lead: { instrument: "pluck", motif: "king", beats: .5, everyBars: 2, sync: "deck", transpose: 12, gain: .032 },
      },
      "first-assaults": {
        drum: drum("march", .045, between(0, 3, .045)), corps: corps("march", .025),
        lead: tune(["eagle", "answer"], .03, between(0, 2, .03)), bass: low("road", .032),
        alarm: drum("alarm", .05, { pan: .2, ...between(2, 3, .05) }),
        charge: drum("charge", .06, between(3, 0, .06)),
        fife: fife("grenadiers", .02, between(4, 0, .02)),
        volley: { instrument: "texture", gain: .08, cutoff: 2400, cue: { step: 4 } },
        prussian: prussian("steady", .012, between(2, 0, .012)),
      },
      "horses-and-squares": {
        drum: drum("charge", .05), corps: corps("charge", .026, { pan: .2 }), bass: low("road", .034),
        lead: tune("flank", .026), prussian: prussian("steady", .022), fife: fife("grenadiers", .016, { pan: -.7 }),
      },
      "two-battles-at-once": {
        alarm: drum("alarm", .05, between(1, 0, .05)), drum: drum("march", .036),
        prussian: prussian("steady", .034), column: low("king", .04, { pan: .6 }),
        lead: tune("king", .026, { pan: .5, everyBars: 2, transpose: 12 }),
      },
      "the-guard-recoils": {
        call: drum("grenadier", .055, between(0, 2, .055)),
        corps: corps("charge", .034, { pan: .15, ...between(1, 3, .034) }),
        charge: drum("charge", .062, between(1, 3, .062)),
        lead: tune("flank", .032, between(0, 2, .032)),
        crash: { instrument: "texture", gain: .1, cutoff: 2800, cue: { step: 3 } },
        broken: drum("broken", .05, between(4, 5, .05)),
        recall: drum("recall", .03, { transpose: 3, ...between(4, 5, .03) }),
        fife: fife("grenadiers", .032, between(5, 0, .032)),
        prussian: prussian("steady", .06, between(5, 0, .06)),
      },
      "hour-by-hour": {
        drum: drum("march", .03), lead: { instrument: "pluck", motif: ["eagle", "answer"], beats: .5, everyBars: 4, sync: "deck", gain: .028 },
        prussian: prussian("steady", .02),
      },
      "flying-ambulances": {
        muffled: drum("retreat", .034, { transpose: -7 }),
        lead: { instrument: "bloom", motif: "night", beats: .5, everyBars: 2, sync: "deck", transpose: 12, gain: .034 },
      },
      "one-cube-ten-men": false,
      "the-last-island": {
        sea: { instrument: "air", gain: .014, cutoff: 700 },
        parley: drum("parley", .02, { transpose: -5, ...between(0, 1, .02) }),
        lead: { instrument: "glass", motif: "island", beats: .5, everyBars: 4, sync: "deck", gain: .028 },
      },
      theories: {
        lead: { instrument: "pluck", motif: "watch", beats: .5, everyBars: 2, sync: "deck", gain: .03 },
      },
      "mud-and-march": {
        prussian: prussian("steady", .062, between(2, 0, .062)),
        corps: prussian("steady", .032, { pan: .4, transpose: -7, delay: .014, ...between(2, 0, .032) }),
        lead: tune("king", .026, { pan: .5, everyBars: 2, transpose: 12, ...between(2, 0, .026) }),
      },
    }),
  };
})();
