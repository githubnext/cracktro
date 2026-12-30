// Writes public/deck/<id>.js, slides.md, slides/<id>.md and references/<id>.json from this spec and
// public/evidence.json. Run from anywhere: node demos/polychromy/research/build.mjs
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const catalog = JSON.parse(readFileSync(new URL("public/evidence.json", root), "utf8"));
const artifact = id => catalog.artifacts.find(a => a.id === id);
const slides = [];
const add = (id, data) => slides.push({ id, ...data });
const point = (head, text, src, cls) => ({ head, text, src, ...(cls && { class: cls }) });

const chapters = {
  white: "A · The illusion of white marble",
  detective: "B · The archaeological detective",
  palette: "C · The ancient artist’s palette",
  sculpture: "D · Reconstructing the sculptures",
  parthenon: "E · The Parthenon in colour",
  athens: "F · Walking through ancient Athens",
  finale: "Close",
};

add("title", { view: "hero", group: "title", level: "h1", image: "title-art", eyebrow: "An archaeological investigation",
  title: "The Lost Colors of Ancient Greece",
  sub: "Every image of a sculpture or building here is AI-made. Every colour claim carries a source and an evidence class.",
  summary: "Greek sculpture and architecture were painted; this exhibition separates what was detected from what is imagined.",
  keywords: "polychromy, Greek sculpture, reconstruction, evidence",
  captions: ["Welcome to an investigation of colour that time removed.", "The pictures are generated. The claims are sourced, and graded region by region."] });

add("hook-white", { view: "feature", group: "white", image: "peplos-bare", width: 480, height: 720,
  title: "This is the Greece we learned to picture",
  caption: "AI study of a bare marble kore. It is not a photograph of the ‘Peplos Kore’.",
  summary: "The familiar white statue is a modern encounter with a weathered surface.",
  keywords: "white marble, classical ideal, preservation",
  points: [
    point("Familiar", "Pale marble, soft shadow, no colour: the look most of us call ‘classical’.", ["acro-exhibit"]),
    point("Weathered", "Burial, exposure and cleaning removed much paint. What survives varies from statue to statue.", ["acro-exhibit", "namuseum"]),
    point("The question", "What was on this surface, and how could anyone know?", ["acro-research"]),
  ],
  captions: ["Picture Greek sculpture and you probably picture white stone.", "That is what survived, which is not the same as what was made."] });

add("traces", { view: "feature", group: "white", image: "microscope",
  title: "Colour survived, in traces",
  caption: "AI illustration of paint grains under magnification. It is not a measured micrograph.",
  summary: "Archaic sculptures from the Acropolis keep real, variable remains of paint.",
  keywords: "pigment traces, Acropolis, Archaic sculpture",
  points: [
    point("On the Acropolis", "The Acropolis Museum reports colour remains on Archaic statues and studies them in a dedicated programme.", ["acro-exhibit", "acro-research"], "observed"),
    point("On the Parthenon", "Imaging found Egyptian blue and a purple colorant on sculptures that look white.", ["verri-2023"], "observed"),
    point("On one sphinx", "Azurite, cinnabar and carbon black were identified on a grave monument in New York.", ["met-sphinx"], "observed"),
  ],
  captions: ["The evidence is not a legend. Paint is still there.", "It is patchy, and each patch speaks only for its own spot."] });

add("reception", { view: "timeline", group: "white", title: "How white became ‘classical’",
  summary: "Colour was known and debated long before the current imaging methods.",
  keywords: "reception history, Winckelmann, Treu, museum practice",
  events: [
    { when: "Antiquity", head: "Painted statues are ordinary", text: "Plato uses painting the parts of a statue as an everyday analogy. Literature, not a workshop manual.", src: ["plato"] },
    { when: "1760s", head: "Winckelmann’s white ideal", text: "His ideal of whiteness shaped modern taste, yet he also noted colour on an archaising Artemis.", src: ["winckelmann"] },
    { when: "1880s", head: "Treu commissions colour", text: "Georg Treu had coloured reconstructions made: the argument is not new.", src: ["winckelmann", "techne-2019"] },
    { when: "1975", head: "A painted Cambridge cast", text: "Robert Cook painted a Peplos Kore cast as an openly modern interpretation.", src: ["cam-peplos"] },
    { when: "2012", head: "Archaic Colours", text: "The Acropolis Museum opened a research programme and public experiment.", src: ["acro-exhibit"] },
    { when: "2023", head: "Parthenon surfaces", text: "A study found paint and carved textile textures on the Parthenon sculptures.", src: ["verri-2023"] },
  ],
  captions: ["Modern taste for white marble has a history.", "So does the opposite argument. Step through both."] });

