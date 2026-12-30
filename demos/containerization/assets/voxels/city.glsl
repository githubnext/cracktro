// One deterministic height per lot, not independent color noise per voxel.
uint voxelAt(ivec3 cell, uint seedValue) {
  int pitch = int(params.x);
  if (any(greaterThanEqual(cell.xz % pitch, ivec2(params.y)))) return 0u;
  uvec2 lot = uvec2(cell.xz / pitch);
  uint h = (lot.x * 73856093u) ^ (lot.y * 19349663u) ^ seedValue;
  h = (h ^ (h >> 16)) * 2246822519u;
  int height = 1 + int(h % uint(params.z));
  if (cell.y >= height) return 0u;
  uint material = float(height) > params.w * params.z ? 3u : cell.y == height-1 ? 2u : 1u;
  return material | (uint(cell.y * 255 / max(1, gridSize.y-1)) << 8);
}
