import assert from "node:assert/strict";
import test from "node:test";
import spatial from "./spatial.js";
import { loadSlides, parseSlides, renderCaptions, renderReading } from "../build/slides.js";

const { compose, shot } = spatial;
const story = ["title", "one", "two", "end"].map((id, i) =>
  Object.freeze({ id, group: i < 3 ? "main" : "end", band: i < 3 ? 0 : 1 }));
const all = () => true;

const mapPage = (count, aspect) => {
  const panels = compose(Array.from({ length: count }, (_, i) => ({ id: `s${i}`, band: 0 })), {}, aspect);
  return shot(panels.get("s0"), 0, true, all)
    .map(({ x, y, size, sizeY = size }) => ({ x, y, width: size, height: sizeY }));
};

test("slide map balances seven spreads, favors dense pages and scrolls on narrow screens", () => {
  const pages = [1, 11, 11, 11, 11, 10, 7].map(count => mapPage(count, 16 / 9));
  const desktop = spatial.arrangePages(pages, 1552, 900, 16 / 9, 12);
  const rows = Object.values(Object.groupBy(desktop, b => b.y));
  assert.deepEqual(rows.map(row => row.length), [3, 2, 2]);
  assert.ok(desktop[0].width < desktop[1].width);
  for (const row of rows)
    assert.ok(row.at(-1).x + row.at(-1).width - row[0].x > .9 * 1552, "avoid an empty corner on the last row");
  for (const [w, h] of [[1232, 620], [350, 660]]) {
    const boxes = spatial.arrangePages(pages, w, h, 16 / 9, 12);
    assert.equal(boxes.length, pages.length);
    for (const [i, b] of boxes.entries()) {
      assert.ok(b.x >= -.01 && b.x + b.width <= w + .01);
      const prev = boxes[i - 1];
      if (prev) assert.ok(b.y >= prev.y + prev.height || (b.y === prev.y && b.x >= prev.x + prev.width));
    }
    assert.equal(boxes.at(-1).y + boxes.at(-1).height > h, w === 350);
  }
});

test("slide map removes letterboxing and compacts rows without shrinking width-limited thumbnails", () => {
  const aspect = 16 / 9, gutter = 12;
  const pages = [mapPage(5, aspect), mapPage(5, aspect)];
  const boxes = spatial.arrangePages(pages, 1816, 1480, aspect, gutter);
  assert.equal(boxes[1].y, boxes[0].height + gutter);
  assert.ok(boxes[1].y + boxes[1].height < 1100, "the two tall thumbnail rows fit in less vertical space");
  for (const [i, box] of boxes.entries()) for (const [j, tile] of box.tiles.entries()) {
    assert.ok(Math.abs(tile.width / tile.height - aspect) < 1e-9);
    assert.ok(Math.abs(tile.width - pages[i][j].width * box.width) < 1e-9, "keep the full thumbnail width");
    assert.ok(tile.x >= 0 && tile.y >= 0 && tile.x + tile.width <= box.width && tile.y + tile.height <= box.height);
    assert.ok(box.tiles.slice(0, j).every(p =>
      p.x + p.width <= tile.x || tile.x + tile.width <= p.x ||
      p.y + p.height <= tile.y || tile.y + tile.height <= p.y));
  }
  const portrait = spatial.arrangePages([mapPage(5, 9 / 16)], 390, 760, 9 / 16, gutter);
  assert.ok(portrait[0].tiles.every(tile => Math.abs(tile.width / tile.height - 9 / 16) < 1e-9));
});

test("automatic spreads are deterministic and retain the design aspect and story order", () => {
  const slides = loadSlides(new URL("../starter/slides.md", import.meta.url));
  const metadata = JSON.parse(renderReading(slides).match(/= (.*);\n$/)[1]);
  const preview = metadata["feature-statistics"].preview;
  assert.equal(preview.motif, "split");
  assert.equal(metadata["feature-simulation"].preview.motif, "wave");
  assert.equal(metadata["feature-uas-explorer"].preview.motif, "branch");
  assert.deepEqual(metadata, JSON.parse(renderReading(slides).match(/= (.*);\n$/)[1]));
  assert.ok(preview.interactive);
  const data = story.map(s => s.id === "two" ? { ...s, ...preview } : s);
  const panels = compose(data);
  assert.deepEqual([...panels.keys()], story.map(s => s.id));
  const separated = compose(data, { panels: { end: { breakBefore: true } } });
  assert.equal(separated.get("two").size, 1, "the overview-to-detail panel gets the large slot");
  assert.equal(panels.get("two").spread, panels.get("end").spread);
  assert.deepEqual(panels, compose(data));
  const landscape = shot(panels.get("one"), 0, true, all);
  const portrait = shot(compose(data, {}, .7).get("one"), 0, true, all);
  assert.ok(landscape[2].x > landscape[0].x && portrait[2].y > portrait[0].y);
  for (const { x, y, size, sizeY } of [...landscape, ...portrait]) {
    assert.ok(x >= 0 && y >= 0 && x + size <= 1 && y + sizeY <= 1);
  }
  assert.deepEqual(shot(panels.get("title"), 0, true, i => i !== 1).map(p => p.panel.id), ["title", "two", "end"]);
});