add("loss-intent", { view: "feature", group: "white", title: "Loss is not the artist’s intention",
  summary: "Bare marble today does not show that an area was meant to be bare, nor that it was painted.",
  keywords: "absence of evidence, loss, artistic intention",
  points: [
    point("Do not read loss as design", "A blank area may once have carried paint that left nothing detectable.", ["london-charter"]),
    point("Do not fill it with certainty", "Nor does a blank area prove colour. It stays ‘unknown’.", ["london-charter"], "unknown"),
    point("Do not generalise", "One coloured spot does not establish a whole statue, and one statue does not stand for Greek art.", ["perspective-2018"]),
  ],
  captions: ["Missing paint is missing information.", "It licenses neither a white statue nor a confident repaint."] });

add("three-views", { view: "feature", group: "white", image: "peplos-museum", width: 480, height: 720,
  title: "Three views of every case",
  caption: "AI colour hypothesis for a kore. The real object is linked from its case study.",
  summary: "Each case study keeps the object today, academic work and our AI image distinct.",
  keywords: "comparison, academic reconstruction, AI disclosure",
  points: [
    point("Today", "The surviving object. No museum photograph could be embedded, so we link its record and show a labelled AI stand-in.", ["acro-peplos"]),
    point("Academic reconstruction", "Published scholarship, attributed and linked. We never redraw it and call it theirs.", ["acro-research"]),
    point("AI reconstruction", "A colour-only edit of the stand-in study. It visualises listed evidence and authenticates nothing.", ["london-charter"]),
  ],
  captions: ["Today, scholarship, and a machine-made picture: three different kinds of thing.", "They are never merged."] });

add("evidence-classes", { view: "legend", group: "white", title: "Grade each surface, not each picture",
  summary: "Four evidence classes are assigned to individual regions, without numerical confidence scores.",
  keywords: "uncertainty, London Charter, evidence classes",
  sources: ["london-charter"],
  captions: ["One image can hold four levels of knowledge.", "Symbols and labels travel with every region, so colour is never the only cue."] });

add("detective", { view: "feature", group: "detective", image: "lab", title: "Looking for the invisible",
  caption: "AI illustration of a conservation laboratory. No specific instrument or museum is shown.",
  summary: "No single method reveals ancient colour; researchers combine several.",
  keywords: "conservation science, imaging, spectroscopy",
  points: [
    point("Image", "Visible, ultraviolet and luminescence images show where to look.", ["verri-2009", "uvf"]),
    point("Measure", "XRF reports elements; Raman can identify compounds.", ["xrf-rsc", "raman-rsc"]),
    point("Examine and test", "Microscopy reads layers; experiments test whether a technique works.", ["microscopy-wiki", "acro-research"]),
  ],
  captions: ["The detective work starts without touching the surface.", "Each clue answers a different question."] });

const method = (id, title, data) => add(id, { view: "method", group: "detective", method: id, title, sources: data.src, ...data });
method("vil", "Egyptian blue glows in infrared", {
  principle: "Visible light excites Egyptian blue, which emits near-infrared light a modified camera records.",
  can: "Where luminescent Egyptian blue survives, even when barely visible.",
  cannot: "Other blues, the original shade, the binder, or a colour photograph of antiquity.",
  finding: "Bands between the blue feathers of the Met’s sphinx.", src: ["verri-2009", "met-sphinx"],
  summary: "Visible-induced luminescence localises Egyptian blue only.", keywords: "VIL, Egyptian blue, near infrared",
  captions: ["Shine visible light, watch in infrared.", "Egyptian blue lights up. Silence does not mean unpainted."] });
