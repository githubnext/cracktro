#version 300 es
uniform mat4 world, view, viewProjection;
uniform vec3 grid;
uniform float cellSize;
flat out mat4 eyeToLocal;
flat out mat3 worldToLocal;

// Six outward-wound faces, with the other two axes cycled around each normal.
const vec2 corner[6] = vec2[6](vec2(-1,-1), vec2(1,-1), vec2(1,1),
                              vec2(-1,-1), vec2(1,1), vec2(-1,1));
void main() {
  int face = gl_VertexID / 6;
  float side = (face & 1) == 0 ? -1. : 1.;
  vec2 uv = corner[gl_VertexID % 6];
  vec3 p = vec3(side, uv.x * side, uv.y);
  if (face / 2 == 1) p = p.zxy;
  if (face / 2 == 2) p = p.yzx;
  gl_Position = viewProjection * world * vec4(p * .5 * grid * cellSize, 1.);
  // Rasterize exit faces even when the far plane cuts the box. Only hits write depth.
  gl_Position.z = 0.;
  eyeToLocal = inverse(view * world);
  worldToLocal = inverse(mat3(world));
}
