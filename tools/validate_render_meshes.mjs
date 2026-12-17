import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const dir = resolve(root, "assets/mesh-source");
const previewDir = resolve(dir, "previews");
const manifest = JSON.parse(await readFile(resolve(dir, "manifest.json"), "utf8"));
const failures = [];

function parseObj(src, name, mtl) {
  const vertices = [], faces = [], usedMaterials = new Set(); let activeMaterial = null;
  for (const [lineNo, raw] of src.split(/\r?\n/).entries()) {
    const line = raw.trim(); if (!line || line.startsWith("#")) continue;
    const [kind, ...fields] = line.split(/\s+/);
    if (kind === "v") { const p = fields.slice(0,3).map(Number); if (p.length !== 3 || p.some(v => !Number.isFinite(v))) failures.push(`${name}:${lineNo+1} invalid vertex`); vertices.push(p); }
    else if (kind === "usemtl") { if (fields.length !== 1) failures.push(`${name}:${lineNo+1} invalid usemtl`); activeMaterial=fields[0]; usedMaterials.add(fields[0]); }
    else if (kind === "f") {
      if (fields.length !== 3) failures.push(`${name}:${lineNo+1} face is not a triangle`);
      const ids = fields.map(x => Number(x.split("/")[0]));
      if (ids.some(i => !Number.isInteger(i) || i < 1 || i > vertices.length)) failures.push(`${name}:${lineNo+1} invalid face index`);
      if(!activeMaterial)failures.push(`${name}:${lineNo+1} face before material`);
      faces.push({ids:ids.map(i => i - 1),material:activeMaterial});
    }
  }
  const materials = new Map(); let current = null;
  for (const raw of mtl.split(/\r?\n/)) {
    const [kind, ...values] = raw.trim().split(/\s+/);
    if (kind === "newmtl") { current = values[0]; materials.set(current, null); }
    if (kind === "Kd" && current) { const c=values.map(Number); if(c.length!==3||c.some(v=>!Number.isFinite(v)||v<0||v>1)) failures.push(`${name} invalid Kd for ${current}`); else materials.set(current,c); }
  }
  for (const material of usedMaterials) if (!materials.has(material) || !materials.get(material)) failures.push(`${name} missing/invalid material ${material}`);
  if (!src.includes(`mtllib ${name}.mtl`)) failures.push(`${name} missing mtllib reference`);
  let degenerate=0, signedVolume=0, minArea=Infinity; const degenerateSamples=[];
  const edgeMap=new Map(), parent=vertices.map((_,i)=>i);
  const find=x=>parent[x]===x?x:(parent[x]=find(parent[x]));
  const join=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[b]=a;};
  const vec=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  for(const {ids:f} of faces){const [a,b,c]=f.map(i=>vertices[i]);if(!a||!b||!c)continue;const n=cross(vec(a,b),vec(a,c));const area=Math.hypot(...n)/2;minArea=Math.min(minArea,area);if(area<1e-8){degenerate++;if(degenerateSamples.length<4)degenerateSamples.push({ids:f,points:[a,b,c],area});}
    signedVolume+=dot(a,cross(b,c))/6;
    for(const [u,v] of [[f[0],f[1]],[f[1],f[2]],[f[2],f[0]]]){join(u,v);const k=u<v?`${u}:${v}`:`${v}:${u}`;const e=edgeMap.get(k)??{count:0,orientation:0};e.count++;e.orientation+=u<v?1:-1;edgeMap.set(k,e);}
  }
  if(degenerate)failures.push(`${name} has ${degenerate} degenerate faces`);
  let inconsistent=0, boundaryEdges=0, nonManifold=0;
  for(const e of edgeMap.values()){if(e.count===1)boundaryEdges++;else if(e.count!==2)nonManifold++;else if(e.orientation!==0)inconsistent++;}
  if(inconsistent)failures.push(`${name} has ${inconsistent} inconsistent shared-edge windings`);
  if(nonManifold)failures.push(`${name} has ${nonManifold} non-manifold edges`);
  const components=new Map();
  for(const {ids:f} of faces){
    const root=find(f[0]),part=components.get(root)??{volume:0,edges:new Map(),triangles:0};
    const [a,b,c]=f.map(i=>vertices[i]);part.volume+=dot(a,cross(b,c))/6;part.triangles++;
    for(const [u,v] of [[f[0],f[1]],[f[1],f[2]],[f[2],f[0]]]){const k=u<v?`${u}:${v}`:`${v}:${u}`,edge=part.edges.get(k)??{count:0,orientation:0};edge.count++;edge.orientation+=u<v?1:-1;part.edges.set(k,edge);}
    components.set(root,part);
  }
  let closedComponents=0,inwardClosedComponents=0,componentWindingErrors=0;
  for(const part of components.values()){
    const closedPart=[...part.edges.values()].every(e=>e.count===2);
    if(closedPart){closedComponents++;if(part.volume<0)inwardClosedComponents++;}
    if([...part.edges.values()].some(e=>e.count===2&&e.orientation!==0))componentWindingErrors++;
  }
  if(inwardClosedComponents)failures.push(`${name} has ${inwardClosedComponents} inward closed component(s)`);
  const bounds=[0,1,2].map(i=>{const a=vertices.map(v=>v[i]);return Math.max(...a)-Math.min(...a);});
  const ratios=bounds.map(v=>v/Math.max(...bounds));
  if(bounds.some(v=>!Number.isFinite(v)||v<=0))failures.push(`${name} has invalid dimensions`);
  const closed=signedVolume>1e-5 && boundaryEdges===0;
  if(boundaryEdges===0 && signedVolume< -1e-5)failures.push(`${name} closed-shell winding is inward (signed volume ${signedVolume.toFixed(3)})`);
  return {name,vertices:vertices.length,triangles:faces.length,bounds:bounds.map(v=>+v.toFixed(2)),boundaryEdges,inconsistentEdges:inconsistent,nonManifoldEdges:nonManifold,degenerateFaces:degenerate,degenerateSamples,signedVolume:+signedVolume.toFixed(3),closedMeshOutward:closed,closedComponents,inwardClosedComponents,componentWindingErrors,minTriangleArea:+minArea.toExponential(3),aspectRatio:ratios.map(v=>+v.toFixed(3)),positions:vertices,faces,materials};
}

