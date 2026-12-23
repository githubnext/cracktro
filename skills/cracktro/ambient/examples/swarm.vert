#version 300 es
layout(location=2) in mat4 instance;
uniform mat4 viewProjection, world;
uniform vec3 u_offset;

void main() {
  gl_Position = viewProjection * world * instance * vec4(u_offset, 1.);
  gl_PointSize = 5.;
}
