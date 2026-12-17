import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Generates original, low-poly OBJ/MTL sources for the Studio 3D Importer.
// Coordinates use studs; Roblox Studio's importer may offer scale controls.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, "assets/mesh-source");
const palette = {
  grass: [0.29, 0.43, 0.29], grass2: [0.38, 0.51, 0.33], soil: [0.34, 0.27, 0.22],
  slate: [0.29, 0.34, 0.4], slate2: [0.4, 0.45, 0.49], bark: [0.29, 0.17, 0.12],
  bark2: [0.4, 0.25, 0.17], blossom: [0.83, 0.52, 0.64], blossom2: [0.93, 0.68, 0.75],
  blossom3: [0.74, 0.4, 0.56], wood: [0.34, 0.2, 0.14], red: [0.53, 0.2, 0.2],
  red2: [0.68, 0.28, 0.25], gold: [0.74, 0.56, 0.3], stone: [0.55, 0.56, 0.56],
  stone2: [0.39, 0.42, 0.46], water: [0.34, 0.68, 0.78], water2: [0.58, 0.81, 0.84],
  blue: [0.35, 0.63, 0.79], violet: [0.54, 0.4, 0.77], amber: [0.92, 0.68, 0.34],
  cream: [0.88, 0.82, 0.7], leaf: [0.29, 0.48, 0.3],
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const seeded = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const fmt = (x) => Number(x.toFixed(5)).toString();

class Mesh {
  constructor(name) { this.name = name; this.v = []; this.f = []; this.mat = "stone"; }
  face(a, b, c, mat = this.mat) {
    const p=this.v[a-1],q=this.v[b-1],r=this.v[c-1];
    const u=q.map((x,i)=>x-p[i]),v=r.map((x,i)=>x-p[i]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    if(Math.hypot(...n)/2<1e-8)return;
    this.f.push({ ids: [a, b, c], mat });
  }
  quad(a, b, c, d, mat = this.mat) { this.face(a,b,c,mat); this.face(a,c,d,mat); }
  vertex(p) { this.v.push(p); return this.v.length; }
  sphere(center, radii, material, rings = 7, sides = 10, seed = 1) {
    const [cx,cy,cz]=center, [rx,ry,rz]=radii, start=this.v.length, bottom=this.vertex([cx,cy-ry,cz]), rows=[];
    for (let j=1;j<rings;j++) { const phi=-Math.PI/2+Math.PI*j/rings, row=[];
      for(let i=0;i<sides;i++){const t=2*Math.PI*i/sides, wob=1+(seeded(seed+j*sides+i)-.5)*.1;
        row.push(this.vertex([cx+rx*Math.cos(phi)*Math.cos(t)*wob,cy+ry*Math.sin(phi)*wob,cz+rz*Math.cos(phi)*Math.sin(t)*wob]));} rows.push(row);}
    const top=this.vertex([cx,cy+ry,cz]);
    for(let i=0;i<sides;i++)this.face(bottom,rows[0][i],rows[0][(i+1)%sides],material);
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<sides;i++)this.quad(rows[j][i],rows[j+1][i],rows[j+1][(i+1)%sides],rows[j][(i+1)%sides],material);
    for(let i=0;i<sides;i++)this.face(top,rows.at(-1)[(i+1)%sides],rows.at(-1)[i],material);
  }
  tube(points, radius, material, sides=7, endRadius=0.72) {
    const rings=[];
    for(let k=0;k<points.length;k++){
      const p=points[k], prev=points[Math.max(k-1,0)], next=points[Math.min(k+1,points.length-1)];
      const d=[next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]], l=Math.hypot(...d)||1;
      const n=[-d[1]/l,d[0]/l,0], nl=Math.hypot(...n)||1; n[0]/=nl;n[1]/=nl;
      const b=[d[1]*n[2]-d[2]*n[1],d[2]*n[0]-d[0]*n[2],d[0]*n[1]-d[1]*n[0]]; const bl=Math.hypot(...b)||1;b.forEach((_,i)=>b[i]/=bl);
      const r=radius*(1-(1-endRadius)*k/(points.length-1)); const ring=[];
      for(let j=0;j<sides;j++){const a=2*Math.PI*j/sides;ring.push(this.vertex([p[0]+r*(n[0]*Math.cos(a)+b[0]*Math.sin(a)),p[1]+r*(n[1]*Math.cos(a)+b[1]*Math.sin(a)),p[2]+r*(n[2]*Math.cos(a)+b[2]*Math.sin(a))]));}
      rings.push(ring);
    }
    for(let k=0;k<rings.length-1;k++)for(let j=0;j<sides;j++)this.quad(rings[k][j],rings[k][(j+1)%sides],rings[k+1][(j+1)%sides],rings[k+1][j],material);
  }
  loft(rings, sides, material, seed=0, capTop=true) {
    const ids=[];
    rings.forEach((r,k)=>{const row=[];for(let i=0;i<sides;i++){const a=2*Math.PI*i/sides, wob=1+(seeded(seed+k*17+i)-.5)*r.jitter;row.push(this.vertex([r.x+Math.cos(a)*r.rx*wob,r.y,r.z+Math.sin(a)*r.rz*wob]));}ids.push(row);});
    for(let k=0;k<ids.length-1;k++)for(let i=0;i<sides;i++){
      const mat=typeof material==="function"?material(k,i):material;
      if(rings[k+1].y>rings[k].y)this.quad(ids[k][i],ids[k+1][i],ids[k+1][(i+1)%sides],ids[k][(i+1)%sides],mat);
      else this.quad(ids[k][i],ids[k][(i+1)%sides],ids[k+1][(i+1)%sides],ids[k+1][i],mat);
    }
    if(capTop){
      const top=this.vertex([rings[0].x,rings[0].y,rings[0].z]);
      for(let i=0;i<sides;i++){
        const mat=typeof material==="function"?material(0,i):material;
        if(rings[0].y>rings[1].y)this.face(top,ids[0][(i+1)%sides],ids[0][i],mat);
        else this.face(top,ids[0][i],ids[0][(i+1)%sides],mat);
      }
    }
    const bottom=this.vertex([rings.at(-1).x,rings.at(-1).y,rings.at(-1).z]);
    for(let i=0;i<sides;i++){
      const mat=typeof material==="function"?material(rings.length-2,i):material;
      if(rings.at(-1).y<rings.at(-2).y)this.face(ids.at(-1)[i],ids.at(-1)[(i+1)%sides],bottom,mat);
      else this.face(ids.at(-1)[(i+1)%sides],ids.at(-1)[i],bottom,mat);
    }
    return ids[0];
  }
  export(){
    let obj=`# ${this.name}; original procedural mesh, dimensions in studs\nmtllib ${this.name}.mtl\no ${this.name}\n`;
    for(const v of this.v)obj+=`v ${v.map(fmt).join(" ")}\n`;
    let active="";for(const f of this.f){if(active!==f.mat){active=f.mat;obj+=`usemtl ${active}\n`;}obj+=`f ${f.ids.join(" ")}\n`;}
    let mtl=`# Original palette; Studio importer may need material review\n`;
    for(const [name,c] of Object.entries(palette))mtl+=`newmtl ${name}\nKd ${c.map(fmt).join(" ")}\nKa 0.08 0.08 0.08\nKs 0.12 0.12 0.12\nNs 12\n\n`;
    return {obj,mtl};
  }
}
const assets=[];
function save(name, build){
  const m=new Mesh(name);build(m);
  const min=[0,1,2].map(i=>Math.min(...m.v.map(v=>v[i]))), max=[0,1,2].map(i=>Math.max(...m.v.map(v=>v[i])));
  assets.push({name,mesh:m,vertices:m.v.length,triangles:m.f.length,bounds:{min:min.map(x=>Number(x.toFixed(2))),max:max.map(x=>Number(x.toFixed(2))),size:min.map((x,i)=>Number((max[i]-x).toFixed(2)))}});
}