// Minimal PNG encoder for deterministic offline inspection without installing a renderer.
const crcTable=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(b){let c=0xffffffff;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return(c^0xffffffff)>>>0;}
function pngChunk(type,data){const tag=Buffer.from(type),len=Buffer.alloc(4);len.writeUInt32BE(data.length);const body=Buffer.concat([tag,data]),crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(body));return Buffer.concat([len,body,crc]);}
function savePng(path,w,h,pixels){const raw=Buffer.alloc((w*4+1)*h);for(let y=0;y<h;y++){const row=y*(w*4+1);raw[row]=0;pixels.copy(raw,row+1,y*w*4,(y+1)*w*4);}const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w,0);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=6;return writeFile(path,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),pngChunk("IHDR",ihdr),pngChunk("IDAT",deflateSync(raw)),pngChunk("IEND",Buffer.alloc(0))]));}
function render(mesh, yaw, pitch, label, path){
  const w=760,h=600,pix=Buffer.alloc(w*h*4),depth=new Float64Array(w*h);depth.fill(Infinity);
  for(let y=0;y<h;y++){const t=y/(h-1),c=[Math.round(225-22*t),Math.round(231-18*t),Math.round(243-5*t)];for(let x=0;x<w;x++){const i=(y*w+x)*4;pix[i]=c[0];pix[i+1]=c[1];pix[i+2]=c[2];pix[i+3]=255;}}
  const min=[0,1,2].map(i=>Math.min(...mesh.positions.map(v=>v[i]))),max=[0,1,2].map(i=>Math.max(...mesh.positions.map(v=>v[i]))),center=min.map((x,i)=>(x+max[i])/2);
  const radius=Math.max(...max.map((x,i)=>x-min[i]))*.78+1;
  const cp=Math.cos(pitch),cam=[center[0]+radius*cp*Math.cos(yaw),center[1]+radius*Math.sin(pitch),center[2]+radius*cp*Math.sin(yaw)];
  const f=center.map((x,i)=>x-cam[i]),fl=Math.hypot(...f);f.forEach((_,i)=>f[i]/=fl);
  let right=[-f[2],0,f[0]],rl=Math.hypot(...right);if(rl<1e-7){right=[1,0,0];rl=1;}right.forEach((_,i)=>right[i]/=rl);
  const up=[right[1]*f[2]-right[2]*f[1],right[2]*f[0]-right[0]*f[2],right[0]*f[1]-right[1]*f[0]];
  const scale=Math.min(w,h)*.78/(Math.max(...max.map((x,i)=>x-min[i]))*1.18);
  const project=v=>{const d=v.map((x,i)=>x-cam[i]);return [w/2+d.reduce((s,x,i)=>s+x*right[i],0)*scale,h*.51-d.reduce((s,x,i)=>s+x*up[i],0)*scale,d.reduce((s,x,i)=>s+x*f[i],0)];};
  const light=[-.42,.78,.46],ll=Math.hypot(...light);light.forEach((_,i)=>light[i]/=ll);
  for(const face of mesh.faces){const vs=face.ids.map(i=>mesh.positions[i]);if(vs.some(v=>!v))continue;const p=vs.map(project),a=vs[0],b=vs[1],c=vs[2],e1=b.map((x,i)=>x-a[i]),e2=c.map((x,i)=>x-a[i]),n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],nl=Math.hypot(...n);if(nl<1e-8)continue;n.forEach((_,i)=>n[i]/=nl);
    const material=mesh.materials.get(face.material)??[.7,.7,.7],shade=.32+.68*Math.max(0,Math.abs(n[0]*light[0]+n[1]*light[1]+n[2]*light[2]));const col=material.map(v=>Math.min(255,Math.round(v*255*shade)));
    const minX=Math.max(0,Math.floor(Math.min(...p.map(q=>q[0])))),maxX=Math.min(w-1,Math.ceil(Math.max(...p.map(q=>q[0])))),minY=Math.max(0,Math.floor(Math.min(...p.map(q=>q[1])))),maxY=Math.min(h-1,Math.ceil(Math.max(...p.map(q=>q[1]))));
    const den=(p[1][1]-p[2][1])*(p[0][0]-p[2][0])+(p[2][0]-p[1][0])*(p[0][1]-p[2][1]);if(Math.abs(den)<1e-8)continue;
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const u=((p[1][1]-p[2][1])*(x+.5-p[2][0])+(p[2][0]-p[1][0])*(y+.5-p[2][1]))/den,v=((p[2][1]-p[0][1])*(x+.5-p[2][0])+(p[0][0]-p[2][0])*(y+.5-p[2][1]))/den,q=1-u-v;if(u<0||v<0||q<0)continue;const z=q*p[0][2]+u*p[1][2]+v*p[2][2],idx=y*w+x;if(z>=depth[idx])continue;depth[idx]=z;const j=idx*4;pix[j]=col[0];pix[j+1]=col[1];pix[j+2]=col[2];}
  }
  // Compact camera label in the PNG metadata is unavailable; use deterministic filenames.
  return savePng(path,w,h,pix);
}

