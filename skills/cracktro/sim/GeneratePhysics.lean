import Physics2D

/- Print the checked-in arithmetic and its paired AsciiMath from the same
   definitions. No compiler or expression interpreter runs in the browser. -/
open Physics2D

structure Term where
  src : String

instance : Coe String Term := ⟨Term.mk⟩
instance {n : Nat} : OfNat Term n := ⟨⟨toString n⟩⟩
instance : Add Term := ⟨fun x y => ⟨s!"({x.src} + {y.src})"⟩⟩
instance : Sub Term := ⟨fun x y => ⟨s!"({x.src} - {y.src})"⟩⟩
instance : Mul Term := ⟨fun x y => ⟨s!"({x.src} * {y.src})"⟩⟩
instance : Div Term := ⟨fun x y => ⟨s!"({x.src} / {y.src})"⟩⟩
instance : Neg Term := ⟨fun x => ⟨s!"(-{x.src})"⟩⟩
instance : Max Term := ⟨fun x y => ⟨s!"Math.max({x.src}, {y.src})"⟩⟩

structure Law where
  name : Lean.Name
  args : List String
  rhs : Term

def laws : List Law := [
  ⟨``dt, [], dt⟩,
  ⟨``position, ["p", "v", "a", "t"], position "p" "v" "a" "t"⟩,
  ⟨``velocity, ["v", "a", "t"], velocity "v" "a" "t"⟩,
  ⟨``clearance, ["height", "y", "radius"], clearance "height" "y" "radius"⟩,
  ⟨``rebound, ["v", "e"], rebound "v" "e"⟩,
  ⟨``closing, ["vx", "vy", "nx", "ny"], closing "vx" "vy" "nx" "ny"⟩,
  ⟨``impulse, ["speed", "e", "share"], impulse "speed" "e" "share"⟩,
  ⟨``correction, ["reach", "distance", "share"], correction "reach" "distance" "share"⟩,
  ⟨``shift, ["value", "normal", "change"], shift "value" "normal" "change"⟩,
  ⟨``rope, ["a", "b", "ratio"], rope "a" "b" "ratio"⟩,
  ⟨``project, ["value", "target", "freeA", "freeB", "ratio"],
    project "value" "target" "freeA" "freeB" "ratio"⟩
]

def main : IO Unit := do
  IO.println "  // Generated from sim/Physics2D.lean; see simulator.md."
  for law in laws do
    let name := law.name.toString.dropPrefix "Physics2D."
    let args := String.intercalate ", " law.args
    let params := String.intercalate " " (law.args.map fun x => "@param {number} " ++ x)
    if !law.args.isEmpty then IO.println s!"  /** {params} */"
    let head := if law.args.isEmpty then "" else s!"({args}) => "
    IO.println s!"  const {name} = {head}{law.rhs.src};"
  IO.println "  const laws = {"
  for law in laws do
    let name := law.name.toString.dropPrefix "Physics2D."
    let rhs := (law.rhs.src.dropPrefix "(" |>.toString.dropSuffix ")" |>.toString).replace "Math.max" "max"
    IO.println s!"    {name}: \{ lean: \"{law.name}\", math: \"{name} = {rhs}\" },"
  IO.println "  };"
