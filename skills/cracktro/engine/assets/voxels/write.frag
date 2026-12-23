#version 300 es
precision highp float;
precision highp int;
uniform highp usampler2D sourceAtlas;
uniform int columns;
uniform ivec3 gridSize;
flat in ivec3 brickOrigin;
flat in uint checkpoint, seed;
flat in vec4 params;
layout(location=0) out uvec4 tile;

uint existing() {
  if ((checkpoint & 0x80000000u) == 0u) return checkpoint;
  int slot = int(checkpoint & 0x3fffffffu);
  ivec2 uv = ivec2(slot % columns, slot / columns) * ivec2(32,16);
  uvec2 v = texelFetch(sourceAtlas, uv + (ivec2(gl_FragCoord.xy) & ivec2(31,15)), 0).rg;
  return v.x | (v.y << 8);
}

// REGISTERED_VOXEL_AT

void main() {
  ivec2 uv = ivec2(gl_FragCoord.xy) & ivec2(31,15);
  ivec3 cell = brickOrigin + ivec3(uv & 7, (uv.x >> 3) + (uv.y >> 3) * 4);
  uint value = any(greaterThanEqual(cell, gridSize)) ? 0u : voxelAt(cell, seed);
  uint material = value & 255u;
  tile = uvec4(material, material == 0u ? 0u : (value >> 8) & 255u, 0u, 0u);
}
