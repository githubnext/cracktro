/* global CracktroDeck, study */
const phase = "t * 1.570796327";
CracktroDeck.slide({
  id: "interference",
  build({ h }) {
    const positions = [], indices = [], size = 224;
    for (let row = 0; row <= size; row++) for (let col = 0; col <= size; col++) {
      const i = positions.length/3, j = i+size+1;
      positions.push(20*col/size-10, 0, 20*row/size-10);
      if (row < size && col < size) indices.push(i,j,i+1, i+1,j,j+1);
    }
    const scene = {
      camera: { type: "orthographic", position: [4,6,9], height: 8.5 },
      geometries: { grid: { positions, indices } },
      materials: { water: { program: "waves", uniforms: { phase: 0, traces: 0 } } },
      objects: [{ id: "field", geometry: "grid", position: [2.45,0,-1.09], material: "water", bind: { "uniforms.phase": "--phase" } }],
    };
    const waves = {
      vertex: `#version 300 es
        layout(location=0) in vec3 position;
        uniform mat4 viewProjection, world;
        uniform float phase;
        out vec3 p;
        out vec2 screen;
        float ripple(float x) {
          float r = distance(position.xz, vec2(x,0));
          return .7*cos(5.*r-phase)/(1.+.32*r);
        }
        void main() {
          p = vec3(position.x, ripple(-1.5)+ripple(1.5), position.z);
          gl_Position = viewProjection * world * vec4(p,1.);
          screen = gl_Position.xy;
        }`,
      fragment: `#version 300 es
        precision highp float;
        in vec3 p;
        in vec2 screen;
        uniform float traces;
        out vec4 pixel;
        void main() {
          float fade = (.06 + .94*smoothstep(-.29,.13,screen.x)) * (1.-smoothstep(.55,.88,abs(screen.y)));
          if (traces > .5) { pixel = vec4(.86,1.,.99,.68*fade); return; }
          vec3 n = normalize(cross(dFdx(p),dFdy(p)));
          vec3 c = mix(vec3(.035,.09,.21), vec3(.15,.87,.84), smoothstep(-.7,.55,p.y));
          c = mix(c,vec3(1.,.78,.38),smoothstep(.48,.85,p.y));
          c *= .5 + .5*max(0.,dot(n,normalize(vec3(-.6,1.,.4))));
          float line = abs(fract(p.y*6.+.5)-.5);
          c += .14*(1.-smoothstep(.0,.08,line));
          pixel = vec4(c*fade,fade);
        }`,
    };
    // Draw selected cross-sections directly from the mesh VAO, without a second position buffer.
    const pass = {
      draw({ gl, scene, meshes }) {
        const { vao, program } = meshes.get(scene.nodes.get("field"));
        gl.bindVertexArray(vao);
        gl.useProgram(program.handle);
        gl.enable(gl.BLEND);
        gl.depthRange(0, .997);
        gl.uniform1f(program.uniform("traces"), 1);
        for (let row = 0; row <= size; row += 4) gl.drawArrays(gl.LINE_STRIP, row*(size+1), size+1);
      },
    };
    const { el, scene3D, readout } = study(h, 3, "Wave interference", "Two waves,", "one surface.",
      "Where crests meet, the surface rises higher. Where a crest meets a trough, the waves cancel.",
      "Two point sources emit circular waves. Bright ridges mark reinforcement and flat channels mark cancellation.",
      scene, { fullScreen: true, programs: new Map([["waves", waves]]), pass, antialias: false });
    readout.textContent = "Equal frequency / in phase";
    return { group: "dark", el,
      graph: {
        scene3D, signals: { phase, swell: `cos(${phase})` },
        soundtrack: {
          trough: { instrument: "pad", notes: [54], cutoff: 480, bind: {
            gain: { source: "--swell", input: [-1, 1], range: [0, .03] },
          } },
          crest: { instrument: "drone", notes: [66], bind: {
            gain: { source: "--swell", input: [-1, 1], range: [.023, 0] },
          } },
        },
        cycleMs: 4000, stillMs: 750,
      },
    };
  },
});
