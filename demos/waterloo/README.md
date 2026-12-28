# Waterloo

An interactive Cracktro story about 18 June 1815, told to "you": Napoleon.
You lose to three things you cannot see: the ground, the hill and the clock.
No military or history background is needed.

From the repository root, run:

```sh
node skills/cracktro/workspace.mjs preview demos/waterloo --port 0
```

To check the slide sources against the runtime and the deck's local declarations:

```sh
npx --yes --package=typescript@7.1.2 node skills/cracktro/scaffold.mjs --root demos/waterloo --validate-sources --typecheck
```

Open the printed URL. **Right** or **Space** plays the next beat, **G** opens
the slide map, **M** mutes the soundtrack and sound effects, and **Q** stops
the motion. At 11:30 in `night-of-rain`, each gun gives a soft boom as it recoils.

Waterloo opens in grid for new viewers. Press **I** or add `?layout=spatial`
for two-page spreads. **Left/Right** zoom out and select slides without advancing
the story, **Enter** opens the highlighted panel, and **Esc** returns to the
spread. The spreads reframe the same voxel scenery; cold panels show the opening
shot, while the current slide keeps its build and controls when you reopen it.
The longer chapters break at the overnight rain, the battlefield signals, and
the cavalry charge.

## Historical images

Every story slide, including the four chapter headings, has a framed thumbnail.
Click it or press **Enter** or **Space** when focused to enlarge the plate.
Where a thumbnail shows a count, use **Previous image** and **Next image** in
the dialog to explore the other credited plates.
The two busts, both drummers and the seated Napoleon on St Helena also glow
on hover or keyboard focus and open the same image. **Escape** returns you to
the slide. **Source** goes straight to the work in the bibliography.

The 35 [plate records](references/plates.json) identify the artist or credit
line, print edition and specific scan. Dates refer to the cited editions, not
necessarily the events or original artwork. The [manifest](images.json) records
file hashes, transformations, source links and the **US** public-domain basis
for each reproduction. Check local rights before republication elsewhere.
Later views and comparative objects are identified in the slide attributions;
the flintlock photograph, for example, shows a pistol, not a Waterloo musket.

## Battlefield light

Set a diorama beat's `time` to the local `HH:MM` shown on its march clock.
`battleLight` in `field.js` supplies the same sky, sun and fog to those beats
and the hour-by-hour timeline. Relative labels such as `Later` keep the last
light. For a matching shot without a clock, use `light: battleLight(16)` for
the cavalry charge, for example.

The overnight storm clears into morning light. After the first guns, powder
smoke builds to a red afternoon sky before dusk and night. The colours and
smoke density are illustrative, not weather measurements. Only the smoke
drift uses ambient time: holding a beat never moves the sun, and **Q** or
reduced motion keeps the haze still.