method("uv", "Ultraviolet shows differences", {
  principle: "Materials absorb and fluoresce differently under ultraviolet light.",
  can: "Surface patterns and residues that guide where to analyse.",
  cannot: "A unique pigment or original colour from one image; later treatments can respond too.",
  finding: "UV and raking light documented ornament on the Aphaia archer.", src: ["uvf", "aegina"],
  summary: "UV imaging reveals contrasts that need other methods to interpret.", keywords: "ultraviolet, fluorescence, raking light",
  captions: ["Under ultraviolet, a plain surface can separate into patterns.", "A pattern is a lead, not an identification."] });
method("xrf", "X-ray fluorescence names elements", {
  principle: "X-rays make atoms emit characteristic secondary X-rays.",
  can: "Which elements are present at the measured spot, usually without sampling.",
  cannot: "A compound, a hue or a binder; soil and layers below also contribute.",
  finding: "Portable XRF was used on colour remains on Acropolis architecture.", src: ["xrf-rsc", "arch-2022"],
  summary: "XRF is elemental analysis and needs support to identify a pigment.", keywords: "XRF, elements, non-invasive",
  captions: ["Copper could belong to several blues or greens.", "XRF narrows the suspects. It does not convict."] });
method("raman", "Raman fingerprints compounds", {
  principle: "Laser light scatters with small shifts that depend on molecular vibrations.",
  can: "Many crystalline pigments, point by point.",
  cannot: "A full surface map; fluorescence, mixtures and degradation can hide the signal.",
  finding: "Micro-Raman identified malachite with conichalcite in green architectural paint.", src: ["raman-rsc", "arch-2022"],
  summary: "Raman spectroscopy can identify mineral phases at sampled points.", keywords: "Raman, mineral identification, spectroscopy",
  captions: ["A spectrum can work like a fingerprint.", "It identifies what was under the spot, nothing wider."] });
method("microscopy", "Microscopy reads the layers", {
  principle: "Magnification, sometimes of a tiny prepared cross-section, shows grains and their order.",
  can: "Layering, grain shape, mixtures and alteration.",
  cannot: "The whole decorative scheme; sampling is restricted and local.",
  finding: "Microscopy supported the study of the Aphaia archer’s paint.", src: ["microscopy-wiki", "aegina"],
  summary: "Microscopic examination shows paint structure at one place.", keywords: "microscopy, cross-section, layers",
  captions: ["Paint has depth, and depth has a sequence.", "Later layers can hide the earlier choice."] });
method("replication", "Experiments test technique", {
  principle: "Paint candidate pigments and binders on marble and observe how they behave.",
  can: "Whether a technique is workable and how it looks and ages.",
  cannot: "That antiquity used exactly that recipe.",
  finding: "The Acropolis Museum’s tests on Parian marble support hot-wax technique on some surfaces.", src: ["acro-research"],
  summary: "Experimental replication tests plausibility, not history.", keywords: "experimental archaeology, encaustic, replication",
  captions: ["To test a method, try it on marble.", "Success shows it could work, not that it was done."] });

add("palette", { view: "feature", group: "palette", image: "pigments", title: "A palette from minerals, earths and craft",
  caption: "AI still life of pigment materials. It is not a photograph of excavated specimens.",
  summary: "The Acropolis research identifies several mineral and synthetic pigments.",
  keywords: "pigments, minerals, Acropolis palette",
  points: [
    point("Blues and greens", "Egyptian blue, azurite, malachite and conichalcite.", ["acro-research", "arch-2022"]),
    point("Reds and yellows", "Cinnabar, hematite and ochres.", ["acro-research", "met-sphinx"]),
    point("Holding it on", "Binders and, on some surfaces, hot wax.", ["acro-research"]),
  ],
  captions: ["Start with what painters could grind, make and mix.", "A pigment list is not yet a map of where each went."] });

