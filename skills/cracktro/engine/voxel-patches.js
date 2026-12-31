import { classify, descriptor, index, MIXED, OWNER, SLOT } from "./voxel-bricks.js";

function selectPatch(snapshot) {
  if (snapshot == null) return undefined;
  if (typeof snapshot !== "object") return snapshot;
  const state = snapshot.state;
  if (state && typeof state === "object") {
    if ("voxels" in state) return state.voxels;
    if ("bricks" in state) return state;
  }
  if ("voxels" in snapshot) return snapshot.voxels;
  if ("bricks" in snapshot) return snapshot;
  return undefined;
}

// Split an accepted absolute snapshot once, not once per rendered volume.
export function snapshotRouter(volumes) {
  const batches = new Map();
  for (const volume of volumes) if (volume.maxPatches) {
    volume.batch = { revision: -1, count: 0, bricks: new Array(volume.maxPatches) };
    batches.set(volume.id, volume.batch);
  }
  const lists = [...batches.values()];
  let revision = -1;
  return snapshot => {
    const patch = selectPatch(snapshot);
    const next = patch == null ? -1 : patch.revision;
    if (patch != null && (!Number.isSafeInteger(next) || next < 0 || !Array.isArray(patch.bricks)))
      throw new TypeError("Expected a voxel snapshot with revision and bricks");
    if (revision === next) return;
    revision = undefined;
    for (let i = 0; i < lists.length; i++) {
      const batch = lists[i];
      for (let j = 0; j < batch.count; j++) batch.bricks[j] = undefined;
      batch.count = 0;
    }
    if (patch) for (let i = 0; i < patch.bricks.length; i++) {
      const brick = patch.bricks[i];
      const batch = batches.get(brick?.volume);
      if (!batch) throw new Error(`Unknown or immutable voxel volume ${brick?.volume}`);
      if (batch.count >= batch.bricks.length) throw new RangeError(`${brick.volume}: maxPatches exceeded`);
      batch.bricks[batch.count++] = brick;
    }
    for (let i = 0; i < lists.length; i++) lists[i].revision = next;
    revision = next;
  };
}

// The immutable checkpoint always retains its own slots. Mixed overrides take
// private slots, so replacing a shared brick cannot mutate another page or Back.
export class BrickPatches {
  constructor(base, atlas, maxPatches, maxMaterial, editable = false) {
    this.base = base;
    this.atlas = atlas;
    this.maxMaterial = maxMaterial;
    this.pages = base.pages.slice();
    this.macros = base.macros.slice();
    this.refs = new Uint32Array(atlas.slots);
    for (const word of this.pages) if (word & MIXED) this.refs[word & SLOT]++;
    this.resident = base.resident;
    this.uniform = base.uniform;
    this.mixed = base.mixed;
    this.keys = new Uint32Array(maxPatches);
    this.next = new Uint32Array(maxPatches);
    this.values = new Uint32Array(maxPatches);
    this.seen = new Uint8Array(this.pages.length);
    this.changed = new Uint32Array(2 * maxPatches);
    this.occupied = new Uint32Array(maxPatches);
    // Stage in alternating free ranges as well as opposite owners. A failed
    // second draw must not overwrite a live slot when the patch order changes.
    this.editable = editable;
    this.bank = 0;
    const rows = Math.ceil((maxPatches + atlas.columns - 1) / atlas.columns);
    this.pixels = new Uint8Array(rows * 16 * atlas.width * base.channels);
    this.revision = -1;
    this.count = this.pending = 0;
  }
  stage({ revision, count, bricks }, writer) {
    if (revision === this.revision) return false;
    const { channels, size, pageSize, resident } = this.base;
    const { columns, width } = this.atlas;
    this.start = resident + this.bank * this.next.length;
    this.firstRow = Math.floor(this.start / columns);
    if (count > this.next.length) throw new RangeError("Voxel patch capacity exceeded");
    for (let i = 0; i < this.pending; i++) this.seen[this.next[i]] = 0;
    this.pending = this.tiles = this.edits = 0;
    if (writer?.jobs) writer.jobs[0].count = writer.jobs[1].count = 0;
    for (let i = 0; i < count; i++) {
      const { coord, data, edit } = bricks[i];
      if (!Array.isArray(coord) || coord.length !== 3) throw new TypeError("Expected XYZ brick coordinate");
      for (let k = 0; k < 3; k++) if (!Number.isInteger(coord[k]) || coord[k] < 0 || coord[k] >= pageSize[k])
        throw new RangeError("Voxel patch outside the volume");
      const key = index(coord[0], coord[1], coord[2], pageSize);
      if (this.seen[key]) throw new Error("Duplicate brick in voxel snapshot");
      this.seen[key] = 1;
      this.next[this.pending++] = key;
      if (edit !== undefined) {
        if (data !== undefined || !writer?.jobs) throw new TypeError("Expected a GPU edit on an editable volume, without data");
        const owner = this.pages[key] & OWNER ? 0 : 1;
        const slot = this.start + this.next.length - 1 - this.edits++;
        writer.jobs[owner].add(key, slot, this.base.pages[key], writer.volume.edit, edit);
        this.values[i] = descriptor(slot, owner);
        continue;
      }
      if (!(data instanceof Uint8Array) || data.length !== 512 * channels) throw new TypeError("Expected a complete voxel brick");
      if ((coord[0]+1)*8 > size[0] || (coord[1]+1)*8 > size[1] || (coord[2]+1)*8 > size[2]) {
        for (let j = 0; j < 512; j++) if (data[j*channels] && (coord[0]*8+(j&7) >= size[0] ||
          coord[1]*8+((j>>3)&7) >= size[1] || coord[2]*8+(j>>6) >= size[2])) throw new RangeError("Nonempty voxel outside edge brick");
      }
      const slot = this.start + this.tiles;
      const offset = (Math.floor(slot / columns) - this.firstRow) * 16 * width + (slot % columns) * 32;
      const kind = classify(data, channels, this.maxMaterial, this.pixels, offset, width);
      this.values[i] = kind < 0 ? descriptor(slot) : kind;
      if (kind < 0) this.tiles++;
    }
    return true;
  }
  replace(key, value) {
    const old = this.pages[key];
    if (old === value) return;
    if (old & MIXED) {
      this.mixed--;
      if (!--this.refs[old & SLOT]) this.resident--;
    } else if (old) this.uniform--;
    if (value & MIXED) {
      this.mixed++;
      if (!this.refs[value & SLOT]++) this.resident++;
    } else if (value) this.uniform++;
    this.pages[key] = value;
    this.changed[this.pageCount++] = key;
  }
  publish(batch) {
    const { pageSize, macroSize } = this.base;
    this.pageCount = this.macroCount = this.dirty = 0;
    for (let i = 0; i < this.count; i++) {
      const key = this.keys[i];
      if (!this.seen[key]) {
        this.replace(key, this.base.pages[key]);
        this.dirty++;
      }
    }
    for (let i = 0; i < this.pending; i++) {
      const key = this.next[i];
      this.seen[key] = 0;
      this.replace(key, this.values[i]);
      this.dirty++;
      if (!this.values[i]) continue;
      const x = key % pageSize[0], yz = Math.floor(key / pageSize[0]);
      const macro = index(x >> 2, (yz % pageSize[1]) >> 2, Math.floor(yz / pageSize[1]) >> 2, macroSize);
      if (!this.macros[macro]) {
        this.macros[macro] = 1;
        this.occupied[this.macroCount++] = macro;
      }
    }
    const old = this.keys;
    this.keys = this.next;
    this.next = old;
    this.count = this.pending;
    this.pending = 0;
    this.revision = batch.revision;
    if (this.editable) this.bank ^= 1;
  }
}

