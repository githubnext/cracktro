#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;
precision highp usampler3D;
uniform usampler3D pages, macros;
uniform usampler2D atlas, alternate;
uniform sampler2D palette;
uniform mat4 world, viewProjection;
uniform vec3 grid, light, clipLow, clipHigh;
uniform vec4 lens;
uniform vec2 pixelScale;
uniform float cellSize, fog, dissolve, opacity;
uniform int columns, debugView, stepLimit, highlight, emphasis, storyLimit;
uniform bool ao, shadows;
flat in mat4 eyeToLocal;
flat in mat3 worldToLocal;
out vec4 pixel;

const uint MIXED = 0x80000000u, OWNER = 0x40000000u;
vec3 low, high;
float threshold(uvec3 p) {
  uint n = p.x * 73856093u ^ p.y * 19349663u ^ p.z * 83492791u;
  n = (n ^ (n >> 16)) * 2246822519u;
  return float((n ^ (n >> 13)) & 0xffffffu) / 16777216.;
}
bool visible(ivec3 cell, uvec2 value) {
  return value.x != 0u && int(value.y) <= storyLimit && (dissolve <= 0. || threshold(uvec3(cell)) >= dissolve);
}
uvec2 sampleCell(ivec3 cell, uint page) {
  if ((page & MIXED) == 0u) return uvec2(page, 0);
  int slot = int(page & 0x3fffffffu);
  ivec3 local = cell & 7;
  ivec2 tile = ivec2(slot % columns, slot / columns) * ivec2(32, 16);
  ivec2 uv = tile + local.xy + 8 * ivec2(local.z & 3, local.z >> 2);
  return (page & OWNER) == 0u ? texelFetch(atlas, uv, 0).rg : texelFetch(alternate, uv, 0).rg;
}
float occupied(ivec3 c) {
  if (any(lessThan(c, ivec3(low))) || any(greaterThanEqual(c, ivec3(high)))) return 0.;
  return visible(c, sampleCell(c, texelFetch(pages, c >> 3, 0).r)) ? 1. : 0.;
}

struct Hit {
  float t;
  vec3 normal;
  ivec3 cell;
  uint page;
  uvec2 value;
  int steps;
};
vec3 face(vec3 d, vec3 s) {
  return d.x >= max(d.y, d.z) ? vec3(-s.x,0,0) : d.y >= d.z ? vec3(0,-s.y,0) : vec3(0,0,-s.z);
}

// At an exact plane take the cell ahead, including on axes that cross a
// voxel boundary but not a brick boundary during an empty-region jump.
ivec3 cellAhead(vec3 p, ivec3 forward) {
  vec3 cell = floor(p);
  return ivec3(cell) - ivec3(equal(p, cell)) * (1 - forward);
}

// One bounded DDA. Crossing an empty region advances to its *far* grid plane.
// Each iteration crosses at least one cell plane, including at edge/corner ties.
int trace(vec3 origin, vec3 ray, int limit, out Hit hit) {
  vec3 inv = 1. / mix(ray, vec3(1.e-25), equal(ray, vec3(0)));
  vec3 a = (low - origin) * inv, b = (high - origin) * inv;
  vec3 enter = min(a,b), leave = max(a,b);
  float start = max(enter.x, max(enter.y, enter.z));
  float end = min(leave.x, min(leave.y, leave.z));
  hit.t = max(0., start);
  if (hit.t >= end) return 0;
  ivec3 forward = ivec3(greaterThanEqual(ray, vec3(0)));
  ivec3 direction = 2 * forward - 1;
  hit.normal = face(start < 0. ? abs(ray) : enter, vec3(direction));
  hit.cell = clamp(cellAhead(origin + ray * hit.t, forward), ivec3(low), ivec3(high) - 1);
  ivec3 brick = ivec3(-1), macro = ivec3(-1);
  uint present = 0u;
  vec3 tMax = vec3(0);
  for (int i = 0; i < 3072; ++i) {
    if (i >= limit) break;
    hit.steps = i + 1;
    ivec3 nextBrick = hit.cell >> 3;
    if (any(notEqual(nextBrick, brick))) {
      brick = nextBrick;
      ivec3 nextMacro = brick >> 2;
      if (any(notEqual(nextMacro, macro))) {
        macro = nextMacro;
        present = texelFetch(macros, macro, 0).r;
        if (debugView == 3 && present != 0u) return 1;
      }
      hit.page = present == 0u ? 0u : texelFetch(pages, brick, 0).r;
      if ((debugView == 4 || debugView == 5) && hit.page != 0u) return 1;
      tMax = (vec3(hit.cell + forward) - origin) * inv;
    }
    if (hit.page != 0u) {
      hit.value = sampleCell(hit.cell, hit.page);
      if (visible(hit.cell, hit.value)) return 1;
    }
    int shift = present == 0u ? 5 : hit.page == 0u ? 3 : 0;
    ivec3 base = (hit.cell >> shift) << shift;
    ivec3 wall = base + (forward << shift);
    vec3 next = shift == 0 ? tMax : (vec3(wall) - origin) * inv;
    hit.t = min(next.x, min(next.y, next.z));
    if (hit.t >= end) return 0;
    bvec3 crossAxis = lessThanEqual(next, vec3(hit.t));
    hit.normal = face(-next, vec3(direction));
    if (shift == 0) {
      hit.cell += ivec3(crossAxis) * direction;
      tMax += vec3(crossAxis) * abs(inv);
    } else {
      ivec3 cell = cellAhead(origin + hit.t * ray, forward);
      cell = clamp(cell, base, base + ((1 << shift) - 1));
      hit.cell = cell + ivec3(crossAxis) * (wall + forward - 1 - cell);
    }
    if (any(lessThan(hit.cell, ivec3(low))) || any(greaterThanEqual(hit.cell, ivec3(high)))) return 0;
  }
  return -1;
}

