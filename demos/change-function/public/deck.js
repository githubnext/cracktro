(() => {
  const css = `
    .switch-slide { box-sizing:border-box; padding:76px 120px 110px; color:light-dark(#172833,#f8f4e9); font:400 36px/1.35 var(--sans); background:light-dark(#f5f2e9,#111c25); }
    .switch-slide h1,.switch-slide h2,.switch-slide p { margin:0; }
    .switch-slide h1,.switch-slide h2 { font:750 83px/1.05 var(--display); letter-spacing:-.03em; max-width:1550px; }
    .switch-slide .eyebrow { color:light-dark(#344c56,#b8cbd1); font:700 22px/1.2 var(--mono); letter-spacing:.13em; text-transform:uppercase; margin-bottom:24px; }
    .switch-slide .lead { max-width:1440px; color:light-dark(#273e48,#d5e0df); margin-top:24px; }
    .switch-slide .cf-stage { margin-top:38px; display:flex; gap:26px; align-items:stretch; }
    .switch-slide .panel { flex:1; min-width:0; padding:32px 38px; border:2px solid light-dark(#687b80,#536571); background:light-dark(#fffdf7,#1b2b35); border-radius:14px; }
    .switch-slide .panel strong { display:block; font-size:42px; margin-bottom:10px; }
    .switch-slide .warm { border-color:light-dark(#a85a00,#efb75d); } .switch-slide .warm strong,.switch-slide .amber { color:light-dark(#854600,#ffd080); }
    .switch-slide .cool { border-color:light-dark(#176288,#6abfe4); } .switch-slide .cool strong,.switch-slide .blue { color:light-dark(#07547c,#9bdcff); }
    .switch-slide .small { font-size:25px; color:light-dark(#344c56,#c4d2d3); line-height:1.35; }
    .switch-slide .source { margin-top:24px; font-size:22px; color:light-dark(#344c56,#c4d2d3); }
    .switch-slide a { color:light-dark(#00547e,#a4dfff); text-decoration:underline; }
    .switch-slide .big-number { font-size:150px; font-weight:800; line-height:1; color:light-dark(#854600,#ffd080); }
    .switch-slide .cool .big-number { color:light-dark(#07547c,#9bdcff); }
    .switch-slide label { display:block; font-weight:700; font-size:27px; margin-bottom:8px; }
    .switch-slide input[type=range] { width:100%; accent-color:light-dark(#07547c,#87d4f5); height:36px; }
    .switch-slide button { background:light-dark(#173d50,#e9f6f7); color:light-dark(#fff,#11252e); font:700 25px var(--sans); padding:14px 22px; border:0; border-radius:8px; cursor:pointer; }
    .switch-slide :focus-visible { outline:5px solid light-dark(#00547e,#fff); outline-offset:5px; }
    .switch-slide .readout { font-size:30px; margin-top:14px; min-height:82px; }
    .switch-slide .switchboard { margin-top:65px; width:1300px; max-width:100%; padding:50px 60px; background:light-dark(#fffdf7,#1b2b35); border:3px solid light-dark(#687b80,#9aafb0); border-radius:30px; display:flex; align-items:center; gap:55px; }
    .switch-slide .track { width:340px; height:130px; border:5px solid light-dark(#176288,#9bdcff); border-radius:90px; background:light-dark(#dcecf1,#294754); display:flex; align-items:center; padding:10px; box-sizing:border-box; }
    .switch-slide .knob { width:100px; height:100px; border-radius:50%; background:light-dark(#a85a00,#ffd080); }
    .switch-slide .takeaway { font-size:66px; font-weight:750; max-width:790px; line-height:1.1; }
  `;
  const theme = { base:[17,28,37], pal:['#111c25','#1b2b35','#253943','#15262f'], grid:[150,180,185,0.02,0.04], accent:['#9bdcff','#ffd080','#e7f2ef','#6abfe4'], cell:40, ang:0, prog:[0] };
  // "Small steps": a quiet D pentatonic call and answer over a steady low pulse.
  const sound = window.CracktroDeck.synth({ soundtrack: {
    seed: 2305, bpm: 96, key: 'D', scale: 'pentatonic',
    motifs: {
      call: { degrees: [1, 5, 6, null, 5, 3, 2, null] },
      answer: { degrees: [1, 5, 6, null, 8, 6, 5, null] },
      turn: { degrees: [1, 5, 6, null, 3, 2, 1, null] },
      pulse: { degrees: [1, null, 5, null, 1, null, 3, null] },
    },
    layers: {
      melody: { instrument: 'bloom', motif: ['call', 'answer', 'call', 'turn'], everyBars: 2, beats: .5, gain: .045, cutoff: 1100 },
      pulse: { instrument: 'bass', motif: 'pulse', everyBars: 2, beats: .5, transpose: -12, gain: .016 },
    },
    bands: { story: { bed: { instrument: 'pad', notes: [50, 57], gain: .012, cutoff: 650 } } },
  } });
  window.CracktroDeck.create({ scheme:'auto', skin:'tempo', skins:window.CracktroDeck.skins, width:1920, height:1080, css,
    sound, themes:{ intro:theme, story:theme, finale:theme }, last:'finale', captions:window.CracktroCaptions,
    kit:()=>({}) });
})();