function updateTable(gl, handle, data, size, keys, count) {
  if (!count) return;
  const page = data instanceof Uint32Array;
  gl.bindTexture(gl.TEXTURE_3D, handle);
  for (let i = 0; i < count; i++) {
    const key = keys[i], yz = Math.floor(key / size[0]);
    gl.texSubImage3D(gl.TEXTURE_3D, 0, key % size[0], yz % size[1], Math.floor(yz / size[1]),
      1,1,1, gl.RED_INTEGER, page ? gl.UNSIGNED_INT : gl.UNSIGNED_BYTE, data, key);
  }
  gl.bindTexture(gl.TEXTURE_3D, null);
}

export function uploadPatches(renderer, gpu, batch) {
  const { gl } = renderer;
  const { patches, handles, stats, atlas, writer } = gpu;
  stats.dirty = stats.uploadedBytes = 0;
  if (!patches.stage(batch, writer)) return;
  const { channels, pageSize, macroSize } = patches.base;
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  if (patches.tiles) {
    gl.bindTexture(gl.TEXTURE_2D, handles.atlas);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, atlas.width);
    for (let slot = patches.start; slot < patches.start + patches.tiles;) {
      const col = slot % atlas.columns, row = Math.floor(slot / atlas.columns);
      const n = Math.min(atlas.columns - col, patches.start + patches.tiles - slot);
      const start = ((row - patches.firstRow)*16*atlas.width + col*32) * channels;
      gl.texSubImage2D(gl.TEXTURE_2D, 0, col*32, row*16, n*32, 16,
        channels === 1 ? gl.RED_INTEGER : gl.RG_INTEGER, gl.UNSIGNED_BYTE, patches.pixels, start);
      slot += n;
    }
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
  if (patches.edits) writer.run(renderer);
  patches.publish(batch);
  updateTable(gl, handles.macros, patches.macros, macroSize, patches.occupied, patches.macroCount);
  updateTable(gl, handles.pages, patches.pages, pageSize, patches.changed, patches.pageCount);
  stats.dirty = patches.dirty;
  stats.generated += patches.edits;
  stats.uploadedBytes = patches.tiles * 512 * channels + patches.pageCount * 4 + patches.macroCount + patches.edits * 32;
  stats.uniform = patches.uniform;
  stats.mixed = patches.mixed;
  stats.empty = stats.virtual - patches.uniform - patches.mixed;
  stats.resident = patches.resident;
  stats.deduplicated = patches.mixed - patches.resident;
}
