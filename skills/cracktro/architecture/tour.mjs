// Only the visit envelope and named paths are new. Native diagram validation
// checks each stop or step against the records visible in that projection.
function invalid(path, message, repair) {
  throw Object.assign(new Error(message), { path, repair });
}

function record(value, keys, path) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    invalid(path, "Expected an object", `Supply ${keys.join(", ")}`);
  for (const key of Object.keys(value)) if (!keys.includes(key))
    invalid(`${path}.${key}`, "Unknown tour field", `Use only ${keys.join(", ")}`);
}

export function architectureVisits(model, selection) {
  record(selection, ["view", "tour"], "$");
  const { view, tour } = selection;
  if ((view === undefined) === (tour === undefined))
    invalid("$", "Expected one architecture selection", "Choose either view or tour");
  if (tour !== undefined) {
    record(tour, ["version", "model", "views"], "tour");
    if (tour.version !== 1) invalid("tour.version", "Unsupported tour version", "Set version: 1");
    if (typeof tour.model !== "string" || tour.model !== model.id)
      invalid("tour.model", "Tour belongs to a different model", `Set model to ${model.id}`);
    if (!Array.isArray(tour.views) || !tour.views.length)
      invalid("tour.views", "Empty or invalid tour", "Supply an ordered array of view visits");
  }
  const visits = tour ? tour.views : [{ view }];
  let count = visits.length - 1; // Each new view starts with its own initial pose.
  return visits.map((visit, i) => {
    const path = tour ? `tour.views[${i}]` : "$";
    record(visit, ["view", "stops", "steps"], path);
    if (typeof visit.view !== "string" || !visit.view.trim())
      invalid(`${path}.view`, "Missing view ID", "Name a view in the model");
    const [key, extra] = ["stops", "steps"].filter(key => Object.hasOwn(visit, key));
    if (extra)
      invalid(path, "Two presentation orders", "Choose stops or steps for this visit");
    const story = {};
    if (key) {
      const items = visit[key];
      if (!Array.isArray(items) || !items.length)
        invalid(`${path}.${key}`, `Invalid ${key}`, "Supply a nonempty array or omit the field");
      count += items.length;
    }
    if (count > 4096) invalid("tour.views", "More than 4096 steps including view changes", "Split the tour");
    if (visit.steps) {
      for (const [j, step] of visit.steps.entries()) {
        if (step && typeof step === "object" && Object.values(step).includes(null))
          invalid(`${path}.steps[${j}]`, "Null step value", "Omit unused operations");
      }
      story.steps = visit.steps;
    }
    if (visit.stops) story.tour = visit.stops.map((stop, j) => {
      if (typeof stop?.path !== "string") return stop;
      if (!Object.hasOwn(model.paths, stop.path))
        invalid(`${path}.stops[${j}].path`, `Unknown path ${stop.path}`, "Name a model path or list node IDs");
      return { ...stop, path: model.paths[stop.path] };
    });
    return { view: visit.view, story, path };
  });
}
