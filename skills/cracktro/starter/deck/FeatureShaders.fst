(* Formal model of the factory burst slide (#feature-shaders) and its fragment shader.
   code: skills/cracktro/starter/deck/feature-shaders.js (queue model, uniform packing)
   code: skills/cracktro/engine/assets/shaders/factory-burst.frag (board geometry, state decoding)
   Check: fstar.exe FeatureShaders.fst (see feature-shaders.fstar.test.mjs).
   Assumptions: board coordinates are real numbers in the 900 x 112 board space the shader maps
   gl_FragCoord into; the state codes 0..4 are exact in GLSL mediump floats; hours are slide-clock
   milliseconds divided by MS_PER_HOUR. The proofs cover these definitions, not the GPU. *)
module FeatureShaders

open FStar.Real

let queue : nat = 3
let run : nat = 4
let burst : nat = 9
let drain : nat = queue * run

type col = c:nat{c < 9}
type row = r:nat{r < 2}
(* 0 ready, 1 queued, 2 running, 3 finished, 4 refused (STATES in feature-shaders.js) *)
type code = s:nat{s <= 4}

(* ---------- Board geometry ---------- *)

(* code: factory-burst.frag main(): local = p - vec2(50.0 + col * 100.0, 28.0 + row * 56.0) *)
let cx (c:col) : real = 50.0R +. 100.0R *. of_int c
let cy (r:row) : real = 28.0R +. 56.0R *. of_int r

(* code: factory-burst.frag main(): col = clamp(floor(p.x / 100.0), 0.0, 8.0); row = p.y < 56.0 ? 0.0 : 1.0
   floor(x / 100) = c exactly when 100c <= x < 100c + 100. *)
let in_col (x:real) (c:col) : prop = 100.0R *. of_int c <=. x /\ x <. 100.0R *. of_int c +. 100.0R
let in_row (y:real) (r:row) : prop = if r = 0 then 0.0R <=. y /\ y <. 56.0R else 56.0R <=. y /\ y <. 112.0R

(* intent: each tile is drawn from its own state; a tile (half size 40 x 19, box() in the shader)
   never reaches a neighbour's cell, so no tile is painted with another tile's state. *)
let tile_stays_in_its_cell (c:col) (r:row) (x y:real)
  : Lemma (requires cx c -. 40.0R <=. x && x <=. cx c +. 40.0R && cy r -. 19.0R <=. y && y <=. cy r +. 19.0R)
          (ensures in_col x c /\ in_row y r)
  = ()

(* ---------- Uniform packing (JS) and decoding (GLSL) ---------- *)

type lanes = row -> col -> code
type uniforms = row -> g:nat{g < 3} -> k:nat{k < 3} -> code

(* code: feature-shaders.js paint(): uniforms[`u_lane${lane}${g / QUEUE}`] = states.slice(g, g + QUEUE) *)
let pack (s:lanes) : uniforms = fun r g k -> s r (3 * g + k)

(* code: factory-burst.frag stateAt(): group = floor(col / 3.0), k = col - group * 3.0, pick(u_lane{row}{group}, k) *)
let decode (u:uniforms) (r:row) (c:col) : code = u r (c / 3) (c - (c / 3) * 3)

(* intent: the shader reads exactly the state the slide computed for every tile. *)
let decode_pack (s:lanes) (r:row) (c:col) : Lemma (decode (pack s) r c == s r c) = ()

(* ---------- Branch thresholds ---------- *)

(* code: factory-burst.frag main(): state > 0.5 && state < 1.5 queued, ... , state > 3.5 refused *)
let classify (v:real) : GTot code =
  if 0.5R <. v && v <. 1.5R then 1
  else if 1.5R <. v && v <. 2.5R then 2
  else if 2.5R <. v && v <. 3.5R then 3
  else if 3.5R <. v then 4
  else 0

(* intent: each state code selects its own branch, so ready tiles stay unpainted. *)
let classify_exact (s:code) : Lemma (classify (of_int s) == s) = ()

(* GLSL step(edge, x) is 0.0 when x < edge, else 1.0. *)
let step (edge x:real) : GTot real = if x <. edge then 0.0R else 1.0R

(* code: factory-burst.frag main(): active = max(active, step(1.5, s) * step(s, 2.5)) *)
let active (v:real) : GTot real = step 1.5R v *. step v 2.5R

(* intent: the rail flows only while a run is executing. *)
let active_iff_running (s:code) : Lemma (active (of_int s) == (if s = 2 then 1.0R else 0.0R)) = ()

(* ---------- Queue model ---------- *)

(* code: feature-shaders.js LANES and accepted(): row 0 sends all to A, row 1 round-robins over A, B, C *)
let factories (lane:row) : nat = if lane = 0 then 1 else 3
let accepted (lane:row) (g:nat) : nat = if g < factories lane then queue else 0

(* code: feature-shaders.js stateAt(lane, col, hours) *)
let state_at (lane:row) (c:col) (hours:real) : GTot code =
  if hours <. 0.0R then 0
  else
    let g = c / 3 in
    let k = c % 3 in
    if k >= accepted lane g then 4
    else if hours >=. of_int ((k + 1) * run) then 3
    else if hours >=. of_int (k * run) then 2
    else 1

let rec count (lane:row) (h:real) (s:code) (c:nat{c <= 9}) : GTot nat (decreases (9 - c)) =
  if c = 9 then 0 else (if state_at lane c h = s then 1 else 0) + count lane h s (c + 1)

#push-options "--fuel 10 --ifuel 1 --z3rlimit 40"

(* intent: "9 ready to send" before the burst. *)
let all_ready_before_burst (lane:row) (h:real)
  : Lemma (requires h <. 0.0R) (ensures count lane h 0 0 == burst) = ()

(* intent: "3 are accepted ... the other 6 are refused"; split across A-C, "all 9 accepted".
   Refusal is decided at dispatch: it holds at every time after the burst. *)
let refused_counts (h:real)
  : Lemma (requires h >=. 0.0R) (ensures count 0 h 4 0 == 6 && count 1 h 4 0 == 0) = ()

(* intent: lane labels "3 finished in 12 h · 6 refused" and "9 finished in 12 h · 0 refused". *)
let drained (h:real)
  : Lemma (requires h >=. of_int drain) (ensures count 0 h 3 0 == 3 && count 1 h 3 0 == 9) = ()

(* intent: "Both drain in 12 h", and not earlier: before 12 h some accepted run is unfinished. *)
let not_drained_early (lane:row) (h:real)
  : Lemma (requires 0.0R <=. h && h <. of_int drain) (ensures count lane h 3 0 < queue * factories lane) = ()

#pop-options

let rec partition_from (lane:row) (h:real) (c:nat{c <= 9})
  : Lemma (requires h >=. 0.0R)
          (ensures count lane h 1 c + count lane h 2 c + count lane h 3 c + count lane h 4 c == 9 - c)
          (decreases (9 - c))
  = if c < 9 then partition_from lane h (c + 1)

(* intent: after the burst every tile has exactly one state, so the label counts always add up to 9. *)
let states_partition (lane:row) (h:real)
  : Lemma (requires h >=. 0.0R)
          (ensures count lane h 1 0 + count lane h 2 0 + count lane h 3 0 + count lane h 4 0 == burst)
  = partition_from lane h 0

(* intent: "each factory runs 1 job": two tiles of one factory are never running at once. *)
let one_running_per_factory (lane:row) (c1 c2:col) (h:real)
  : Lemma (requires c1 / 3 = c2 / 3 && state_at lane c1 h = 2 && state_at lane c2 h = 2)
          (ensures c1 = c2) = ()

(* intent: runs only move forward: queued, then running, then finished; refusal is final. *)
let monotone (lane:row) (c:col) (h1 h2:real)
  : Lemma (requires 0.0R <=. h1 && h1 <=. h2) (ensures state_at lane c h1 <= state_at lane c h2) = ()

(* intent: "Spreading triples throughput, 6 → 18 runs/day" (QUEUE * 24 / DRAIN, BURST * 24 / DRAIN). *)
let throughput () : Lemma (queue * 24 / drain == 6 && burst * 24 / drain == 18 && 3 * 6 == 18) =
  assert_norm (queue * 24 / drain == 6 && burst * 24 / drain == 18)
