// Coordinates and cargo proportions are illustrative model layout units.
const COLORS = {
  water: "#285b75", quay: "#a99c83", road: "#485562", rail: "#343d45",
  ship: "#274456", deck: "#d4c7a8", crane: "#d89042", vehicle: "#4b7183",
  container: "#d36e49", containerAlt: "#548895", crate: "#a8784f",
  sack: "#d8c6a0", barrel: "#77513e", warehouse: "#beb3a0",
};

function box(id, position, scale, color, geometry = "box") {
  return { id, geometry, position, scale, color };
}

function container(id, position, color = COLORS.container) {
  return box(id, position, [1.5, .65, .65], color);
}

function crane(id, x, containerized) {
  const height = containerized ? 4.7 : 3.8;
  return {
    id, position: [x, 0, -.2], children: [
      box(`${id}-leg-left`, [-.65, height / 2, 0], [.16, height, .16], COLORS.crane),
      box(`${id}-leg-right`, [.65, height / 2, 0], [.16, height, .16], COLORS.crane),
      box(`${id}-crossbeam`, [0, height, -.8], [1.45, .2, 3.5], COLORS.crane),
      box(`${id}-hoist`, [0, height - .65, -1.65], [.06, 1.2, .06], COLORS.rail),
      box(`${id}-hook`, [0, height - 1.28, -1.65], [.35, .12, .25], COLORS.rail),
    ],
  };
}

function vehicle(id, position, cargo, isRail = false) {
  const children = [
    box(`${id}-chassis`, [0, .35, 0], [2.4, .3, .85], isRail ? COLORS.rail : COLORS.vehicle),
    ...[-.75, .75].flatMap((x, i) => [-.48, .48].map((z, j) =>
      box(`${id}-wheel-${i}-${j}`, [x, .19, z], [.3, .3, .18], COLORS.rail, "cylinder"))),
  ];
  if (!isRail) children.push(box(`${id}-cab`, [-.92, .8, 0], [.55, .65, .8], COLORS.vehicle));
  children.push(...cargo);
  return { id, position, children };
}

function warehouseVolume(variant) {
  const containerized = variant === "container";
  const cells = [];
  // A bounded yard/warehouse population, not measured terminal occupancy.
  for (let x = 1; x < 11; x++) for (let z = 1; z < 5; z++) {
    if (containerized) {
      if (x % 3 !== 0 && z !== 3) {
        cells.push([x, 0, z, (x + z) % 2 ? "container" : "containerAlt"]);
        if (x < 7) cells.push([x, 1, z, "container"]);
      }
    } else if ((x + z) % 2 === 0) {
      cells.push([x, 0, z, ["crate", "sack", "barrel"][(x + 2 * z) % 3]]);
      if (x < 6) cells.push([x, 1, z, "crate"]);
    }
  }
  return {
    id: "yard-volume", size: [12, 4, 6], cellSize: .45, position: [4, .9, 3.2],
    palette: {
      container: { color: COLORS.container }, containerAlt: { color: COLORS.containerAlt },
      crate: { color: COLORS.crate }, sack: { color: COLORS.sack }, barrel: { color: COLORS.barrel },
    },
    source: { type: "cells", cells },
    render: { quality: "medium", ao: true },
  };
}

/** A normalized, illustrative wall and corner interface, not a standards drawing. */
export function createContainerCadSpec() {
  return {
    view: "isometric",
    parts: [
      { id: "container-wall", shape: "box", size: [2.4, 1.3, .12], color: COLORS.container },
      ...[-.9, -.6, -.3, 0, .3, .6, .9].map((x, i) => ({
        id: `container-corrugation-${i}`, shape: "box", size: [.1, 1.1, .08],
        position: [x, 0, .1], color: COLORS.containerAlt,
      })),
      { id: "container-top-rail", shape: "box", size: [2.4, .1, .2],
        position: [0, .6, 0], color: COLORS.ship },
      { id: "container-bottom-rail", shape: "box", size: [2.4, .1, .2],
        position: [0, -.6, 0], color: COLORS.ship },
      { id: "container-corner-post", shape: "box", size: [.18, .9, .18],
        position: [-1.29, 0, 0], color: COLORS.ship },
      ...[-1, 1].map((sign, i) => ({
        id: `container-corner-interface-${i}`, shape: "box", size: [.3, .22, .3],
        position: [-1.29, sign * .56, 0], holes: [{ at: [0, 0], radius: .065 }],
        color: COLORS.ship,
      })),
    ],
  };
}

/** Compile a separate view with the trusted, built-in CracktroCAD module. */
export function createContainerCadView(CracktroCAD) {
  const { scene, options } = CracktroCAD.compile(createContainerCadSpec());
  return { scene, options };
}

/**
 * Return data for CracktroVoxels.compile({scene, volumes}).
 * No simulator state is consumed; each variant is a static model layout.
 */