// A 100-stud, 14-ring suspended landform with an angular, narrowing keel.
save("AAH_Island_GeologicalShell",m=>{
  const crown=m.loft([{x:0,y:0,z:0,rx:46,rz:45,jitter:.04},{x:0,y:-2,z:0,rx:49,rz:47,jitter:.075},{x:1,y:-7,z:0,rx:43,rz:42,jitter:.12},{x:-1,y:-12,z:1,rx:34,rz:36,jitter:.16},{x:2,y:-18,z:-1,rx:26,rz:27,jitter:.2},{x:1,y:-24,z:0,rx:18,rz:19,jitter:.22},{x:4,y:-30,z:-2,rx:10,rz:12,jitter:.23},{x:3,y:-35,z:-2,rx:2,rz:3,jitter:.1}],48,(k,i)=>k<1?(i%5===0?"grass2":"grass"):k<3?(i%4===0?"soil":"slate2"):i%3===0?"slate2":"slate",40,false);
  const inner=[];
  for(const r of [11,23,35]){const ring=[];for(let i=0;i<crown.length;i++){const a=2*Math.PI*i/crown.length,w=1+(seeded(r+i)-.5)*.035,y=.12+(seeded(r*3+i)-.5)*.14;ring.push(m.vertex([Math.cos(a)*r*w,y,Math.sin(a)*r*w]));}inner.push(ring);}
  const center=m.vertex([0,.12,0]);
  for(let i=0;i<crown.length;i++)m.face(center,inner[0][(i+1)%crown.length],inner[0][i],"grass");
  const all=[...inner,crown];
  for(let k=0;k<all.length-1;k++)for(let i=0;i<crown.length;i++)m.quad(all[k][i],all[k][(i+1)%crown.length],all[k+1][(i+1)%crown.length],all[k+1][i],"grass");
  // Cliffs and outcrops give a broken, faceted natural edge.
  for(let i=0;i<22;i++){const a=2*Math.PI*i/22,r=39+seeded(i+4)*7,h=3+seeded(i+44)*8; m.sphere([Math.cos(a)*r,-5-seeded(i+3)*7,Math.sin(a)*r],[3+seeded(i)*3,h,2+seeded(i+8)*3],i%3?"slate":"slate2",5,7,i+11);}
});

