import { Renderer, Geometry, Program } from './assets/vendor/ogl/ogl-core-1.0.11.js';

// The chamber, the trajectory and the GPU use the same orthographic camera.
// Each point sprite shades one sphere; one draw call covers the full ensemble.
const vertex = `
attribute vec3 position;
attribute float tracked;
uniform vec4 rotation;
uniform vec3 edges;
uniform vec2 center;
uniform float magnify;
uniform float pixelScale;
varying float selected;
varying float distanceShade;
void main() {
  vec3 p = (position - vec3(0.5)) * edges;
  float side = p.x * rotation.x + p.z * rotation.y;
  float depth = -p.x * rotation.y + p.z * rotation.x;
  float visibleDepth = depth * rotation.z - p.y * rotation.w;
  vec2 projected = center + magnify * vec2(side, p.y * rotation.z + depth * rotation.w);
  gl_Position = vec4(projected.x / 400.0 - 1.0, 1.0 - projected.y / 200.0,
                     -visibleDepth / 500.0, 1.0);
  gl_PointSize = mix(13.2,21.0,tracked) * (1.0 + visibleDepth / 900.0) * pixelScale;
  selected = tracked;
  distanceShade = 0.93 + visibleDepth / 2300.0;
}`;

const fragment = `
precision mediump float;
varying float selected;
varying float distanceShade;
void main() {
  vec2 xy = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(xy,xy);
  if (r2 > 1.0) discard;
  vec3 normal = vec3(xy,sqrt(1.0-r2));
  vec3 light = normalize(vec3(-0.46,-0.56,0.74));
  float diffuse = max(dot(normal,light),0.0);
  float glint = pow(max(dot(normal,normalize(light+vec3(0.0,0.0,1.0))),0.0),18.0);
  vec3 color = mix(vec3(0.39,0.83,0.77),vec3(1.0,0.65,0.27),selected);
  gl_FragColor = vec4((color*(0.36+0.72*diffuse)+vec3(glint)*0.43)*distanceShade,1.0);
}`;

export function createAtomRenderer() {
  const canvas = document.createElement('canvas');
  const config = {alpha:true, antialias:false, depth:true, stencil:false,
    premultipliedAlpha:false, preserveDrawingBuffer:false, powerPreference:'low-power'};
  // OGL works on both APIs. An old WebGL1 device without vertex arrays uses Canvas.
  const modern = canvas.getContext('webgl2',config);
  const gl = modern || canvas.getContext('webgl',config);
  if (!gl) return null;
  const releaseContext = () => gl.getExtension('WEBGL_lose_context')?.loseContext();
  if (!modern && !gl.getExtension('OES_vertex_array_object')) {
    releaseContext();
    return null;
  }
  let geometry, program;
  try {
    const renderer = new Renderer({canvas, ...config, width:800, height:400});
    const points = new Float32Array(36*3);
    const selected = new Float32Array(36);
    let lastTracked = 0;
    selected[lastTracked] = 1;
    geometry = new Geometry(gl,{
      position:{size:3, data:points, usage:gl.DYNAMIC_DRAW},
      tracked:{size:1, data:selected},
    });
    const uniforms = {
      rotation:{value:[1,0,1,0]}, edges:{value:[1,1,1]}, center:{value:[0,0]},
      magnify:{value:1}, pixelScale:{value:1},
    };
    program = new Program(gl,{vertex,fragment,uniforms,depthTest:true,cullFace:null});
    if (!gl.getProgramParameter(program.program,gl.LINK_STATUS)) throw new Error('Particle shader unavailable');
    gl.clearColor(0,0,0,0);
    return {
      draw(positions,yaw,pitch,center,edges,magnify,scale,tracked) {
        if (gl.isContextLost()) return null;
        const w=Math.round(800*scale), h=Math.round(400*scale);
        if (canvas.width !== w || canvas.height !== h) renderer.setSize(w,h);
        renderer.setViewport(w,h);
        uniforms.rotation.value=[Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch)];
        uniforms.edges.value=edges;
        uniforms.center.value=center;
        uniforms.magnify.value=magnify;
        uniforms.pixelScale.value=scale;
        for (let i = 0; i < positions.length; i++) {
          const {x,y,z}=positions[i];
          points[i*3]=x;points[i*3+1]=y;points[i*3+2]=z;
        }
        geometry.attributes.position.needsUpdate=true;
        if (tracked !== lastTracked) {
          selected[lastTracked]=0;
          selected[tracked]=1;
          geometry.attributes.tracked.needsUpdate=true;
          lastTracked=tracked;
        }
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        program.use();
        geometry.draw({program,mode:gl.POINTS});
        return canvas;
      },
      dispose() {
        if (!gl.isContextLost()) {
          geometry.remove();
          program.remove();
          releaseContext();
        }
      },
    };
  } catch {
    program?.remove();
    geometry?.remove();
    releaseContext();
    return null;
  }
}