const pigment = (id, title, sources, data) => add(id, { view: "pigment", group: "palette", title, sources, ...data });
pigment("egyptian-blue", "Egyptian blue: made, not mined", ["verri-2009", "verri-2023", "cornice-2022"], {
  pigments: [{ name: "Egyptian blue", formula: "CaCuSi₄O₁₀", colour: "#1f46a8" }],
  points: [
    point("A synthetic pigment", "A calcium copper silicate that luminesces in the near infrared.", ["verri-2009"]),
    point("Parthenon sculpture", "Detected on pedimental and frieze figures, including figured ornament.", ["verri-2023"], "observed"),
    point("Parthenon cornice", "Reported on cyma leaves.", ["cornice-2022"], "observed"),
  ],
  summary: "Egyptian blue is synthetic and can be located by its luminescence.", keywords: "Egyptian blue, cuprorivaite, Parthenon",
  captions: ["This blue was manufactured.", "Its infrared glow makes it unusually findable."] });
pigment("greens-blues", "Copper blues and greens", ["met-sphinx", "arch-2022", "conichalcite"], {
  pigments: [
    { name: "Azurite", formula: "Cu₃(CO₃)₂(OH)₂", colour: "#1d3f8f" },
    { name: "Malachite", formula: "Cu₂CO₃(OH)₂", colour: "#2f7d55" },
    { name: "Conichalcite", formula: "CaCu(AsO₄)(OH)", colour: "#6f9a3c" },
  ],
  points: [
    point("Azurite", "Identified in the flight feathers of the Met’s sphinx.", ["met-sphinx"], "observed"),
    point("A trap", "Azurite can alter to green, so a green area today may once have been blue.", ["arch-2022"]),
    point("Malachite with conichalcite", "Identified together in green paint on an Acropolis architectural member.", ["arch-2022", "conichalcite"], "observed"),
  ],
  summary: "Copper minerals supplied blue and green, and can change colour with time.", keywords: "azurite, malachite, conichalcite, alteration",
  captions: ["Three copper minerals, two colour families.", "Today’s green is not always yesterday’s green."] });
pigment("reds", "Reds: earth and mercury", ["met-sphinx", "met-recon", "hematite", "cinnabar"], {
  pigments: [
    { name: "Hematite", formula: "Fe₂O₃", colour: "#8e3b28" },
    { name: "Cinnabar", formula: "HgS", colour: "#c0362c" },
  ],
  points: [
    point("Hematite", "Part of the proposed skin mixture on the sphinx, and reported on the Aphaia archer’s skin.", ["met-recon", "aegina", "hematite"], "supported"),
    point("Cinnabar", "Found on the sphinx’s iris, diadem, necklace and some feathers.", ["met-sphinx", "cinnabar"], "observed"),
    point("Not the same red", "A red area in a picture does not say which material made it.", ["xrf-rsc"]),
  ],
  summary: "Iron oxide and mercury sulfide give different reds.", keywords: "hematite, cinnabar, ochre, red pigment",
  captions: ["An earth red and a mercury red behave differently.", "Only analysis tells them apart."] });
add("binders", { view: "feature", group: "palette", title: "What held the colour on?",
  summary: "Wax is supported for some surfaces; no single binder is proven for Greek sculpture.",
  keywords: "binder, wax, encaustic, Pliny",
  points: [
    point("Evidence for hot wax", "The Acropolis Museum’s research supports hot-wax application on certain sculpture surfaces.", ["acro-research"], "supported"),
    point("A debated text", "Pliny (35.133) mentions circumlitio by the painter Nicias; its meaning is disputed.", ["pliny", "cavedo"], "plausible"),
    point("Open question", "Binders decay. For most surfaces here, we do not know which was used.", ["aegina"], "unknown"),
  ],
  captions: ["Pigment is only half of paint.", "The other half is often the harder question."] });

