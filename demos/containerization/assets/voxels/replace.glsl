uint voxelAt(ivec3 cell, uint seedValue) {
  uint old = existing();
  if ((old & 255u) != uint(params.x)) return old;
  uint story = params.z < 0. ? old >> 8 : uint(params.z);
  return uint(params.y) | (story << 8);
}
