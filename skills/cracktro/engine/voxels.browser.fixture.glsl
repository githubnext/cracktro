uint voxelAt(ivec3 cell, uint seedValue) {
  return cell.z == int(params.x) ? 1u | ((seedValue & 255u) << 8) : 0u;
}