test("short bands share facing pages without crossing authored boundaries", () => {
  const data = [1, 2, 2, 1, 2, 1].flatMap((count, band) =>
    Array.from({ length: count }, (_, i) => ({ id: `${band}-${i}`, band, group: `g${band}` })));
  const panels = compose(data);
  const spreads = [...new Set([...panels.values()].map(p => p.spread))];
  assert.deepEqual(spreads.map(s => s.items.length), [5, 4]);
  assert.deepEqual(spreads.flatMap(s => s.items.map(p => p.id)), data.map(s => s.id));
  for (const options of [
    { composition: "authored" }, { panels: { end: { breakBefore: true } } },
    { bands: { end: { camera: "cut" } } }, { bands: { end: { panelsPerSpread: 5 } } },
    { panelsPerSpread: 3 }, { panels: { end: { box: [0, 0, 1] } } },
  ]) {
    const separate = compose(story, options);
    assert.equal(separate.get("two").spread.items.length, 3);
    assert.equal(separate.get("end").spread.items.length, 1);
  }
});

test("scene boundaries balance long bands, respect explicit breaks and keep examples together", () => {
  const band = Array.from({ length: 33 }, (_, i) => ({
    group: "main", band: 0, id: `panel-${i}`, child: i > 14 && i < 22,
  }));
  const data = [...band, story.at(-1)];
  const spreads = options => [...new Set([...compose(data, options).values()].map(p => p.spread))].map(s => s.items);
  const pages = spreads();
  assert.deepEqual(pages.flat().map(p => p.id), data.map(s => s.id));
  assert.deepEqual(pages.map(s => s.length), [11, 11, 11, 1]);
  const smaller = spreads({ panelsPerSpread: 8 });
  assert.deepEqual(smaller.map(s => s.length), [7, 7, 8, 6, 5, 1]);
  assert.equal(smaller[2][0].id, "panel-14");
  const custom = spreads({ bands: { main: { panelsPerSpread: 5 } }, panels: { "panel-3": { breakBefore: true } } });
  assert.equal(custom[1][0].id, "panel-3");
  assert.ok(custom.every(s => s.length <= 5));
  for (const panelsPerSpread of [0, 2.5, 13]) assert.throws(() => spreads({ panelsPerSpread }), /panelsPerSpread/);
});

test("multi-frame scenes fill both halves in reading order without crossing the center gutter", () => {
  const band = Array.from({ length: 12 }, (_, i) => ({
    group: "main", band: 0, id: `panel-${i}`, header: i === 0, interactive: i % 4 === 1, dense: i % 3 === 0,
  }));
  for (const aspect of [16 / 9, 9 / 16]) {
    const panels = compose([...band, story.at(-1)], {}, aspect);
    const last = panels.get(band.at(-1).id);
    assert.equal(last.spread, panels.get(band[0].id).spread);
    assert.notEqual(last.spread, panels.get("end").spread);
    for (let count = 2; count <= band.length; count++) {
      const visible = i => i >= band.length - count;
      const poses = shot(last, 0, true, visible);
      assert.deepEqual(poses.map(p => p.panel.id), band.filter((_, i) => visible(i)).map(s => s.id));
      let area = 0, firstPage = 0;
      for (const [i, { x, y, size, sizeY }] of poses.entries()) {
        assert.ok(x >= 0 && y >= 0 && size > 0 && sizeY > 0 && x + size <= 1 && y + sizeY <= 1);
        assert.ok(poses.slice(0, i).every(p => p.x + p.size < x || x + size < p.x || p.y + p.sizeY < y || y + sizeY < p.y));
        const [start, end] = aspect > 1 ? [x, x + size] : [y, y + sizeY];
        if (end < .5) assert.equal(i, firstPage++);
        else assert.ok(start > .5);
        area += size * sizeY;
      }
      assert.ok(firstPage > 0 && firstPage <= 6 && count - firstPage > 0 && count - firstPage <= 6);
      if (count >= 8) {
        const rowCounts = [];
        for (const page of [poses.slice(0, firstPage), poses.slice(firstPage)]) {
          const rows = Object.groupBy(page, p => aspect > 1 ? p.y : p.x);
          for (const row of Object.values(rows)) {
            assert.ok(row.length === 2 || row.length === 3, "each row has two or three panels per half");
            rowCounts.push(row.length);
          }
        }
        if (count >= 9) assert.ok(rowCounts.includes(3));
      }
      assert.ok(area > .78, `mosaic only fills ${area} of the page`);
    }
  }
});

