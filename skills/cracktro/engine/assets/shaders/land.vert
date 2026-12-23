#version 300 es
layout(location=0) in vec3 position;
uniform mat4 viewProjection, world;
uniform float gain;
out vec3 point;
out float height;
out vec2 uv;

void main() {
  uv = position.xy;
  height = 2. - smoothstep(0., .44, distance(uv, vec2(.26,.43)))
              - smoothstep(0., .44, distance(uv, vec2(.74,.57)));
  point = vec3(4.*(uv.x-.5), gain*height, 4.*(.5-uv.y));
  gl_Position = viewProjection * world * vec4(point, 1.);
}
