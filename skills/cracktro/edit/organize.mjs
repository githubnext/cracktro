// The map has two levels: main-line slides and their examples.
export function placeSlide(bands, id, { band, before, parent, newGroup }) {
  const next = structuredClone(bands);
  const source = next.find(row => row.slides.some(slide => slide.id === id || slide.kids.includes(id)));
  if (!source) return null;
  const head = source.slides.find(slide => slide.id === id || slide.kids.includes(id));
  const moving = head.id === id ? head : { id, kids: [] };
  if (parent === id || before === id || (parent && moving.kids.length)) return null;
  if (head === moving) source.slides.splice(source.slides.indexOf(head), 1);
  else head.kids.splice(head.kids.indexOf(id), 1);

  if (newGroup) {
    if (next.some(row => row.group === newGroup)) return null;
    const at = band === null ? next.length : next.findIndex(row => row.group === band);
    if (at < 0) return null;
    next.splice(at, 0, { group: newGroup, slides: [moving] });
  } else {
    const target = next.find(row => row.group === band);
    if (!target) return null;
    const list = parent ? target.slides.find(slide => slide.id === parent)?.kids : target.slides;
    if (!list) return null;
    const at = before == null ? list.length : list.findIndex(slide => (parent ? slide : slide.id) === before);
    if (at < 0) return null;
    list.splice(at, 0, parent ? id : moving);
  }
  // Keep empty authored bands available to drop back into until the draft is saved.
  return next.filter(row => row.slides.length || !row.created).map(row =>
    row.group === newGroup ? { ...row, created: true } : row);
}