test("generation designs a public zoomed-out panel without publishing the private brief or adding a stop", () => {
  const source = `### Bottleneck {#queue}
#### Summary
Work backs up at review.
#### Keywords
queue
#### Captions
- What limits throughput?
- Compare the queues.
#### Visualization
slide-type: diagram
#### Preview
`;
  const preview = { headline: "Where does work wait?", caption: "One reviewer", motif: "path" };
  const slides = parseSlides(source + JSON.stringify(preview));
  for (const text of [renderCaptions(slides), renderReading(slides)]) {
    const data = JSON.parse(text.match(/= (.*);\n$/)[1]);
    const index = data.reading ?? data;
    assert.deepEqual(Object.keys(index), ["queue"]);
    assert.deepEqual(index.queue.preview, preview);
    assert.doesNotMatch(text, /slide-type|diagram/);
  }
  for (const invalid of [{ headline: "x".repeat(65) }, { motif: "script" }, { scene: "summit" }, { artwork: "photo" }, { html: "hi" }])
    assert.throws(() => parseSlides(source + JSON.stringify(invalid)), /invalid Preview/);
});

test("authored boxes, nested anchors and overview are build projections, not additional story stops", () => {
  const panels = compose(story, {
    bands: { main: { camera: "cut", panelsPerSpread: 2 } },
    panels: {
      title: { box: [0, 0, 1] },
      one: { box: [1.2, .3, .7], anchors: {
        right: { rect: [.5, 0, .5, 1] }, center: { parent: "right", rect: [.25, .25, .5, .5] },
      }, beats: { 0: "spread", 1: "center", 2: "panel" } },
    },
  });
  const p = panels.get("one");
  assert.equal(p.spread.camera, "cut");
  assert.equal(panels.get("end").spread.camera, "cinematic");
  assert.equal(panels.size, story.length);
  const detail = shot(p, 1, false, all)[1];
  assert.ok(Math.abs(detail.x + .75 * detail.size - .5) < 1e-6);
  assert.ok(detail.size > 1);
  assert.ok(shot(p, 2, false, all)[1].size < 1);
  assert.deepEqual(shot(p, 1, true, all), shot(p, 0, false, all));
});

test("live panel framing fills the design stage without distorting the neighboring camera poses", () => {
  const panels = compose(story.slice(0, 2), { panels: {
    title: { box: [0, 0, 1] },
    one: { box: [1.2, .3, .7], beats: { 1: "panel" } },
  } });
  const p = panels.get("one");
  for (const step of [0, 1]) {
    const [neighbor, focus] = shot(p, step, false, all, true);
    assert.deepEqual(focus, { panel: p, x: 0, y: 0, size: 1 });
    assert.equal(neighbor.size, 1 / p.size);
    assert.ok(neighbor.x + neighbor.size <= 0);
  }
});

test("invalid geometry and orphaned camera references are rejected", () => {
  const plan = one => compose(story, { panels: { one } });
  assert.throws(() => plan({ box: [0, 0, 1] }), /overlapping/);
  assert.throws(() => plan({ beats: { 1: "lost" } }), /unknown anchor/);
  assert.throws(() => plan({ anchors: { a: { rect: [0, 0, 1, 1], parent: "a" } } }), /cyclic anchor/);
  assert.throws(() => plan({ anchors: { a: { rect: [.5, 0, 1, 1] } } }), /invalid anchor/);
  assert.throws(() => compose(story, { panels: { gone: {} } }), /unknown slide/);
});
