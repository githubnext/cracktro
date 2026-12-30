// CPU preparation only. X is the fastest axis in source data and page tables.
export const MIXED = 0x80000000, OWNER = 0x40000000, SLOT = 0x3fffffff;
export const DEFAULT_BUDGET = 32 * 1024 * 1024;
export const LIMITS = Object.freeze({ axis: 1024, steps: 3072, shadow: 48 });
export const count = size => size[0] * size[1] * size[2];
export const index = (x, y, z, size) => x + size[0] * (y + size[1] * z);
export const tileIndex = (x, y, z) => x + (z & 3) * 8 + 32 * (y + (z >> 2) * 8);
export const tileCell = i => [i & 7, (i >> 5) & 7, ((i >> 3) & 3) + (i >> 8) * 4];

export function descriptor(slot, owner = 0) {
  if (!Number.isInteger(slot) || slot < 0 || slot > SLOT || (owner !== 0 && owner !== 1))
    throw new RangeError("Invalid voxel atlas slot or owner");
  return (MIXED | (owner ? OWNER : 0) | slot) >>> 0;
}

export function dimensions(size, channels = 1, budget = DEFAULT_BUDGET) {
  if (!Array.isArray(size) || size.length !== 3 || ![size[0], size[1], size[2]].every(
    n => Number.isInteger(n) && n > 0 && n <= LIMITS.axis))
    throw new RangeError(`Voxel size: expected 3 dimensions in 1..${LIMITS.axis}`);
  if (channels !== 1 && channels !== 2) throw new RangeError("Expected one or two voxel channels");
  const pageSize = size.map(n => Math.ceil(n / 8)), macroSize = size.map(n => Math.ceil(n / 32));
  const tableBytes = count(pageSize) * 4 + count(macroSize) + 256 * 4;
  if (!Number.isSafeInteger(budget) || budget < tableBytes + channels * 512)
    throw new RangeError("Voxel tables and minimum atlas exceed memory budget");
  return { size: [...size], pageSize, macroSize, tableBytes, channels, budget };
}

// Keep even empty atlases complete for the integer sampler. Account for row padding.
export function atlasLayout(layout, slots, maxTexture, copies = 1) {
  const { channels, tableBytes, budget } = layout;
  const fixed = tableBytes + (layout.writerBytes ?? 0);
  const cols = Math.floor(maxTexture / 32), rows = Math.floor(maxTexture / 16);
  const capacity = Math.floor((budget - fixed) / (512 * channels * copies));
  const needed = Math.max(slots, 1);
  if (!Number.isSafeInteger(slots) || slots < 0 || needed > capacity || needed > cols * rows)
    throw new RangeError("Voxel atlas exceeds memory budget or MAX_TEXTURE_SIZE");
  const min = Math.ceil(needed / rows);
  let columns = Math.min(cols, Math.max(min, Math.ceil(Math.sqrt(needed / 2))));
  while (columns >= min && columns * Math.ceil(needed / columns) > capacity) columns--;
  if (columns < min) {
    for (columns = min; columns <= cols && columns * Math.ceil(needed / columns) > capacity; columns++);
    if (columns > cols) throw new RangeError("Padded voxel atlas exceeds memory budget");
  }
  const width = columns * 32, height = Math.ceil(needed / columns) * 16;
  const bytes = width * height * channels * copies;
  return Object.freeze({ width, height, columns, bytes, totalBytes: bytes + fixed, slots });
}

// A uniform descriptor can encode only a material, not a nonzero story byte.
export function classify(raw, channels, maxMaterial, tile, offset = 0, pitch = 32) {
  let uniform = true, empty = true, hash = 2166136261;
  for (let i = 0; i < 512; i++) {
    const src = i * channels, pixel = tileIndex(i & 7, (i >> 3) & 7, i >> 6);
    const dst = (offset + (pixel >> 5)*pitch + (pixel & 31)) * channels;
    const material = raw[src], story = channels === 2 ? raw[src + 1] : 0;
    if (material > maxMaterial || (!material && story)) throw new RangeError("Invalid voxel palette index or empty story");
    if (material) empty = false;
    if (material !== raw[0] || story) uniform = false;
    tile[dst] = material;
    hash = Math.imul(hash ^ material, 16777619);
    if (channels === 2) {
      tile[dst + 1] = story;
      hash = Math.imul(hash ^ story, 16777619);
    }
  }
  return empty ? 0 : uniform ? raw[0] : hash >>> 0 | MIXED;
}

export function packBricks(layout, maxMaterial, read) {
  const { channels, pageSize, macroSize, budget, tableBytes } = layout;
  const pages = new Uint32Array(count(pageSize)), macros = new Uint8Array(count(macroSize));
  const raw = new Uint8Array(512 * channels), tile = new Uint8Array(raw.length);
  const unique = new Map(), tiles = [];
  let uniform = 0, mixed = 0;
  const [nx, ny, nz] = pageSize;
  for (let z = 0, i = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) {
    raw.fill(0);
    if (read(raw, x, y, z, i) === false) continue;
    const kind = classify(raw, channels, maxMaterial, tile);
    if (!kind) continue;
    macros[index(x >> 2, y >> 2, z >> 2, macroSize)] = 1;
    if (kind > 0) {
      pages[i] = kind;
      uniform++;
      continue;
    }
    mixed++;
    // Hash collisions must never merge dissimilar bricks.
    let bucket = unique.get(kind);
    if (!bucket) unique.set(kind, bucket = []);
    let slot = bucket.find(s => tiles[s].every((v, k) => v === tile[k]));
    if (slot === undefined) {
      slot = tiles.length;
      if (tableBytes + (slot + 1) * tile.length > budget) throw new RangeError("Voxel bricks exceed memory budget");
      tiles.push(tile.slice());
      bucket.push(slot);
    }
    pages[i] = descriptor(slot);
  }
  const data = new Uint8Array(tiles.length * tile.length);
  tiles.forEach((tile, i) => data.set(tile, i * tile.length));
  return { ...layout, pages, macros, data, uniform, mixed, resident: tiles.length };
}