// Three curved-trunk cherry silhouettes with reusable shape families.
for(let variant=0;variant<3;variant++)save(`AAH_CherryTree_Variant_${variant+1}`,m=>{
  const height=[16,18.5,14.5][variant], lean=[1.5,-1.8,.8][variant], crown=[4.8,5.5,4.3][variant];
  m.tube([[0,0,0],[.25,2,.1],[-.25,4,.15],[lean*.45,7,0],[lean,10,.25],[lean*1.3,height*.72,.1]],.72,"bark",9,.18);
  const branches=[[0,5,0,-3,9,-1],[0,6,.1,3,10,1],[.15,8,0,-2,12,2],[.25,8,0,2,13,-2],[lean,10,.2,lean-3,13,1],[lean,10,.2,lean+3,14,0],[lean*1.1,11,0,lean*1.1,15,2]];
  for(const [x,y,z,ex,ey,ez] of branches)m.tube([[x,y,z],[x+(ex-x)*.4,y+(ey-y)*.45,z+(ez-z)*.4],[ex,ey,ez]],.36,"bark2",7,.12);
  for(let r=0;r<5;r++){const a=2*Math.PI*r/5;m.tube([[0,.45,0],[Math.cos(a)*.8,.25,Math.sin(a)*.8],[Math.cos(a)*1.9,.05,Math.sin(a)*1.9]],.34,"bark",7,.12);}
  const clusters=variant===1?9:7;
  for(let i=0;i<clusters;i++){const a=i*2.399+variant,r=crown*(.25+(i%3)*.19),y=height*.68+(i%4-1.3)*1.2; m.sphere([lean+Math.cos(a)*r,y,Math.sin(a)*r*.82],[crown*.43,crown*.34,crown*.4],i%3===0?"blossom3":i%2?"blossom":"blossom2",8,12,variant*30+i);}
  m.sphere([lean,height*.84,0],[crown*.55,crown*.43,crown*.52],variant===1?"blossom2":"blossom",8,12,variant+91);
});