vec3 diagnostic(Hit h) {
  if (debugView == 1) return vec3(float(h.value.x) / 255., fract(vec2(.618,.397) * float(h.value.x)));
  if (debugView == 2) return vec3(float(h.value.y) / 255.);
  if (debugView == 3) return vec3(.15,.65,.5) + .12 * vec3((h.cell >> 5) & 1);
  if (debugView == 4) return (h.page & MIXED) == 0u ? vec3(.22,.65,.92) : vec3(.96,.68,.22);
  if (debugView == 5) return (h.page & OWNER) == 0u ? vec3(.3,.85,.75) : vec3(.91,.4,.28);
  if (debugView == 6) return vec3(min(1., float(h.steps) / 64.),.18,.45);
  if (debugView == 7) return vec3(.25,.55,1.); // single resolution
  return vec3(.2);
}

void main() {
  low = floor(grid * clipLow + .5);
  high = floor(grid * clipHigh + .5);
  if (any(greaterThanEqual(low,high)) || dissolve >= 1.) discard;
  // Ordered coverage, not translucent volume integration. Holes never write depth.
  if (opacity < 1. && threshold(uvec3(gl_FragCoord.xy, 1.)) >= opacity) discard;
  vec2 xy = (gl_FragCoord.xy * pixelScale - 1.) * lens.xy;
  vec3 dir = vec3(lens.w > 0. ? vec2(0) : xy, -1.);
  vec3 eye = dir * lens.z + vec3(lens.w > 0. ? xy : vec2(0), 0.);
  vec3 origin = (eyeToLocal * vec4(eye, 1.)).xyz / cellSize + .5 * grid;
  vec3 ray = normalize(mat3(eyeToLocal) * dir);
  Hit hit;
  int result = trace(origin, ray, stepLimit, hit);
  if (result == 0 || (result < 0 && debugView == 0)) discard;
  if (result < 0) {
    pixel = vec4(1.,0.,1.,1.);
    gl_FragDepth = 0.;
    return;
  }
  vec3 point = origin + hit.t * ray;
  vec4 clip = viewProjection * world * vec4((point - .5 * grid) * cellSize, 1.);
  if (clip.w <= 0. || clip.z > clip.w) discard;
  gl_FragDepth = clamp(.5 + .5 * clip.z / clip.w, 0., 1.);
  if (debugView != 0) {
    pixel = vec4(diagnostic(hit), 1.);
    return;
  }
  vec4 material = texelFetch(palette, ivec2(hit.value.x, 0), 0);
  vec3 normal = normalize(transpose(worldToLocal) * hit.normal);
  float key = max(0., dot(normal, normalize(light)));
  if (shadows && key > 0.) {
    Hit blocker;
    if (trace(point + .003 * hit.normal, normalize(worldToLocal * light), 48, blocker) == 1) key = 0.;
  }
  float ambient = .4 + .08 * hit.normal.y;
  if (ao) {
    ivec3 outside = hit.cell + ivec3(hit.normal);
    ivec3 u = ivec3(hit.normal.yzx), v = ivec3(hit.normal.zxy);
    ambient -= .055 * (occupied(outside+u) + occupied(outside-u) + occupied(outside+v) + occupied(outside-v));
  }
  vec3 color = material.rgb * (ambient + .58 * key + material.a);
  if (emphasis > 0 && int(hit.value.x) != emphasis) color *= .42;
  if (highlight > 0 && int(hit.value.y) == highlight) color = mix(color, vec3(1.,.78,.38), .55);
  if (fog > 0.) {
    float distanceToHit = length(mat3(world) * (hit.t * ray)) * cellSize;
    color = mix(color, vec3(.6,.71,.8), min(.8, fog * distanceToHit));
  }
  pixel = vec4(color,1.);
}
