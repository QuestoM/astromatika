// GPU and CPU share one indexed mesh, camera and depth ordering. In section
// views render the nearest translucent silhouette once, then clear only depth
// before drawing opaque anatomy and clothing. This avoids alpha sorting seams.
const vertex = `
attribute vec3 position;
attribute vec3 normal;
attribute vec3 tint;
uniform vec4 viewport;
uniform vec2 yaw;
varying vec3 N;
varying vec3 color;
vec3 turn(vec3 p) {
  return vec3(p.x*yaw.x+p.z*yaw.y, p.y, p.z*yaw.x-p.x*yaw.y);
}
void main() {
  vec3 p = turn(position);
  gl_Position = vec4(p.xy*viewport.xy+viewport.zw, -p.z/64., 1.);
  N = turn(normal);
  color = tint;
}`;
const fragment = `
precision mediump float;
varying vec3 N;
varying vec3 color;
uniform bool ghost;
uniform bool context;
void main() {
  vec3 n = normalize(N);
  float edge = pow(max(0.,1.-abs(n.z)),2.);
  float key = max(0.,dot(n,vec3(-.46,.61,.644)));
  if (ghost) {
    gl_FragColor = vec4(.31+edge*.29,.87,1.,.115+key*.11+edge*.54);
  } else {
    float fill = max(0.,dot(n,vec3(.82,.16,.51)));
    float gloss = .18*pow(max(0.,dot(n,vec3(-.254,.336,.907))),22.);
    vec3 warm = vec3(.47,.45,.49) + key*vec3(.64,.61,.55) + fill*vec3(.11,.18,.23);
    vec3 rgb = color*warm + vec3(gloss) + edge*vec3(.115,.22,.24);
    if (context) rgb = rgb*.31+vec3(.027,.122,.18);
    gl_FragColor = vec4(rgb,1.);
  }
}`;

