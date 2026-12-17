import Std

/- The same scalar laws run on exact rationals in proofs and on symbolic
   operands in the source generator. Units are distance and seconds. -/
namespace Physics2D
variable {α : Type}

def dt [OfNat α 1] [OfNat α 60] [Div α] : α := 1 / 60
def position [Add α] [Mul α] [Div α] [OfNat α 2] (p v a t : α) := p + (v + a * t / 2) * t
def velocity [Add α] [Mul α] (v a t : α) := v + a * t
def clearance [Sub α] (height y radius : α) := height - y - radius
def rebound [Neg α] [Mul α] (v e : α) := -v * e
def closing [Add α] [Mul α] (vx vy nx ny : α) := vx * nx + vy * ny
def impulse [Max α] [OfNat α 0] [OfNat α 1] [Add α] [Mul α] (speed e share : α) :=
  max 0 speed * (1 + e) * share
def correction [Sub α] [Mul α] (reach distance share : α) := (reach - distance) * share
def shift [Sub α] [Mul α] (value normal change : α) := value - normal * change
def rope [Add α] [Mul α] (a b ratio : α) := a + ratio * b
def project [Sub α] [Div α] [Add α] [Mul α] (value target freeA freeB ratio : α) :=
  (value - target) / (freeA + ratio * ratio * freeB)

-- intent: "An isolated link restores its length and cancels its length rate."
-- code: engine/physics2d.js:125-151 (constrain). Unit directions come from the geometry.
-- a, b are signed radial components; target is the desired length or zero for rates.
theorem constrained (a b target freeA freeB ratio : Rat)
    (h : freeA + ratio * ratio * freeB ≠ 0) :
    let change := project (rope a b ratio) target freeA freeB ratio
    rope (shift a freeA change) (shift b (ratio * freeB) change) ratio = target := by
  have cancel : (rope a b ratio - target) / (freeA + ratio * ratio * freeB) *
    (freeA + ratio * ratio * freeB) = rope a b ratio - target := Rat.div_mul_cancel h
  simp only [rope, shift, project] at *
  grind

structure Axis where
  p : Rat
  v : Rat
  deriving Repr, DecidableEq

-- code: engine/physics2d.js:176-210 (step and confine). Unlinked axes evolve independently until contact.
def advance (s : Axis) (a : Rat) : Axis :=
  ⟨position s.p s.v a dt, velocity s.v a dt⟩

def confine (s : Axis) (low high e : Rat) : Axis :=
  let outward := (s.p ≤ low ∧ s.v < 0) ∨ (s.p ≥ high ∧ s.v > 0)
  ⟨max low (min s.p high), if outward then rebound s.v e else s.v⟩

def stepAxis (s : Axis) (a gravity radius e : Rat) (size : Option Rat) (kinematic : Bool) :=
  let moved := advance s (a + if kinematic then 0 else gravity)
  match size with
  | some limit => if kinematic then moved else confine moved radius (limit - radius) e
  | none => moved

-- Math.round, including half-way cases toward positive infinity (ignoring signed zero).
def rounded (x : Rat) : Int := (x + 1 / 2).floor

-- intent: "A fixed obstacle ignores gravity and walls."
-- code: engine/physics2d.js:184-207 (step)
theorem fixed (p g r e : Rat) (size : Option Rat) :
    stepAxis ⟨p, 0⟩ 0 g r e size true = ⟨p, 0⟩ := by
  cases size <;> simp [stepAxis, advance, position, velocity] <;> grind

-- intent: "Two constant-acceleration ticks equal one free step of twice the duration."
-- code: engine/physics2d.js:14-16,187-190 (position and velocity)
theorem twoTicks (s : Axis) (a : Rat) :
    advance (advance s a) a = ⟨position s.p s.v a (2 * dt), velocity s.v a (2 * dt)⟩ := by
  simp only [advance, position, velocity, Axis.mk.injEq]
  constructor <;> grind

-- code: engine/physics2d.js:154-170 (collide). Geometry supplies the contact normal;
-- this response does not assume that irrational distances are rational.
def contact (a b : Axis) (normal overlap push : Rat) (pinA pinB : Bool) : Axis × Axis :=
  let move (s : Axis) (n : Rat) := Axis.mk (shift s.p n overlap) (shift s.v n push)
  (if pinA then a else move a normal, if pinB then b else move b (-normal))

-- Resolve the x or y component once the geometry test has established contact.
-- speed is the projection of relative velocity along the normal (closing).
def resolve (a b : Axis) (normal reach distance speed e : Rat) (pinA pinB : Bool) :=
  let share : Rat := if pinA || pinB then 1 else 1 / 2
  contact a b normal (correction reach distance share) (impulse speed e share) pinA pinB

-- intent: "Free circles exchange equal and opposite impulses."
-- code: engine/physics2d.js:115-119,168-169 (collide, each coordinate, arbitrary normal component)
theorem momentum (a b : Axis) (n d j : Rat) :
    let pair := contact a b n d j false false
    pair.1.v + pair.2.v = a.v + b.v := by
  simp [contact, shift]
  grind

-- intent: "Separating circles are not bounced a second time."
-- code: engine/physics2d.js:24,167 (impulse)
theorem separating (speed e share : Rat) (h : speed ≤ 0) : impulse speed e share = 0 := by
  simp only [impulse, Rat.max_def]
  split <;> grind

-- intent: "An outward velocity reverses at an elastic wall."
-- code: engine/physics2d.js:176-181 (confine)
theorem elasticWall (s : Axis) (low high : Rat) (h : s.p ≥ high) (hv : s.v > 0) :
    (confine s low high 1).v = -s.v := by
  simp [confine, h, hv, rebound]

-- intent: "After an isolated horizontal contact, the centers are one radius sum apart."
-- code: engine/physics2d.js:165-169 (collide, before any subsequent contact or wall clamp)
theorem separation (a b : Axis) (reach speed e : Rat) (pinned : Bool) :
    let pair := resolve a b 1 reach (b.p - a.p) speed e false pinned
    pair.2.p - pair.1.p = reach := by
  cases pinned <;> simp [resolve, contact, shift, correction] <;> grind

end Physics2D