const short = { peplos: "Peplos Kore", sphinx: "Sphinx", kore675: "Kore 675", kore674: "Kore 674", rider: "Rider", phrasikleia: "Phrasikleia", archer: "Archer", pediment: "Pediment", cornice: "Cornice", calfbearer: "Calf-bearer" };
add("pigment-map", { view: "matrix", group: "palette", title: "Where each pigment is reported", labels: short,
  summary: "A presence matrix of pigments reported for catalogued objects; empty cells are not absences.",
  keywords: "pigment distribution, dataset, evidence coverage",
  note: "A dot means a source used here reports the pigment. An empty cell is not evidence of absence.",
  sources: ["met-sphinx", "aegina", "arch-2022", "cornice-2022", "verri-2023", "burlington"],
  src: ["met-sphinx", "aegina", "arch-2022", "cornice-2022", "verri-2023", "burlington"],
  pigments: [
    { name: "Egyptian blue", colour: "#3666d6", on: ["sphinx", "pediment", "cornice"] },
    { name: "Azurite", colour: "#27499c", on: ["sphinx", "archer", "cornice"] },
    { name: "Malachite", colour: "#2f8d5f", on: ["archer", "cornice"] },
    { name: "Conichalcite", colour: "#7fae45", on: ["cornice"] },
    { name: "Cinnabar", colour: "#c0362c", on: ["sphinx", "phrasikleia", "archer"] },
    { name: "Hematite", colour: "#96432c", on: ["sphinx", "archer"] },
  ],
  captions: ["Line the pigments up against the objects.", "The gaps measure our reading and the research, not the paint."] });

const artifactTitles = {
  peplos: ["A kore, and a famous argument", "What supports the Peplos Kore’s colours"],
  sphinx: ["The sphinx keeps her evidence", "The sphinx: finding by finding"],
  kore675: ["Kore 675: blue over white", "Kore 675: what the record supports"],
  kore674: ["Kore 674: a face, a garment, many gaps", "Kore 674: where the record stops"],
  rider: ["A rider in patterns", "The rider: patterns and limits"],
  phrasikleia: ["Phrasikleia’s red dress", "Phrasikleia: traces and completion"],
  archer: ["An archer in a patterned suit", "The archer: methods and limits"],
  pediment: ["Carved cloth, painted design", "Parthenon drapery: the evidence"],
  cornice: ["Painted architecture, close up", "Cornice colours: the evidence"],
};
const investigate = (id, group) => {
  const a = artifact(id);
  const sources = [...new Set([a.record, ...a.regions.flatMap(r => r.sources), ...a.academic.map(x => x.source)])];
  add(id, { view: "compare", group, artifact: id, title: artifactTitles[id][0], sub: `${a.name} · ${a.inventory} · ${a.period}`, sources,
    summary: `${a.name}: compare the bare form with an evidence-constrained colour hypothesis, region by region.`,
    keywords: `${short[id]}, before and after, reconstruction`,
    steps: a.regions.map(r => `${r.label}: ${catalog.classes[r.class].label}.`),
    captions: [`${a.name}. ${a.context}`, "Drag the slider, then step through each region to see what supports it."] });
  add(`${id}-evidence`, { view: "dossier", group, artifact: id, title: artifactTitles[id][1], sources,
    summary: `Context, findings, published reconstructions, alternatives and unknowns for ${a.name}.`,
    keywords: `${short[id]}, evidence brief, unknowns`,
    captions: [`Here is the evidence brief behind the image of ${a.name}.`, `Still unknown: ${a.unknowns.join(" ")}`] });
};

investigate("peplos", "sculpture");
add("peplos-alternatives", { view: "feature", group: "sculpture", image: "peplos-yellow", width: 480, height: 720,
  title: "Another reading: a yellow outer tunic", sources: ["cam-peplos", "acro-peplos"],
  caption: "AI visualisation of a debated hypothesis. It is not Brinkmann’s reconstruction.",
  summary: "Garment identification and palette of the Peplos Kore are disputed.",
  keywords: "Peplos Kore, alternative hypothesis, ependytes",
  points: [
    point("Brinkmann’s proposal", "The garment is an ependytes, a tight yellow tunic with animal friezes, and the figure may be a goddess.", ["cam-peplos"], "plausible"),
    point("The museum’s account", "It describes a peplos with painted squares of animals and riders on a white ground.", ["acro-peplos"], "supported"),
    point("What the two share", "Painted animal ornament. They differ on garment, ground colour and identity.", ["cam-peplos", "acro-peplos"]),
  ],
  captions: ["Scholars can read the same traces differently.", "Showing both is more honest than picking the prettier one."] });