export function createPortWorld({ variant = "container" } = {}) {
  if (variant !== "container" && variant !== "breakbulk") {
    throw new RangeError("variant must be container or breakbulk");
  }
  const containerized = variant === "container";
  const shipCargo = containerized
    ? [-3, -1, 1, 3].flatMap((x, i) => [0, 1].map(y =>
      container(`ship-container-${i}-${y}`, [x, 1.1 + y * .68, -3.2], i % 2 ? COLORS.containerAlt : COLORS.container)))
    : [
      box("ship-crate", [-2.4, 1.05, -3.2], [.9, .8, .8], COLORS.crate),
      box("ship-sack", [0, .9, -3.2], [.65, .5, .65], COLORS.sack, "sphere"),
      box("ship-barrel", [2.3, .98, -3.2], [.55, .65, .55], COLORS.barrel, "cylinder"),
    ];
  const truckCargo = containerized
    ? [container("truck-container", [.35, .83, 0])]
    : [box("truck-crate", [.35, .82, 0], [.8, .65, .7], COLORS.crate)];
  const railCargo = containerized
    ? [container("rail-container", [0, .83, 0], COLORS.containerAlt)]
    : [
      box("rail-sack", [-.45, .76, 0], [.65, .5, .6], COLORS.sack, "sphere"),
      box("rail-barrel", [.45, .83, 0], [.5, .65, .5], COLORS.barrel, "cylinder"),
    ];
  const objects = [
    box("water", [0, -.25, -4], [16, .2, 5], COLORS.water),
    box("quay", [0, -.25, .6], [16, .5, 4.2], COLORS.quay),
    box("yard", [3.7, -.25, 3.5], [8, .5, 3.8], COLORS.quay),
    box("road", [0, -.25, 6], [16, .5, 1.6], COLORS.road),
    box("rail-bed", [0, -.25, 8], [16, .5, 1.5], COLORS.road),
    box("rail-near", [0, .02, 7.6], [16, .08, .08], COLORS.rail),
    box("rail-far", [0, .02, 8.4], [16, .08, .08], COLORS.rail),
    box("ship-hull", [0, .2, -3.2], [9, .85, 2.2], COLORS.ship),
    box("ship-deck", [0, .68, -3.2], [8.6, .15, 2], COLORS.deck),
    box("ship-bridge", [-3.8, 1.3, -3.2], [1, 1.2, 1.5], COLORS.deck),
    ...shipCargo,
    crane("crane-west", -2.3, containerized),
    crane("crane-east", 2.3, containerized),
    vehicle("truck", [-3, 0, 6], truckCargo),
    vehicle("rail-wagon", [2.5, 0, 8], railCargo, true),
  ];
  if (!containerized) {
    objects.push(
      box("warehouse-back", [4, 1.3, 1.95], [5.8, 2.6, .12], COLORS.warehouse),
      box("warehouse-roof", [4, 2.65, 3.2], [5.8, .12, 2.6], COLORS.warehouse),
      box("warehouse-post-left", [1.1, 1.3, 4.45], [.12, 2.6, .12], COLORS.warehouse),
      box("warehouse-post-right", [6.9, 1.3, 4.45], [.12, 2.6, .12], COLORS.warehouse),
    );
  }
  return {
    scene: {
      camera: { type: "orthographic", position: [17, 16, 23], target: [0, 0, 1.5], height: 18 },
      light: [2, 5, 3],
      objects,
    },
    volumes: [warehouseVolume(variant)],
  };
}

const TERMINAL_YARD_VOLUME = "terminal-yard";

/** A live, bounded yard volume whose occupancy comes from accepted worker state. */
export function createTerminalPortWorld() {
  const { scene } = createPortWorld({ variant: "container" });
  return {
    scene,
    volumes: [{
      id: TERMINAL_YARD_VOLUME,
      size: [12, 5, 6],
      cellSize: .45,
      position: [4, .9, 3.2],
      palette: {
        import: { color: COLORS.containerAlt },
        export: { color: COLORS.container },
        transshipment: { color: COLORS.crane },
      },
      source: { type: "cells", cells: [] },
      editable: true,
      maxPatches: 2,
      render: { quality: "medium", ao: true },
    }],
  };
}

/** Project modeled yard counts to absolute voxel-brick patches, not physical locations. */
export function projectTerminalYardSnapshot(state, revision) {
  if (!state || typeof state !== "object" || !Number.isSafeInteger(revision) || revision < 0) {
    throw new RangeError("terminal yard snapshot needs state and a nonnegative integer revision");
  }
  const classes = [
    ["importYard", 1],
    ["exportYard", 2],
    ["transshipmentYard", 3],
  ];
  for (const [field] of classes) {
    if (!Number.isInteger(state[field]) || state[field] < 0) {
      throw new RangeError(`${field} must be a nonnegative integer`);
    }
  }
  const count = classes.reduce((total, [field]) => total + state[field], 0);
  if (!Number.isInteger(state.yard) || count !== state.yard ||
      !Number.isInteger(state.yardCapacity) || state.yardCapacity < count ||
      state.yardCapacity > 200 || count > 200) {
    throw new RangeError("terminal yard counts must conserve cargo within the 200-unit voxel capacity");
  }

  const bricks = [0, 1].map(x => ({
    volume: TERMINAL_YARD_VOLUME,
    coord: [x, 0, 0],
    data: new Uint8Array(512),
  }));
  let cell = 0;
  for (const [field, role] of classes) {
    for (let i = 0; i < state[field]; i++, cell++) {
      const x = 1 + cell % 10;
      const y = Math.floor(cell / 40);
      const z = 1 + Math.floor(cell / 10) % 4;
      const brick = bricks[Math.floor(x / 8)];
      const index = x % 8 + 8 * (y + 8 * z);
      brick.data[index] = role;
    }
  }
  return { revision, bricks };
}