`before-elba` and `grognards` show high-resolution 3D busts of Napoleon and
an Old Guard grenadier that gently breathe and turn in place. The latter distinguishes volunteers, conscription and
the national recall of 1815. See [the source notes](refresh/claims.md#who-wears-your-blue-coat-grognards)
for the scope of the count.

## Languages

Choose **Français (1815)** or **English** directly on the opening slide.
Choosing either language starts the next slide. The highlighted button shows
the current language. You can also switch at any time with the language picker
or the toolbar's globe button, or append
`?lang=fr` before the slide fragment (for example `?lang=fr#title`).
New viewers start in French regardless of browser language; `?lang=en` selects
English, and a saved explicit choice takes precedence on later visits.
The French edition uses the register of 1815: formal address, military terms
such as *solder les troupes*, and pre-1835 spellings such as *étoit*, *François*,
*disparoître*, *établissemens* and *événemens*. Maintain that wording in prose,
captions, controls and scene descriptions rather than modernizing it. Modern
institutions keep their proper names; later research and monuments keep their
actual dates and uncertainty. This is a newly written period-style translation,
not an authentic quotation or medieval Old French.

`localization.json` declares the languages and precomputed title-text layout.
The workspace publishes that manifest and the `locales/` catalogs as public
assets so the language picker can load them.
The flat resources in `locales/` cover slide prose, captions, controls and scene
descriptions. Source matching preserves the shared English slide code, including
dynamic text; keep the resource keys and named placeholders aligned when editing.
Scaffold warns about missing translations and uses English for those messages.
Once coverage is complete, it requires a current `localization.lock.json`. Follow the
[two-session quality process](../../skills/cracktro/localization.md#required-two-session-quality-process):
have a separate session assess and improve the French against the English,
including changed slide prose, captions and the register of 1815. Integrate its
corrections and record the review outcome before running
`node skills/cracktro/scaffold.mjs --root demos/waterloo --accept-localization en --accept-localization fr`
from the repository root, then `--validate-sources`. The review includes
`deck.js`, `deck/`, `stage.js` and the canonical `slides.md`.
The browser refines title geometry with actual fonts and corrects projected
label positions to reduce collisions as text lengths change. Engine menus and
the source notes in `slides.md` remain English.
Projected labels reserve space for the heading, captions and visible side
panels; an empty notes container does not displace them.

## What is in it

- The battlefield uses [CracktroVoxels](../../skills/cracktro/voxels.md).
  `field.js` packs the terrain into quarter-unit cells, merging nearby shades
  only when a volume would exceed 255 materials. The worker prepares
  each volume for WebGL2. The sky, fog and figures use full RGB color
  without a dither pattern. Troops, weather and terrain share a depth
  buffer, so cutting the ridge away reveals the hidden infantry.
  Powder smoke uses camera-facing planes drawn after the figures. A shader
  softens their edges, and overlapping plumes build opacity without writing
  depth. The gold-edged French standard marks your position.
- The chrome title and range demonstration use cell models. The memorial
  projects blocks onto a full-resolution canvas so the lights stay visible
  as the camera moves. The same `StepRise` animation graph drives the camera,
  tally and blocks of 100 lights, one light per ten
  people. Going back restores the previous count.
- `armies.js` adds soldiers, horses and guns. Living figures shift or breathe
  between beats; horses nod without moving their hooves. Marching, trotting
  and drum strokes still follow their original cues. Reduced motion and **Q**
  remove the idle gestures. Use `figureAt` for the moving parts of hand-built
  figures, keeping terrain, props and measured marks out of the idle pose.
  `scenes.js` sets up shared formations, and `stage.js`
  handles the march clock, field notes and stepped camera.
- Chapter screens show numbered stops. Hover over a stop to preview its heading,
  or select it to jump there. The biography and drum scenes have expandable
  background notes.
- [`whats-in-the-cask`](deck/whats-in-the-cask.js) compares campaign rations
  before a cannonball pierces the British cask.
- [`one-french-gun`](deck/one-french-gun.js) shows a French crew between
  shots at full slide resolution so the wheels and recoil tracks stay sharp.
- The battlefield signals sequence starts at [`rally-to-the-flag`](deck/rally-to-the-flag.js).
  Cannon smoke hides a flag, drums signal an attack and a courier carries a written order.
- [`two-battles-at-once`](deck/two-battles-at-once.js) leaves the depleted
  reserve in view while you compare two possible starting times.
- [`can-he-see-the-prussians`](deck/can-he-see-the-prussians.js) links to
  Waterloo Sightlines. Select **Telescope**, then switch between **Village**
  and **High road** to compare the reconstructed views from near Rossomme.
  **Map** shows both locations. This is a terrain model, not a confirmed
  account of where Napoleon stood or what he saw.
- [`hour-by-hour`](deck/hour-by-hour.js) pairs the timeline with a voxel minimap.
  Colour identifies the army. Three bars mark infantry and a chevron marks
  Ney's cavalry.
  The cards, formations and staggered volleys share one clock. Powder smoke,
  cannonballs and brief blood spills follow the same timeline on rewind and
  autoplay. The final overview spaces all ten
  events evenly, not by duration.
- [`La Butte du Lion`](deck/la-butte-du-lion.js) shows the low ridge of 1815
  before workers carry baskets of soil uphill and shovel it into place.
  A steady drum gives way to a slow tribute
  when the iron lion appears in 1826. The view then pulls back to show
  visitors climbing the 41-metre grassy mound today as hot-air balloons
  rise and planes cross overhead. The sky keeps moving on the final view
  unless motion is reduced.
- [`theories`](deck/theories.js) asks the audience to judge four claims before
  revealing the evidence, one at a time. Use Left to hide the last verdict.
- Troop blocks are illustrations. A block stands for a unit, not a head count,
  unless the slide says otherwise.
- Fallen soldiers leave a brief spray of red cubes that flatten and disappear.
  Call `army.death(x, ground(x, z), z, k(beat, impact, end), scale)` at the
  impact position instead of drawing the soldier. The `StepRise` graph drives
  the spill; reduced motion skips it. Keep `army.puff` for powder and dirt.

## Sound

The recurring theme is the French drum march at 100 bpm. Hear it on its own
on [`read-the-drums`](deck/read-the-drums.js). With audio running, the march
loops on entry. Play any call to loop its two bars until you switch, stop,
mute, hide the tab or leave. On a direct link, press Play to start.
The animation graph drives the voxel drummer and highlighted squares at two
slots per beat, synchronised to the selected call’s audio clock.
With reduced motion the sticks stay still and the grid still marks each stroke.
The deck loads the soundtrack module before showing the controls so the
first click can play a tambour call even on a direct link.
On `first-assaults`, listen for assembly on the ridge, march as troops
move to Hougoumont, alarm when the
Prussians appear, charge on the advance and recall when the Guard retreats.
The gallop suggests hoofbeats, not an infantry order to cavalry. The solo
buttons have no backing track, and the casualty lights stay silent.
French drums sit in the centre, the Allied fife on the left and the Prussian
drums on the right. `score.js` holds the music. The drum patterns are original,
written in the style of the time; **they are not transcriptions of period
calls**. Two tunes are written from memory: the opening of *La Marseillaise*
and a fife line after *The British Grenadiers*.

Where a drum pattern gives an order, the slide names it in words, such as
"Drums: attack", so the deck also reads on mute.

## Sources

[Slide notes and captions](slides.md) give the source for each claim. Where
historians disagree, the slide says so or leaves the claim out.
[The climate refresh plan](refresh/hadcet-summer.md) documents how to check the
summer temperatures.

## Fonts

Mona Sans and Monaspace Neon ship with their licences in [`fonts/`](fonts/).
