#version 300 es
precision highp float;
in vec3 point;
in float height;
in vec2 uv;
out vec4 pixel;

void main() {
  vec3 normal = normalize(cross(dFdx(point), dFdy(point)));
  vec3 base = mix(vec3(.04,.14,.24), vec3(.08,.78,.77), height);
  base = mix(base, vec3(1.,.79,.45), smoothstep(.76,1.,height));
  float light = .5 + .62*max(0.,dot(normal,normalize(vec3(-.8,1.,.3))));
  vec2 grid = abs(fract(uv*20.+.5)-.5)/fwidth(uv*20.);
  float line = abs(fract(height*10.+.5)-.5);
  float contour = (1.-smoothstep(.01,.015+fwidth(height)*9.,line))*smoothstep(.02,.08,height);
  pixel = vec4(base*light + .13*(1.-smoothstep(.1,1.,min(grid.x,grid.y))) + .32*contour, 1.);
}