export function gpu(canvas) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:false,powerPreference:'low-power'});
  if(!gl) return;
  const program=gl.createProgram();
  function compile(kind,source) {
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  compile(gl.VERTEX_SHADER,vertex);
  compile(gl.FRAGMENT_SHADER,fragment);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0,0,0,0);
  const [position,normal,tint]=['position','normal','tint'].map(name=>gl.getAttribLocation(program,name));
  const [viewport,yaw,ghost,context]=['viewport','yaw','ghost','context'].map(name=>gl.getUniformLocation(program,name));
  const buffers=new Map();
  function upload(target,data) {
    const buffer=gl.createBuffer();
    gl.bindBuffer(target,buffer);
    gl.bufferData(target,data,gl.STATIC_DRAW);
    return buffer;
  }
  return {
    draw({width,height,scale,dx,dy,s,c},parts) {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(viewport,2*scale/width,2*scale/height,2*dx/width-1,1-2*dy/height);
      gl.uniform2f(yaw,c,s);
      for(const {data,index,shell,background,cutaway,start=0,count=index.length} of parts) {
        if(!buffers.has(data)) buffers.set(data,[upload(gl.ARRAY_BUFFER,data),upload(gl.ELEMENT_ARRAY_BUFFER,index)]);
        const [points,tris]=buffers.get(data);
        gl.bindBuffer(gl.ARRAY_BUFFER,points);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,tris);
        [position,normal,tint].forEach((attribute,i)=>{
          gl.enableVertexAttribArray(attribute);
          gl.vertexAttribPointer(attribute,3,gl.FLOAT,false,36,12*i);
        });
        gl.uniform1i(ghost,shell?1:0);
        gl.uniform1i(context,background?1:0);
        if(cutaway) gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,start*2);
        if(shell) gl.clear(gl.DEPTH_BUFFER_BIT);
      }
    },
    dispose() {
      for(const pair of buffers.values()) pair.forEach(b=>gl.deleteBuffer(b));
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

// Software path for school devices without GPU acceleration. Shade the
// vertices and interpolate colour and depth with barycentric coordinates.
function project(out,data,{width,height,dx,dy,scale,c,s},w,h,shell,background) {
  const ax=w/width, ay=h/height;
  for(let i=0,j=0;i<data.length;i+=9,j+=7) {
    const x=data[i],z=data[i+2];
    out[j]=ax*(dx+scale*(c*x+s*z));
    out[j+1]=ay*(dy-scale*data[i+1]);
    out[j+2]=c*z-s*x;
    const nx=c*data[i+3]+s*data[i+5],ny=data[i+4],nz=c*data[i+5]-s*data[i+3];
    const edge=(1-Math.abs(nz))**2;
    const key=Math.max(0,-.46*nx+.61*ny+.644*nz);
    if(shell) {
      out[j+3]=255*(.31+edge*.29);
      out[j+4]=222;
      out[j+5]=255;
      out[j+6]=255*(.115+key*.11+edge*.54);
    } else {
      const fill=Math.max(0,.82*nx+.16*ny+.51*nz);
      const gloss=.18*Math.max(0,-.254*nx+.336*ny+.907*nz)**22;
      out[j+3]=255*(data[i+6]*(.47+.64*key+.11*fill)+gloss+edge*.115);
      out[j+4]=255*(data[i+7]*(.45+.61*key+.18*fill)+gloss+edge*.22);
      out[j+5]=255*(data[i+8]*(.49+.55*key+.23*fill)+gloss+edge*.24);
      if(background) {
        out[j+3]=out[j+3]*.31+7;
        out[j+4]=out[j+4]*.31+31;
        out[j+5]=out[j+5]*.31+46;
      }
      out[j+6]=255;
    }
  }
}
function raster(vertices,indices,rgba,depth,w,h,shell) {
  const v=vertices;
  for(let i=0;i<indices.length;i+=3) {
    const a=7*indices[i],b=7*indices[i+1],c=7*indices[i+2];
    const x=v[a],y=v[a+1], x1=v[b],y1=v[b+1],x2=v[c],y2=v[c+1];
    const l=Math.max(0,Math.ceil(Math.min(x,x1,x2))),r=Math.min(w-1,Math.max(x,x1,x2));
    if(l>r) continue;
    const t=Math.max(0,Math.ceil(Math.min(y,y1,y2))),bot=Math.min(h-1,Math.max(y,y1,y2));
    if(t>bot) continue;
    const det=(x1-x)*(y2-y)-(y1-y)*(x2-x);
    if(Math.abs(det)<1e-8) continue;
    const db=(y2-y)/det,dc=(y-y1)/det;
    for(let row=t;row<=bot;row++) {
      let ub=(l-x)*db-(row-y)*(x2-x)/det,uc=(l-x)*dc+(row-y)*(x1-x)/det;
      let p=row*w+l;
      for(let col=l;col<=r;col++,p++,ub+=db,uc+=dc) {
        const ua=1-ub-uc;
        if(ua<-.00001 || ub<-.00001 || uc<-.00001) continue;
        const z=ua*v[a+2]+ub*v[b+2]+uc*v[c+2];
        if(z<depth[p]) continue;
        depth[p]=z;
        const k=4*p;
        rgba[k]=ua*v[a+3]+ub*v[b+3]+uc*v[c+3];
        rgba[k+1]=ua*v[a+4]+ub*v[b+4]+uc*v[c+4];
        rgba[k+2]=ua*v[a+5]+ub*v[b+5]+uc*v[c+5];
        rgba[k+3]=shell ? ua*v[a+6]+ub*v[b+6]+uc*v[c+6] : 255;
      }
    }
  }
}
export function software(canvas) {
  const ctx=canvas.getContext('2d');
  let frame, depth, vertices=new Float32Array(0);
  return {
    draw(camera,parts) {
      const {width:w,height:h}=canvas;
      if(!frame||frame.width!==w||frame.height!==h) {
        frame=ctx.createImageData(w,h);
        depth=new Float32Array(w*h);
      } else frame.data.fill(0);
      depth.fill(-100);
      for(const {data,index,shell,background,cutaway,start=0,count=index.length} of parts) {
        const size=data.length/9*7;
        if(vertices.length<size) vertices=new Float32Array(size);
        if(cutaway) depth.fill(-100);
        project(vertices,data,camera,w,h,shell,background);
        raster(vertices,index.subarray(start,start+count),frame.data,depth,w,h,shell);
        if(shell) depth.fill(-100);
      }
      ctx.putImageData(frame,0,0);
    },
    dispose() { frame=null; depth=null; vertices=null; },
  };
}
