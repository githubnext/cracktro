precision mediump float;
uniform vec2 stats;
uniform float recent[3];
uniform float u_time, u_ambientTime;
void main() {
  gl_FragColor = vec4(stats.x/32., stats.y, recent[0]/32., recent[2] >= 0. ? u_time + u_ambientTime / 8. : 0.);
}
