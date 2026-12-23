#version 300 es
precision highp int;
layout(location=0) in uvec4 job;
layout(location=1) in vec4 values;
uniform ivec3 pageSize;
uniform ivec2 atlasSize;
uniform int columns;
flat out ivec3 brickOrigin;
flat out uint checkpoint, seed;
flat out vec4 params;

void main() {
  int key = int(job.x), slot = int(job.y);
  int yz = key / pageSize.x;
  brickOrigin = ivec3(key % pageSize.x, yz % pageSize.y, yz / pageSize.y) * 8;
  checkpoint = job.z;
  seed = job.w;
  params = values;
  ivec2 corner = ivec2(gl_VertexID & 1, gl_VertexID >> 1);
  ivec2 edge = (ivec2(slot % columns, slot / columns) + corner) * ivec2(32,16);
  gl_Position = vec4(2. * vec2(edge) / vec2(atlasSize) - 1., 0., 1.);
}
