// Detailed organs and bones adapted from DBCLS BodyParts3D, CC BY 4.0.
// See BODY_MODEL_SOURCES.md for the exact credit, scale and teaching limits.
//
// The room opens without these surfaces. Each layer asks for its file when it
// is about to be seen, and body-model-simple.js stands in until it arrives.
// scripts/body_model_pack.py writes the files and documents every stream.
const files={organs:'organs',nerves:'organs',vessels:'organs',bones:'bones'};
export const atlasFor=layer=>files[layer];

const decoded=new Map();
export function loadAtlas(file) {
  if(!decoded.has(file)) decoded.set(file,read(file).catch(error=>{
    // Forget a failure, so that trying again really asks again.
    decoded.delete(file);
    throw error;
  }));
  return decoded.get(file);
}
async function read(file) {
  const response=await fetch('./assets/body-model-'+file+'.bin');
  if(!response.ok) throw new Error('The model file answered '+response.status);
  const packed=new Uint8Array(await response.arrayBuffer());
  const parts={};
  for(const [name,part] of unpackAtlas(window.fflate.inflateSync(packed))) {
    parts[name]=part;
    // Let a slow phone answer a tap between two organs.
    await new Promise(done=>setTimeout(done));
  }
  return parts;
}

const openEdges=30,fresh=255,unit=160;
const signed=n=>n&1?-(n+1>>1):n>>1;

// Yields [name, {data, index}] with nine floats per vertex: place, normal, colour.
export function* unpackAtlas(bytes) {
  const {buffer,byteOffset}=bytes;
  let at=4+new DataView(buffer,byteOffset).getUint32(0,true);
  const parts=JSON.parse(new TextDecoder().decode(bytes.subarray(4,at)));
  const total=key=>parts.reduce((sum,part)=>sum+part[key],0);
  const take=size=>bytes.subarray(at,at+=size);
  const wide=size=>{const low=take(size),high=take(size);return i=>low[i]|high[i]<<8;};
  const all=total('vertices'),fixes=total('turned');
  const links=take(total('triangles')),far=wide(total('far')),points=wide(3*all);
  const shades=take(all),tints=take(all),gaps=wide(fixes);
  const turned=new Int8Array(buffer,byteOffset+at,3*fixes);
  if(at+3*fixes!==bytes.length) throw new RangeError('The model file is cut short');
  const edges=new Int32Array(3*1024);
  let v=0,t=0,f=0,fix=0;
  for(const part of parts) {
    const {name,vertices,triangles}=part;
    const place=new Int32Array(3*vertices),light=new Uint8Array(vertices),index=new Uint16Array(3*triangles);
    let used=0,last=0;
    // A new corner is guessed by completing a parallelogram across the shared
    // edge. The first corner of a new patch is guessed from the one before it.
    function corner(a,b,c) {
      const i=used++,joined=a>=0;
      for(let k=0;k<3;k++) place[3*i+k]=signed(points(all*k+v+i))+
        (joined?place[3*a+k]+place[3*b+k]-place[3*c+k]:i?place[3*i-3+k]:0);
      light[i]=signed(shades[v+i])+(joined?light[a]+light[b]>>1:i?light[i-1]:0);
      return i;
    }
    // The most recent open edge is last. Each holds its two ends and the corner
    // on the near side. Only the last few can still be named, so drop the rest.
    let open=0;
    const push=(a,b,c)=>{
      if(3*open===edges.length) {
        edges.copyWithin(0,3*(open-openEdges));
        open=openEdges;
      }
      edges[3*open]=a;edges[3*open+1]=b;edges[3*open+2]=c;
      open++;
    };
    for(let n=0;n<3*triangles;n+=3) {
      const link=links[t++];
      if(link===fresh) {
        for(let k=0;k<3;k++) {
          const step=far(f++);
          index[n+k]=step?last+=signed(step-1):corner(-1);
        }
        const a=index[n],b=index[n+1],c=index[n+2];
        push(a,b,c);push(b,c,a);push(c,a,b);
      } else {
        const e=3*(open-1-(link>>1)),a=edges[e],b=edges[e+1],c=edges[e+2];
        edges.copyWithin(e,e+3,3*open--);
        const d=link&1?last+=signed(far(f++)):corner(a,b,c);
        index[n]=b;index[n+1]=a;index[n+2]=d;
        push(d,b,a);push(a,d,b);
      }
    }
    const normals=smoothNormals(place,index);
    for(let i=0,end=fix+part.turned;fix<end;fix++) {
      i+=gaps(fix);
      const n=[0,1,2].map(k=>turned[fixes*k+fix]),size=Math.hypot(...n);
      for(let k=0;k<3;k++) normals[3*i+k]=n[k]/size;
    }
    const colours=part.tints.map(tint=>[0,2,4].map(k=>parseInt(tint.slice(k,k+2),16)/65025));
    const data=new Float32Array(9*vertices);
    for(let i=0;i<vertices;i++) {
      const colour=colours[tints[v+i]];
      for(let k=0;k<3;k++) {
        data[9*i+k]=place[3*i+k]/unit;
        data[9*i+3+k]=normals[3*i+k];
        data[9*i+6+k]=colour[k]*light[i];
      }
    }
    v+=vertices;
    yield [name,{data,index}];
  }
}

// Large triangles weigh more, as they do when the atlas is built.
function smoothNormals(place,index) {
  const sum=new Float64Array(place.length);
  for(let n=0;n<index.length;n+=3) {
    const a=3*index[n],b=3*index[n+1],c=3*index[n+2];
    const ux=place[b]-place[a],uy=place[b+1]-place[a+1],uz=place[b+2]-place[a+2];
    const wx=place[c]-place[a],wy=place[c+1]-place[a+1],wz=place[c+2]-place[a+2];
    const x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx;
    for(const i of [a,b,c]) {sum[i]+=x;sum[i+1]+=y;sum[i+2]+=z;}
  }
  for(let i=0;i<sum.length;i+=3) {
    const size=Math.sqrt(sum[i]**2+sum[i+1]**2+sum[i+2]**2);
    if(size) {sum[i]/=size;sum[i+1]/=size;sum[i+2]/=size;}
    else sum[i+2]=1;
  }
  return sum;
}