for (const id of ["sphinx", "kore675", "kore674", "rider", "phrasikleia", "archer"]) investigate(id, "sculpture");
add("calfbearer", { view: "compare", group: "sculpture", artifact: "calfbearer", title: "When we refuse to colour",
  sub: "The Calf-bearer · Acr. 624 · c. 570 BC", sources: ["acro-calf"],
  summary: "Without object-specific colour evidence, no colour hypothesis is generated.",
  keywords: "Calf-bearer, Moschophoros, unknown, refusal",
  steps: artifact("calfbearer").regions.map(r => `${r.label}: ${catalog.classes[r.class].label}.`),
  captions: ["We retrieved no colour study for this statue.", "So there is no coloured version. A blank is better than an invention."] });

add("parthenon", { view: "scene", group: "parthenon", today: "acropolis-today", then: "acropolis-430", label: "About 430 BC",
  title: "The Parthenon, from ruin to colour", sources: ["verri-2023", "cornice-2022", "arch-2022"],
  summary: "A matched pair of AI views compares the Acropolis today with an impression of about 430 BC.",
  keywords: "Parthenon, Acropolis, before and after",
  regions: [
    { label: "Entablature bands", at: [0.6, 0.21], class: "supported", seen: "Blue and red remains on Parthenon and Acropolis architecture.", method: "Portable XRF, micro-Raman, FTIR", sources: ["arch-2022", "cornice-2022"], decision: "Blue and red bands; the sequence is simplified." },
    { label: "Pediment figures", at: [0.7, 0.17], class: "plausible", seen: "Colour is detected on surviving figures; their assembled appearance is not.", method: "Imaging of museum sculptures", sources: ["verri-2023"], decision: "Tiny painted figures: an impression only." },
    { label: "Roof and fittings", at: [0.52, 0.14], class: "unknown", seen: "Not assessed by our sources.", method: "None retrieved", sources: ["london-charter"], decision: "Tiles and gilded ornaments are speculative." },
    { label: "Propylaia", at: [0.23, 0.29], class: "unknown", seen: "Its painted and roofed form was not researched here.", method: "None retrieved", sources: ["london-charter"], decision: "Treat the whole building as speculative." },
  ],
  steps: ["Entablature bands: Strongly supported.", "Pediment figures: Plausible.", "Roof and fittings: Unknown.", "Propylaia: Unknown."],
  captions: ["Same hill, same viewpoint, two very different pictures.", "Only parts of the second rest on detected paint."] });

investigate("pediment", "parthenon");
investigate("cornice", "parthenon");

add("parthenon-sequence", { view: "sequence", group: "parthenon", title: "Reconstructing in stages",
  summary: "The reconstruction advances in stages and keeps marking the incomplete areas.",
  keywords: "Parthenon, sequence, incomplete evidence",
  sources: ["cornice-2022", "arch-2022", "verri-2023", "london-charter"],
  stages: [
    { head: "Today", text: "Ruins, losses and modern conservation. This view is an AI picture of the site, not a survey.", class: "unknown", wipe: 0, gaps: [], src: ["london-charter"] },
    { head: "Architecture returns", text: "Painted mouldings have material support. Walls, roof and Propylaia are completions.", class: "supported", wipe: 45, gaps: [[4, 25, 36, 19, "Not researched"]], src: ["cornice-2022", "arch-2022"] },
    { head: "Sculpture and ornament", text: "Paint is detected on surviving figures. Arranging it at this scale is inference.", class: "plausible", wipe: 100, gaps: [[4, 25, 36, 19, "Propylaia"], [63, 14, 14, 6, "Gable scheme"]], src: ["verri-2023"] },
    { head: "What we cannot claim", text: "No single finished appearance is established. Dashed areas are the loudest gaps, not the only ones.", class: "unknown", wipe: 100, gaps: [[4, 25, 36, 19, "Propylaia"], [63, 14, 14, 6, "Gable scheme"], [47, 19, 16, 7, "Roof"]], src: ["london-charter"] },
  ],
  captions: ["Watch colour return in stages, not all at once.", "The dashed boxes stay where evidence is missing."] });

const walk = (id, title, today, then, sources, regions, data) => add(id, { view: "scene", group: "athens", title, today, then, label: "Ancient", sources, regions,
  steps: regions.map(r => `${r.label}: ${catalog.classes[r.class].label}.`), ...data });
