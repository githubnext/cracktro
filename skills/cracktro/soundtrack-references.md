---
keywords: soundtrack research, film scoring, soundscape, perception, references
---

# Soundtrack references

Require silent parity. Last column: **Cracktro design decision**, not study
finding. No Cracktro trials or safe mix, tempo, event rate or fade duration
here. Compare actual talk against silence. Separate speech, reading and
task accuracy from preference.

Keys are stable. Lettered entries expand `S3`, `A5` and `C4`; cite the
individual key for a specific claim. Dates are publication years unless marked as updates or
access dates. Sources checked 22 December 2026. Where only an abstract,
catalogue record or indexed excerpt was available, the entry says so. Links
credit ideas, not bundled assets, dependencies or permission to reuse music.

## Game music and film scoring

The engine pattern is a **shared transport, synchronized parts and
independent one-shots**. The following API precedents complement the
composition references below; none is a runtime dependency.

- Wwise [playlists](https://www.audiokinetic.com/library/edge/?source=Help&id=music_playlist_editor)
  can loop indefinitely; [stingers](https://www.audiokinetic.com/library/edge/?source=Help&id=using_stingers)
  overlay a phrase at a musical boundary (indexed Help excerpts). Keep
  the shared music running across switches. Cracktro's action sounds
  respond immediately; graph beat cues are not Wwise-style quantization.
- Godot 4.5 separates [transition definitions](https://docs.godotengine.org/en/4.5/classes/class_audiostreaminteractive.html)
  from [playback commands](https://docs.godotengine.org/en/4.5/classes/class_audiostreamplaybackinteractive.html).
  [Synchronized streams](https://docs.godotengine.org/en/4.5/classes/class_audiostreamsynchronized.html)
  illustrate how parts can share time. Declare the score once; let a
  new repeating layer join the deck grid rather than starting a new song.
- Unity 6 separates [scheduled playback](https://docs.unity.com/en-us/engine/6000.0/ScriptReference/AudioSource.PlayScheduled.html)
  from [one-shots](https://docs.unity.com/en-us/engine/6000.0/ScriptReference/AudioSource.PlayOneShot.html).
  Cracktro uses [Web Audio time](https://www.w3.org/TR/webaudio-1.0/#dom-baseaudiocontext-currenttime)
  and [lookahead scheduling](https://web.dev/articles/audio-scheduling#obtaining_rock-solid_timing_by_looking_ahead)
  to repeat authored phrases, not a fixed-length recording. A stalled
  main thread can miss attacks; don't replay a backlog.

| Key | Source | Evidence or precedent | Cracktro decision and limit |
| --- | --- | --- | --- |
| `G1` | P. E. Hutchings & J. McCormack, [*Adaptive Music Composition for Games*](https://doi.org/10.1109/TG.2019.2921979), *IEEE Transactions on Games* 12(3), 270–280 (2020). [arXiv:1907.01154](https://arxiv.org/abs/1907.01154) and [IEEE 8735930](https://ieeexplore.ieee.org/document/8735930) (2019 online). | System evaluation. In two games, players reported greater immersion and correspondence to game concepts with context-sensitive composition. The preprint and IEEE record are the same study; IEEE full text not accessed. | Map authored story states to musical changes. Do not infer audience emotions or equate reported immersion with comprehension. |
| `G2` | KC Collins, [*Game Sound: An Introduction to the History, Theory, and Practice of Video Game Music and Sound Design*](https://doi.org/10.7551/mitpress/7909.001.0001), MIT Press (2008). | Historical synthesis, publisher summary. Player action can trigger effects, dialogue, ambience and music on a nonlinear path. | Separate feedback from the continuing score; a click need not restart a phrase. Not a listener study. |
| `G3` | Winifred Phillips, [*A Composer’s Guide to Game Music*](https://mitpress.mit.edu/9780262321341/a-composers-guide-to-game-music/), MIT Press (2014). | Composer practice, publisher description. Loops, resequenced chunks and generative fragments offer different kinds of continuity. | Write compatible phrase exits for unpredictable holds; change layers when the phrase should stay put. Not evidence that repetition goes unnoticed. |
| `G4` | Audiokinetic, [*Wwise Help: Working with transitions*](https://www.audiokinetic.com/en/public-library/2025.1.0_8897/?source=Help&id=working_with_transitions), Interactive Music, 2025.1.0 (accessed 2026). | Vendor manual, indexed text; direct access blocked. Source/destination rules specify timing, fades and optional transition segments. | Author how a cue leaves as well as how it enters. Borrow the rule, not Wwise or a requirement to wait for a musical exit. |
| `G4a` | Audiokinetic, Wwise Help, [*Music Playlist Editor*](https://www.audiokinetic.com/en/public-library/2026.1.4_9341/?source=Help&id=music_playlist_editor) (2026.1.4) and [*Defining the contents and behaviors of Music Switch Containers*](https://www.audiokinetic.com/library/2025.1.3_9037/?source=Help&id=defining_contents_and_behaviors_of_music_switch_containers) (2025.1.3), accessed 2026. | Vendor documentation, indexed excerpts. States select segments or playlists; groups can play sequentially or randomly and a shared playlist can continue across switches. | Keep a shared band bed running; choose the next phrase at a boundary. Cracktro does not implement a playlist tree. |
| `G4b` | Audiokinetic, [*Working with Blend Tracks*](https://www.audiokinetic.com/en/public-library/2026.1.4_9341/?source=Help&id=working_with_blend_tracks), Wwise Help 2026.1.4 (accessed 2026). | Vendor manual, indexed excerpt. Blend Containers group simultaneous objects; real-time parameter controls can target selected tracks. | Map one accepted aggregate to complementary layer gains. The reduced linear mapping is not Wwise curve automation. |
| `G5` | Firelight Technologies, [*FMOD Studio User Manual: Authoring Events*](https://www.fmod.com/docs/2.04/studio/authoring-events.html), 2.04 (accessed 2026). | Vendor manual, indexed text; direct page requires JavaScript. Tempo markers locate beats and bars; quantized transition regions restrict when a jump occurs. | A musical change can wait for a boundary; navigation and mute cannot. No FMOD runtime implied. |
| `G5a` | Firelight Technologies, [*Parameters*](https://www.fmod.com/docs/2.04/studio/parameters.html), FMOD Studio User Manual 2.04 (accessed 2026). | Vendor manual, indexed excerpt. Parameters control events, snapshots and mixer buses through automation and can gate instrument triggers. | Separate continuous modulation from discrete crossings. Not evidence that a particular gain curve protects speech. |
| `G6` | Michael Z. Land & Peter N. McConnell, LucasArts Entertainment, [*Method and apparatus for dynamically composing music and sound effects using a computer entertainment system*](https://patents.google.com/patent/US5315057A/en), US patent 5,315,057 (filed 1991, issued 1994). | Primary historical record for iMUSE. Conditional jumps at composed decision points can lead through transition phrases to a new sequence. | Give a held passage more than one way out. A patent describes a design, not every shipped implementation or a perceptual test. |
| `F1` | Kimberly Ashton, [*Emile Mosseri’s Oscar-Nominated Score for Minari Evokes Dreamlike Memory*](https://www.berklee.edu/news/emile-mosseris-oscar-nominated-score-minari-evokes-dreamlike-memory), Berklee (2021). | Film composer interview. Mosseri describes scoring the viewpoint of a childhood recollection rather than illustrating dialogue and each image. | Choose a musical idea for a whole passage, not an accent for every reveal. A film has a fixed edit; a presenter can pause or skip. |

## Retail and hospitality

| Key | Source | Evidence or precedent | Cracktro decision and limit |
| --- | --- | --- | --- |
| `R1` | Ronald E. Milliman, [*Using Background Music to Affect the Behavior of Supermarket Shoppers*](https://doi.org/10.1177/002224298204600313), *Journal of Marketing* 46(3), 86–91 (1982). | Field study, abstract. Tempo varied with in-store traffic pace and sales. | Listen for an unintended sense of hurry. Shopper pace is not reading speed or an optimal presentation BPM. |
| `R2` | Francine V. Garlin & Katherine Owen, [*Setting the tone with the tune: A meta-analytic review of the effects of background music in retail settings*](https://doi.org/10.1016/j.jbusres.2006.01.013), *Journal of Business Research* 59(6), 755–764 (2006). | Meta-analysis, indexed abstract. Small-to-moderate effects across monetary, duration and affective outcomes. | Ask about perceived waiting separately from actual time. Neither is evidence of learning. |
| `R3` | Ronald E. Milliman, [*The Influence of Background Music on the Behavior of Restaurant Patrons*](https://doi.org/10.1086/209068), *Journal of Consumer Research* 13(2), 286–289 (1986). | Hospitality field experiment, [indexed original](https://www.jstor.org/stable/2489234). Diners took longer after food arrived under slower music; service times did not differ significantly. | Rehearse long waiting passages, but never use tempo as a countdown or to push people through a task. One restaurant, not a talk. |

## Soundscape perception

| Key | Source | Evidence or precedent | Cracktro decision and limit |
| --- | --- | --- | --- |
| `S1` | Östen Axelsson, Mats E. Nilsson & Birgitta Berglund, [*A principal components model of soundscape perception*](https://doi.org/10.1121/1.3493436), *Journal of the Acoustical Society of America* 128, 2836–2846 (2010). | Listening experiment, abstract. Ratings of urban outdoor recordings separated pleasantness, eventfulness and familiarity. Sound category mattered beyond loudness. | Ask “pleasant?” and “busy?” separately. Turning down a busy texture may not suffice. These are not music-control axes validated for slides. |
| `S2` | S. Torresin, R. Albatici, F. Aletta, F. Babich, T. Oberman, S. Siboni & J. Kang, [*Indoor soundscape assessment: A principal components model of acoustic perception in residential buildings*](https://doi.org/10.1016/j.buildenv.2020.107152), *Building and Environment* 182, 107152 (2020). | Listening experiment, [author manuscript](https://discovery.ucl.ac.uk/10106628/1/1-s2.0-S0360132320305266-main.pdf). Residential scenarios yielded comfort, content and familiarity, not simply the outdoor labels. | Check the room, speakers and other sounds as well as headphones. A simulated home is not an auditorium. |

### S3 — ISO soundscape series

ISO/TC 43/SC 1, *Acoustics — Soundscape*, ISO. Public catalogue summaries
only; the full standards were not inspected. These distinguish a framework
from collection and analysis methods. The review prompts here are **not**
an ISO survey, calculated ISO scores or a claim of conformity.

| Key | Source | Evidence or precedent | Cracktro decision and limit |
| --- | --- | --- | --- |
| `S3a` | [ISO 12913-1:2014, *Part 1: Definition and conceptual framework*](https://www.iso.org/standard/52161.html), ed. 1. | International Standard. Perception depends on context. | Describe who is listening and doing what; do not infer comfort from the waveform. |
| `S3b` | [ISO/TS 12913-2:2018, *Part 2: Data collection and reporting requirements*](https://www.iso.org/standard/75267.html), ed. 1. | Technical Specification. Record people, acoustic environment and context. | Log the playback setting and task alongside feedback; a preference poll is not a soundwalk. |
| `S3c` | [ISO/TS 12913-3:2025, *Part 3: Data analysis*](https://www.iso.org/standard/86955.html), ed. 2; supersedes [withdrawn 2019 ed. 1](https://www.iso.org/standard/69864.html). | Technical Specification. Analysis concerns in-situ data collected by Part 2 methods. | Keep informal listening notes distinct from standardized analysis. Do not retroactively attribute the 2025 edition to earlier studies. |

## Ambient art, rhythm and synthesis

| Key | Source | Evidence or precedent | Cracktro decision and limit |
| --- | --- | --- | --- |
| `A1` | Brian Eno, [*Ambient Music*](http://music.hyperreal.org/artists/brian_eno/MFA-txt.html), *Ambient 1: Music for Airports* liner notes (September 1978), AMB 001; EnoWeb transcription of US sleeve, PVC 7908 (HTTP only when checked). | Artist statement, not a listening experiment. Invite several levels of attention without demanding one. | Let a listener tune out for an entire slide. This intention cannot guarantee calm or concentration. |
| `A2` | R. Murray Schafer, [*The Soundscape: Our Sonic Environment and the Tuning of the World*](https://www.simonandschuster.com/books/The-Soundscape/R-Murray-Schafer/9780892814558), Destiny Books (1993 edition). | Acoustic ecology and criticism, publisher description. Everyday sound and acoustic crowding shape what we notice. | Leave space around speech and deliberate signals instead of filling every gap. Not a measured distraction threshold. |
| `A3` | Andy Farnell, [*Designing Sound*](https://mitpress.mit.edu/9780262288835/designing-sound/), MIT Press (2010). | Practitioner text, publisher description. Analyze a physical source and synthesize controllable sound objects in Pure Data. | Design a source, excitation and decay rather than replaying a recording. No Pd patches or acoustic fidelity claim. |
| `A4` | Godfried Toussaint, [*The Euclidean Algorithm Generates Traditional Musical Rhythms*](https://archive.bridgesmathart.org/2005/bridges2005-47.html), Bridges, *Renaissance Banff: Mathematics, Music, Art, Culture*, 47–56 (2005). | Algorithmic analysis. Spread a chosen number of onsets as evenly as possible over a cycle. | Try a sparse pulse with explicit rests. Even spacing proves neither unobtrusiveness nor cultural authenticity. |

### A5 — Generative techniques

| Key | Source | Evidence or precedent | Cracktro decision and limit |
| --- | --- | --- | --- |
| `A5a` | Brian Eno, [*Generative Music*](https://www.inmotionmagazine.com/eno1.html), Imagination Conference, San Francisco (1996), *In Motion Magazine* transcript. | Artist’s account. Unequal note-loop lengths continually regroup a small set of sounds. | Vary combinations during a hold without adding new voices. Audition coincidences; independence does not cap peaks. |
| `A5b` | Iannis Xenakis, [*The Origins of Stochastic Music*](https://doi.org/10.1017/S004029820003429X), *Tempo* 78, 9–12 (1966), translated and abridged by G. W. Hopkins. | Composer’s method, extract and notes. Probability governs frequencies of event types, not just individual pitches. | Bound density and possible attacks before a seeded choice. Seeding is a local replay decision; probability alone permits clusters. |
| `A5c` | T. Anders, C. Anagnostopoulou & M. Alcorn, [*Strasheela: Design and Usage of a Music Composition Environment Based on the Oz Programming Model*](https://doi.org/10.1007/978-3-540-31845-3_23), *Multiparadigm Programming in Mozart/Oz*, Springer, 277–291 (2005). | Composition system, [author documentation](https://strasheela.sourceforge.net/strasheela/doc/index.html). Rules restrict the possible assignments to musical variables. | Restrict pitches, intervals and simultaneous voices before choosing; rest if nothing fits. No general constraint solver required. |
| `A5d` | Kees van den Doel, [*Physically based models for liquid sounds*](https://doi.org/10.1145/1101530.1101554), *ACM Transactions on Applied Perception* 2(4), 534–546 (2005). | Procedural synthesis, abstract. Stochastic populations of modeled bubbles produce water textures; a small study concerned individual bubbles. | Build environmental texture from sparse, bounded events. Realism does not establish suitability under narration. |

## Cognition and speech

| Key | Source | Evidence or precedent | Cracktro decision and limit |
| --- | --- | --- | --- |
| `C1` | Y. Cheah, H. K. Wong, M. Spitzer & E. Coutinho, [*Background Music and Cognitive Task Performance: A Systematic Review of Task, Music, and Population Impact*](https://doi.org/10.1177/20592043221134392), *Music & Science* 5 (2022). | Systematic review, abstract. Across 154 experiments, many null results; adverse patterns for memory, language and difficult tasks, especially concern about lyrics. Direction-based vote counting, not a pooled effect size. | Prefer silence for demanding passages. Neither universal harm nor a general background-music benefit follows. |
| `C2` | Richard E. Mayer, [*Multimedia Learning*](https://doi.org/10.1017/9781316941355), 3rd ed., Cambridge University Press (2020), ch. 6, “Coherence Principle,” 143–165. | Instructional research synthesis, publisher overview and chapter listing; chapter text restricted. Coherence favors removing extraneous material. | Cut ornament under explanations; retain meaningful audio with an accessible equivalent. Not a ban on music in every setting. |
| `C2a` | Richard E. Mayer & Logan Fiorella (eds.), [*The Cambridge Handbook of Multimedia Learning*](https://doi.org/10.1017/9781108894333), 3rd ed., Cambridge University Press (2021). | Edited research synthesis, publisher overview. Examines when instructional principles for words and pictures transfer to different tasks. This DOI identifies the handbook, not Mayer’s 2020 textbook. | Test the same music against silence separately for reading and visual exploration. The overview does not establish a benefit for music in either task. |
| `C3` | D. Jones, C. Madden & C. Miles, [*Privileged Access by Irrelevant Speech to Short-term Memory: The Role of Changing State*](https://doi.org/10.1080/14640749208401304), *Quarterly Journal of Experimental Psychology A* 44(4), 645–669 (1992). | Four experiments, abstract. Changing speech sounds impaired serial recall of visual items; predictable order did not remove disruption. | Avoid competing sequences while people retain steps or numbers. Speech findings do not establish a safe instrumental repetition rate. |

### C4 — Different tasks, different risks

| Key | Source | Evidence or precedent | Cracktro decision and limit |
| --- | --- | --- | --- |
| `C4a` | J. A. Brown & G. M. Bidelman, [*Song Properties and Familiarity Affect Speech Recognition in Musical Noise*](https://doi.org/10.1037/pmu0000284), *Psychomusicology: Music, Mind, and Brain* 32, 1–6 (2022). | [Sentence recognition experiment](https://pmc.ncbi.nlm.nih.gov/articles/PMC9562996/). Full songs masked more than isolated components; familiarity also mattered with instruments alone. | Duck or remove music under voice. The adverse test signal-to-noise ratio is not a presentation mix target. |
| `C4b` | N. Perham & H. Currie, [*Does listening to preferred music improve reading comprehension performance?*](https://doi.org/10.1002/acp.2994), *Applied Cognitive Psychology* 28, 279–284 (2014). | Reading experiment, indexed author manuscript. Quiet outperformed both liked and disliked lyrical music; the nonlyrical contrast with quiet was not significant. | Keep lyrics out of reading passages. A null contrast does not prove instrumental music harmless. |
| `C4c` | E. Threadgold, J. E. Marsh, N. McLatchie & L. J. Ball, [*Background music stints creativity: Evidence from compound remote associate tasks*](https://doi.org/10.1002/acp.3532), *Applied Cognitive Psychology* 33, 873–888 (2019). | Three experiments, abstract. Familiar lyrics, unfamiliar lyrics and instrumental music each impaired verbal puzzle solving relative to quiet. | Allow silence for inference and problem solving. These puzzles do not represent all creative work. |
| `C4d` | J. A. M. Lehmann & T. Seufert, [*The Influence of Background Music on Learning in the Light of Different Theoretical Perspectives and the Role of Working Memory Capacity*](https://doi.org/10.3389/fpsyg.2017.01902), *Frontiers in Psychology* 8, 1902 (2017). | Text-learning experiment. Working-memory capacity interacted with music for comprehension, not recall. | Offer a listener-controlled off switch. Two pop songs and 81 students do not justify profiling an audience. |
| `C4e` | E. N. Eskridge, J. J. Galvin III, J. M. Aronoff, T. Li & Q.-J. Fu, [*Speech Perception With Music Maskers by Cochlear Implant Users and Normal-Hearing Listeners*](https://pmc.ncbi.nlm.nih.gov/articles/PMC5847337/), *Journal of Speech, Language, and Hearing Research* 55, 800–810 (2012). | Sentence-threshold experiment. The two groups differed in their ability to use temporal and spectral cues to hear through music. | Preserve a music-free voice path and captions. A small laboratory sample cannot certify intelligibility for any listener. |

## Browser audio and accessibility

| Key | Source | Evidence or precedent | Cracktro decision and limit |
| --- | --- | --- | --- |
| `T1` | W3C Web Audio Working Group, [*Web Audio API*](https://www.w3.org/TR/2021/REC-webaudio-20210617/), W3C Recommendation (2021). | Normative API. Scheduled sources and `AudioParam` automation use audio-context time in seconds. | Schedule starts, stops and gain ramps against `currentTime`. This is not the slide clock or a guarantee of zero output latency. |
| `T2` | Chris Wilson, [*A tale of two clocks*](https://web.dev/articles/audio-scheduling), web.dev (2013). | Engineering tutorial. JavaScript wakes periodically to queue near-future events on the audio clock. | Keep the horizon short enough to revise queued work; handle cancellation explicitly. Example timer intervals are not guarantees. |
| `T3` | MDN contributors, [*Web Audio API*](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API), MDN Web Docs (updated 2026). | API guide. Audio nodes route sources through processing to a destination. | Put a separate gain stage on the score so it can yield to speech. Check actual devices; MDN is not normative. |
| `T4` | MDN contributors, [*Autoplay guide for media and Web Audio APIs*](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay), MDN Web Docs (updated 2026). | Browser guidance. Audible starts outside user activation may be blocked; policies vary. | Start or resume from a user action and continue silently on denial. Remembered preference is not browser permission. |
| `T5` | W3C WAI, [*Understanding SC 1.4.2: Audio Control*](https://www.w3.org/WAI/WCAG22/Understanding/audio-control.html) (updated 2026), explaining [WCAG 2.2 §1.4.2](https://www.w3.org/TR/WCAG22/#audio-control), W3C Recommendation (2024 edition). | Informative guide to a Level A requirement. Automatically playing audio lasting more than three seconds needs pause/stop or volume control independent of system volume. | Prefer opt-in and keep a readily available stop or mute control. Opt-in is a design choice; this check alone does not establish WCAG conformance. |

## Cracktro baseline and case study

`K1`–`K4` describe the [Ambient merge snapshot](https://github.com/githubnext/cracktro/tree/adaa674a42f859b67b49364ad6ad79bfa3d07218)
of `githubnext/cracktro` (2026), before soundtrack changes. For the motion
research and its limits see [Ambient motion](../../docs/references.md#ambient-motion);
the analogy is optional decoration, not a shared audio scheduler.

| Key | Source | Evidence or precedent | Cracktro decision and limit |
| --- | --- | --- | --- |
| `K1` | Peli de Halleux, [*Add declarative ambient motion to Cracktro’s animation graph*, #582](https://github.com/githubnext/cracktro/pull/582), GitHub (merged 2026). | Repository history. Decorative motion can continue through holds without extending finite cues or settlement. | A score must not hold navigation or settlement open. The PR implemented motion, not music. |
| `K2` | Cracktro contributors, [*Build a slide animation graph*](animation-graph.md#choose-the-smallest-clock), skill guide (2026). | Authoring contract. Visits, finite cues, loops and decorative time have distinct lifetimes. | Use the story to choose *what* changes. Do not schedule audio samples from animation frames. |
| `K3` | Cracktro contributors, [*runtime.d.ts*](engine/runtime.d.ts), engine declarations (2026). | API contract. `Sound`, `SynthDef`, `SynthKit` and `sound(on?)` describe existing sound controls, voices and hooks. | Respect the deck’s mute choice and optional audio support. Types alone do not prove playback or cleanup. |
| `K4` | Cracktro contributors, [*runtime.js*](engine/runtime.js), engine source (2026). | Implementation. `synth` creates audio lazily, `cut()` replaces the slide bus and `setSound` announces `cracktro:sound`. | Distinguish a continuing score from slide-local cues; test mute and navigation with queued notes. Source inspection is not a browser test. |
| `K5` | Peli de Halleux and Cracktro contributors, [*PharmVar GeneFocus: CYP2D6*](https://githubnext.github.io/cracktro/demos/cyp2d6/#title), GitHub Pages demo (2026), [slide index](../../demos/cyp2d6/slides.md). | Worked example. The activity-score calculation and phasing comparison require close reading. Live entry and repository sources checked, not an audio evaluation. | Rehearse the transition into silence before those tasks. Keep phenotype and uncertainty explicit without sound. |
| `K6` | C. Nofziger, A. J. Turner, K. Sangkuhl, M. Whirl-Carrillo, J. A. G. Agúndez, J. L. Black, H. M. Dunnenberger, G. Ruano, M. A. Kennedy, M. S. Phillips, H. Hachad, T. E. Klein & A. Gaedigk, [*PharmVar GeneFocus: CYP2D6*](https://doi.org/10.1002/cpt.1643), *Clinical Pharmacology & Therapeutics* 107, 154–170 (2020; online 2019). | Domain review, abstract. Describes variation, nomenclature and interpretation of CYP2D6 alleles. | Ground the example in the paper, not in a musical metaphor. No evidence for scoring, patient advice or a sound-to-risk mapping. |