await mkdir(previewDir,{recursive:true});
const reports=[];
for(const item of manifest.assets){const name=item.name;const [obj,mtl]=await Promise.all([readFile(resolve(dir,`${name}.obj`),"utf8"),readFile(resolve(dir,`${name}.mtl`),"utf8")]);
  const parsed=parseObj(obj,name,mtl);if(parsed.vertices!==item.vertices||parsed.triangles!==item.triangles)failures.push(`${name} manifest mismatch`);if(parsed.bounds.some((v,i)=>Math.abs(v-item.bounds.size[i])>.03))failures.push(`${name} dimension/manifest mismatch`);reports.push({...parsed,positions:undefined,faces:undefined,materials:undefined});
  const angles=[0,Math.PI/2,Math.PI];if(/Island|CherryTree|Pavilion|PortalSanctuary/.test(name))for(let i=0;i<angles.length;i++)await render(parsed,angles[i],.58,name,resolve(previewDir,`${name}_view${i+1}.png`));else await render(parsed,Math.PI/4,.58,name,resolve(previewDir,`${name}_view1.png`));
}
const report={assets:reports,totals:{assets:reports.length,vertices:reports.reduce((n,x)=>n+x.vertices,0),triangles:reports.reduce((n,x)=>n+x.triangles,0),degenerateFaces:reports.reduce((n,x)=>n+x.degenerateFaces,0),inconsistentEdges:reports.reduce((n,x)=>n+x.inconsistentEdges,0),nonManifoldEdges:reports.reduce((n,x)=>n+x.nonManifoldEdges,0),closedComponents:reports.reduce((n,x)=>n+x.closedComponents,0),inwardClosedComponents:reports.reduce((n,x)=>n+x.inwardClosedComponents,0),componentWindingErrors:reports.reduce((n,x)=>n+x.componentWindingErrors,0)},failures};
await writeFile(resolve(previewDir,"validation-report.json"),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify(report,null,2));
if(failures.length)process.exitCode=1;