walk("approach", "Approach the Acropolis", "propylaia-today", "propylaia-430", ["arch-2022", "london-charter"], [
  { label: "Painted entablature", at: [0.5, 0.17], class: "plausible", seen: "Blue and red remains are reported on Acropolis architecture, not member by member for this view.", method: "In-situ analysis of architecture", sources: ["arch-2022"], decision: "Restrained blue and red accents." },
  { label: "Roof and ornaments", at: [0.5, 0.06], class: "unknown", seen: "Not researched here.", method: "None retrieved", sources: ["london-charter"], decision: "Speculative." },
  { label: "Paving and view", at: [0.5, 0.82], class: "unknown", seen: "Not researched here.", method: "None retrieved", sources: ["london-charter"], decision: "Scene dressing, not archaeology." },
], { summary: "Approach the gateway today and in an AI impression of antiquity.", keywords: "Propylaia, Acropolis, walk",
  captions: ["We start at the gateway.", "Compare the stone today with a mostly speculative past."] });

add("sanctuary", { view: "feature", group: "athens", image: "sanctuary", title: "Among the offerings",
  caption: "AI impression of a sanctuary. Layout, people, planting and light are invented.",
  summary: "Painted dedications stood in sanctuaries; the arrangement shown is imagined.",
  keywords: "sanctuary, votive statues, speculation",
  points: [
    point("Supported", "Korai were dedications on the Acropolis, and several keep traces of paint.", ["acro-peplos", "acro-674", "acro-exhibit"], "supported"),
    point("Plausible", "Visitors would have seen colour outdoors, on statues and architecture together.", ["arch-2022", "acro-exhibit"], "plausible"),
    point("Invented", "Who stood where, what they wore and how the day felt.", ["london-charter"], "unknown"),
  ],
  captions: ["Walk on among the offerings.", "The statues are attested. This particular crowd is not."] });

add("statues", { view: "gallery", group: "athens", title: "Meet the painted statues", ids: ["peplos", "kore675", "kore674", "phrasikleia"], sources: ["acro-peplos", "acro-675", "acro-674", "liebieghaus"],
  summary: "The colour hypotheses stand together as a gallery, not as a historical arrangement.",
  keywords: "korai, gallery, painted sculpture",
  captions: ["Four figures, four different depths of evidence.", "Phrasikleia was a grave statue outside Athens, so this is a gallery and not a street."] });

add("workshop-visit", { view: "feature", group: "athens", image: "workshop", title: "Visit a painter’s workshop",
  caption: "AI impression of a workshop. No excavated workshop is reconstructed.",
  summary: "Materials and techniques have evidence; the room and its people are imagined.",
  keywords: "workshop, encaustic, painter",
  points: [
    point("Materials", "Mineral pigments identified on Acropolis sculpture.", ["acro-research"], "supported"),
    point("Technique", "Hot wax on some surfaces; other binders remain open.", ["acro-research"], "plausible"),
    point("Room and routine", "Tools, furniture, clothing and daylight are illustration.", ["london-charter"], "unknown"),
  ],
  captions: ["Step into an imagined workshop.", "Trust the materials further than the furniture."] });

walk("daylight", "Ornament in Mediterranean light", "temple-today", "temple-painted", ["cornice-2022", "arch-2022", "london-charter"], [
  { label: "Triglyph blue", at: [0.45, 0.26], class: "supported", seen: "Blue on triglyphs, mutules and taenia is reported for Acropolis architecture.", method: "In-situ analysis", sources: ["arch-2022"], decision: "Saturated blue; shade is a choice." },
  { label: "Crowning ornament", at: [0.36, 0.2], class: "plausible", seen: "Painted leaf ornament is documented on cornice members.", method: "Analytical study of blocks", sources: ["cornice-2022"], decision: "Palmette drawing is generated." },
  { label: "Metope reliefs", at: [0.56, 0.38], class: "unknown", seen: "No metope colour scheme was researched.", method: "None retrieved", sources: ["london-charter"], decision: "Red grounds and white figures are speculative." },
  { label: "Capitals", at: [0.45, 0.62], class: "unknown", seen: "No capital decoration was researched.", method: "None retrieved", sources: ["london-charter"], decision: "Ornament is speculative." },
], { summary: "A generic Doric corner today and painted, with speculative areas identified.", keywords: "architectural polychromy, Doric, daylight",
  captions: ["Look up at a Doric corner in full sun.", "Some blues are attested. The reliefs and capitals are invention."] });