// Shared Japanese-fantasy pavilion language: stone plinth, timber posts, layered swept roof.
function pavilion(m,scale,label){
  const s=scale; m.loft([{x:0,y:0,z:0,rx:5.2*s,rz:4.3*s,jitter:.025},{x:0,y:.6*s,z:0,rx:4.8*s,rz:3.9*s,jitter:.02}],24,"stone2",3);
  for(const x of [-3.25,3.25])for(const z of [-2.35,2.35])m.tube([[x*s,.6*s,z*s],[x*s,4.3*s,z*s]],.22*s,"wood",8,.88);
  for(const y of [1.1,4.05]){m.tube([[-3.55*s,y*s,-2.6*s],[3.55*s,y*s,-2.6*s]],.2*s,"red",8);m.tube([[-3.55*s,y*s,2.6*s],[3.55*s,y*s,2.6*s]],.2*s,"red",8);m.tube([[-3.55*s,y*s,-2.6*s],[-3.55*s,y*s,2.6*s]],.2*s,"wood",8);m.tube([[3.55*s,y*s,-2.6*s],[3.55*s,y*s,2.6*s]],.2*s,"wood",8);}
  // Deep layered roof has a lifted center and curling eaves, rather than a box slab.
  for(const tier of [0,1]){const y=(4.15-tier*.52)*s,w=(4.8-tier*.55)*s,d=(3.65-tier*.45)*s,steps=8,grid=[];
    for(let iz=0;iz<=steps;iz++){const row=[],v=iz/steps*2-1;for(let ix=0;ix<=steps;ix++){const u=ix/steps*2-1,r=Math.max(Math.abs(u),Math.abs(v)),curl=.38*Math.pow(r,8),rise=.92*Math.pow(1-r,.72);const wave=.035*Math.sin(Math.atan2(v,u)*8)*r*r;row.push(m.vertex([u*w,y+s*(rise+curl+wave),v*d]));}grid.push(row);}
    for(let iz=0;iz<steps;iz++)for(let ix=0;ix<steps;ix++){const a=grid[iz][ix],b=grid[iz][ix+1],c=grid[iz+1][ix+1],dd=grid[iz+1][ix],mat=tier?"red":"red2";m.face(a,dd,c,mat);m.face(a,c,b,mat);}
    m.tube([[-w,y-.18*s,0],[0,y+.74*s,0],[w,y-.18*s,0]],.12*s,"gold",7,.8);
    for(const z of [-d,d])m.tube([[-w,y-.2*s,z],[0,y+.67*s,z],[w,y-.2*s,z]],.11*s,"cream",7,.8);
  }
  for(const x of [-3.25,3.25])for(const z of [-2.35,2.35])m.sphere([x*s,4.25*s,z*s],[.32*s,.42*s,.32*s],"gold",5,8,Math.round(s*100+x*5+z));
  // Four small suspended lanterns.
  for(const x of [-2.6,2.6])for(const z of [-2.3,2.3]){m.tube([[x*s,4.1*s,z*s],[x*s,3.45*s,z*s]],.035*s,"gold",5);m.sphere([x*s,3.2*s,z*s],[.28*s,.42*s,.28*s],"amber",6,8,Math.round((x+z+8)*20));}
  // sign panel and understated gold title bars are geometric; editable label is added in Studio.
  m.sphere([0,2.4*s,-2.48*s],[1.35*s,.75*s,.12*s],"red",6,10,label.length);
  for(const x of [-1.4,1.4])m.sphere([x*s,2.4*s,-2.55*s],[.07*s,.55*s,.05*s],"gold",5,7,2);
}
for(const [name,scale] of [["AAH_Pavilion_Summon",1.05],["AAH_Pavilion_Shop",.94],["AAH_Pavilion_Quests",.91],["AAH_Pavilion_Rankings",.91]])save(name,m=>pavilion(m,scale,name));