export function packDense(layout, maxMaterial, data) {
  const { size, channels } = layout;
  if (!(data instanceof Uint8Array) || data.length !== count(size) * channels)
    throw new RangeError("Dense voxel data must be Uint8Array of size x*y*z*channels");
  return packBricks(layout, maxMaterial, (raw, bx, by, bz) => {
    const width = Math.min(8, size[0] - bx * 8) * channels;
    for (let z = 0; z < 8 && bz * 8 + z < size[2]; z++)
      for (let y = 0; y < 8 && by * 8 + y < size[1]; y++) {
        const start = index(bx * 8, by * 8 + y, bz * 8 + z, size) * channels;
        raw.set(data.subarray(start, start + width), (z * 64 + y * 8) * channels);
      }
  });
}

export function packCells(layout, maxMaterial, cells) {
  const { pageSize, channels } = layout, bricks = new Map();
  for (let i = 0; i < cells.length; i += 5) {
    const x = cells[i], y = cells[i+1], z = cells[i+2];
    const key = index(x >> 3, y >> 3, z >> 3, pageSize);
    let raw = bricks.get(key);
    if (!raw) bricks.set(key, raw = new Uint8Array(512 * channels));
    const offset = ((x & 7) + 8*(y & 7) + 64*(z & 7)) * channels;
    if (raw[offset]) throw new Error(`Duplicate voxel at ${x},${y},${z}`);
    raw[offset] = cells[i+3];
    if (channels === 2) raw[offset+1] = cells[i+4];
  }

  return packBricks(layout, maxMaterial, (raw, x, y, z, i) => {
    const brick = bricks.get(i);
    if (!brick) return false;
    raw.set(brick);
  });
}

// Generated candidates remain conservatively mixed. Discovering uniform or
// empty results would require reading the atlas back from the GPU.
export function generatedPages(layout, candidates) {
  const { pageSize, macroSize } = layout;
  const pages = new Uint32Array(count(pageSize)), macros = new Uint8Array(count(macroSize));
  const keys = candidates ?? new Uint32Array(pages.length);
  for (let i = 0; i < keys.length; i++) {
    const key = candidates ? keys[i] : i;
    if (key >= pages.length || pages[key]) throw new RangeError("Invalid or duplicate generator brick");
    keys[i] = key;
    pages[key] = descriptor(i);
    const yz = Math.floor(key / pageSize[0]);
    macros[index((key % pageSize[0]) >> 2, (yz % pageSize[1]) >> 2, Math.floor(yz / pageSize[1]) >> 2, macroSize)] = 1;
  }
  return { ...layout, pages, macros, keys, data: new Uint8Array(0), uniform: 0, mixed: keys.length, resident: keys.length };
}

// Single-model MagicaVoxel. Keep authored material ids; convert Z-up to Y-up.
export function decodeVox(buffer, layout, maxMaterial) {
  const view = new DataView(buffer), { size, channels } = layout;
  const u32 = offset => view.getUint32(offset, true);
  const tag = offset => String.fromCharCode(...new Uint8Array(buffer, offset, 4));
  if (buffer.byteLength < 20 || tag(0) !== "VOX " || u32(4) < 150 || tag(8) !== "MAIN" ||
      u32(12) !== 0 || u32(16) !== buffer.byteLength - 20) throw new Error("Invalid .vox header or length");
  let sized = false, data;
  for (let i = 20; i < buffer.byteLength;) {
    if (i + 12 > buffer.byteLength) throw new Error("Truncated .vox chunk");
    const chunk = tag(i), length = u32(i+4), next = i + 12 + length + u32(i+8);
    if (next > buffer.byteLength) throw new Error("Truncated .vox content");
    i += 12;
    if (chunk === "SIZE") {
      if (sized || length !== 12 || u32(i) !== size[0] || u32(i+4) !== size[2] || u32(i+8) !== size[1] ||
          size.some(n => n > 256)) throw new Error("Expected one matching .vox SIZE (X,Z,Y)");
      sized = true;
    } else if (chunk === "XYZI") {
      if (!sized || data || length < 4 || u32(i) > count(size) || length !== 4 + u32(i)*4)
        throw new Error("Invalid .vox XYZI count or model");
      data = new Uint8Array(count(size) * channels);
      for (let j = i+4; j < i+length; j += 4) {
        const x = view.getUint8(j), y = view.getUint8(j+2), z = size[2]-1-view.getUint8(j+1), m = view.getUint8(j+3);
        const dst = index(x,y,z,size) * channels;
        if (x >= size[0] || y >= size[1] || z < 0 || !m || m > maxMaterial || data[dst])
          throw new RangeError("Invalid or duplicate .vox coordinate or material");
        data[dst] = m;
      }
    }
    i = next;
  }
  if (!data) throw new Error("Missing .vox XYZI");
  return packDense(layout, maxMaterial, data);
}

export function atlasPixels({ channels, data, resident }, { width, height, columns }) {
  const pixels = new Uint8Array(width * height * channels);
  for (let slot = 0; slot < resident; slot++) {
    const offset = (Math.floor(slot / columns) * 16 * width + (slot % columns) * 32) * channels;
    for (let y = 0; y < 16; y++) {
      const start = (slot * 512 + y * 32) * channels;
      pixels.set(data.subarray(start, start + 32 * channels), offset + y * width * channels);
    }
  }
  return pixels;
}