add("coverage", { view: "coverage", group: "finale", title: "How much do we actually know?", labels: short,
  summary: "Catalogued regions per object, stacked by evidence class.",
  keywords: "evidence coverage, statistics, uncertainty",
  sources: ["london-charter"],
  captions: ["Count the regions behind the pictures.", "The unknown ones belong in the chart too."] });

add("takeaway", { view: "hero", group: "finale", image: "title-art", eyebrow: "The takeaway",
  title: "Visualise knowledge. Never manufacture it.",
  sub: "Ask of every coloured statue: which spot, which method, which source, and what is still unknown?",
  src: ["london-charter", "acro-research"], sources: ["london-charter", "acro-research"],
  summary: "A reconstruction is an argument whose evidence should be inspectable.",
  keywords: "takeaway, critical viewing, London Charter",
  captions: ["Colour belongs back in the picture of ancient Greece.", "So do the question marks."] });

const sourcesOf = slide => [...new Set(slide.sources ?? [
  ...(slide.points ?? []).flatMap(p => p.src), ...(slide.events ?? []).flatMap(e => e.src),
])];
const dir = path => { const url = new URL(path, root); rmSync(url, { recursive: true, force: true }); mkdirSync(url); return url; };
const [decks, notes, refs] = ["public/deck/", "slides/", "references/"].map(dir);

for (const slide of slides) {
  const { id, summary, keywords, captions, steps, sources: _, ...data } = slide;
  data.eyebrow ??= chapters[data.group];
  data.notes = `${summary} ${captions.join(" ")}`;
  writeFileSync(new URL(`${id}.js`, decks),
    `// Generated by research/build.mjs.\nconst data = ${JSON.stringify(data, null, 2)};\n\n` +
    `window.CracktroDeck.slide({\n  id: ${JSON.stringify(id)},\n  scope: true,\n  build: services => services.render(services, data),\n});\n`);
  const bibliography = sourcesOf(slide).map(ref => {
    if (!catalog.sources[ref]) throw new Error(`${id}: unknown source ${ref}`);
    return `- ref: ${ref}\n  role: ${ref === "london-charter" ? "methodology" : "supporting"}\n  claim: ${JSON.stringify(summary)}`;
  });
  writeFileSync(new URL(`${id}.md`, notes), [
    `### ${data.title} {#${id}}`, "#### Summary", summary, "#### Keywords", keywords,
    "#### Captions", captions.map(c => `- ${c}`).join("\n"),
    ...(steps ? ["#### Steps", steps.map(s => `- ${s}`).join("\n")] : []),
    ...(bibliography.length ? ["#### Bibliography", bibliography.join("\n\n")] : []),
  ].join("\n\n") + "\n");
}

for (const [id, { label, url }] of Object.entries(catalog.sources)) {
  writeFileSync(new URL(`${id}.json`, refs), JSON.stringify({ id, type: "webpage", title: label, URL: url }, null, 2) + "\n");
}

writeFileSync(new URL("slides.md", root), [
  "# The Lost Colors of Ancient Greece",
  "Slide modules, notes and references are generated by `node demos/polychromy/research/build.mjs` from its spec and",
  "[the evidence catalog](public/evidence.json). Edit those, not the generated files.",
  "",
  "<!-- cracktro:slides -->",
  ...slides.map(s => `- [${s.id}](slides/${s.id}.md)`),
].join("\n") + "\n");

const index = new URL("public/index.html", root);
const tags = ["images.js", ...slides.map(s => `deck/${s.id}.js`)].map(src => `    <script type="module" src="./${src}"></script>`).join("\n");
writeFileSync(index, readFileSync(index, "utf8").replace(/(\s*<script type="module" src="\.\/(?:images|deck\/)[^\n]*)+/, `\n${tags}`));
console.log(`${slides.length} slides, ${Object.keys(catalog.sources).length} references`);