// Three distinct sanctuary-shaped portal meshes; energy curtains are separate Studio effects.
for(const [idx,name,energy] of [[1,"Violet", "violet"],[2,"Gilded","amber"],[3,"Azure","blue"]])save(`AAH_PortalSanctuary_${name}`,m=>{
  const base=0; m.loft([{x:0,y:0,z:0,rx:6.6,rz:2.8,jitter:.02},{x:0,y:.8,z:0,rx:6.1,rz:2.5,jitter:.01}],24,"stone2",idx);
  for(const x of [-4.3,4.3]){m.tube([[x,.8,0],[x*1.05,3.2,0],[x,5.5,0]],.62,"stone",9,.7);for(let y=1;y<5;y+=1.1)m.tube([[x-.55,y,0],[x+.55,y,0]],.1,"gold",6);m.sphere([x,5.8,0],[.9,.65,.8],"gold",7,10,idx+x);}
  // Polygonal, faceted crown arch around an empty portal opening.
  const arc=[];for(let i=0;i<=12;i++){const a=Math.PI*i/12;arc.push([4.3*Math.cos(a),5.1+4.2*Math.sin(a),0]);}
  m.tube(arc,.48,energy,9,.72); const ring=[];for(let i=0;i<=12;i++){const a=Math.PI*i/12;ring.push([4.3*Math.cos(a),5.1+4.2*Math.sin(a),-.25]);}m.tube(ring,.1,"gold",6,.82);
  for(const side of [-1,1])for(let y=1.3;y<5;y+=1.1)m.sphere([side*5.45,y,0],[.24,.24,.28],energy,6,8,idx+y);
  m.tube([[-5.4,.8,-.2],[5.4,.8,-.2]],.16,"gold",7);
});

save("AAH_CrystalFountain",m=>{
  m.loft([{x:0,y:0,z:0,rx:6.1,rz:6.1,jitter:.01},{x:0,y:.5,z:0,rx:5.6,rz:5.6,jitter:.01},{x:0,y:.8,z:0,rx:4.8,rz:4.8,jitter:.01}],40,"stone",6);
  m.loft([{x:0,y:.85,z:0,rx:4.1,rz:4.1,jitter:.01},{x:0,y:1,z:0,rx:3.8,rz:3.8,jitter:.01}],32,"water",2);
  m.tube([[0,.8,0],[0,2.2,0],[.2,3.4,0],[0,5.2,0]],.58,"stone2",8,.32);
  m.tube([[0,1.8,0],[0,5.4,0],[0,7.4,0]],.42,"blue",7,.05);
  for(let i=0;i<5;i++){const a=i*2.4,r=1.5+(i%2)*.4;m.sphere([Math.cos(a)*r,3.8+(i%3)*.65,Math.sin(a)*r],[.4,.9,.4],i%2?"water2":"blue",7,9,i+4);}
  for(let i=0;i<8;i++){const a=i*Math.PI/4;m.sphere([Math.cos(a)*4.4,1,Math.sin(a)*4.4],[.25,.4,.25],"gold",5,7,i+60);}
});

// Flowing ribbon waterfall: bent tapering sheets and separated foam droplets, not a column/disc.
save("AAH_SkyfallWaterfall",m=>{
  for(let strand=0;strand<5;strand++){const x=(strand-2)*.52,w=.22+(strand%2)*.13;
    const pts=[[x,1,0],[x+.2, -.5,.08],[x-.12,-2.6,.25],[x+.35,-4.8,.05],[x+.15,-7.2,.4],[x+.5,-10,.6],[x+.7,-13,.8]];
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],q=m.v.length; m.vertex([a[0]-w,a[1],a[2]]);m.vertex([a[0]+w,a[1],a[2]]);m.vertex([b[0]+w*.65,b[1],b[2]]);m.vertex([b[0]-w*.65,b[1],b[2]]);m.quad(q+1,q+2,q+3,q+4,strand%2?"water":"water2");}
  }
  for(let i=0;i<11;i++){const a=i*2.4,r=1+seeded(i)*2;m.sphere([Math.cos(a)*r,-13-seeded(i+14)*.9,Math.sin(a)*r],[.35+seeded(i)*.4,.13,.22],"water2",4,7,i+100);}
});

await mkdir(out,{recursive:true});
for(const {name,mesh} of assets){const {obj,mtl}=mesh.export();await writeFile(resolve(out,`${name}.obj`),obj,"utf8");await writeFile(resolve(out,`${name}.mtl`),mtl,"utf8");}
const summary={format:"Wavefront OBJ + MTL",units:"studs (review scale in Studio importer)",assets:assets.map(({name,vertices,triangles,bounds})=>({name,vertices,triangles,bounds})),totals:{assets:assets.length,vertices:assets.reduce((n,a)=>n+a.vertices,0),triangles:assets.reduce((n,a)=>n+a.triangles,0)}};
await writeFile(resolve(out,"manifest.json"),JSON.stringify(summary,null,2)+"\n","utf8");
console.log(JSON.stringify(summary,null,2));
