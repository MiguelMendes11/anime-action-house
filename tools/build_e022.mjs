// Build the approved hub first. Only transform the derived place.
import './build_e021.mjs';
import {cherryGeometry} from './cherry_geometry.mjs';
import {waterfall} from './waterfall.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';

let xml = fs.readFileSync('build/E02.1.rbxlx', 'utf8');
function removePart(name) {
  const at = xml.indexOf('name="Name">' + name + '</string>');
  const start = xml.lastIndexOf('<Item class="Part"', at);
  const end = xml.indexOf('\n    </Item>', at);
  assert(start >= 0 && end > at && at-start < 150);
  xml = xml.slice(0,start).trimEnd() + xml.slice(end+12);
}
removePart('Baseplate');
for (const gate of ['24','30']) {
  const i = xml.indexOf('name="Name">AAH_InvisibleGuard_'+gate+'<');
  const j = xml.indexOf('</Properties>',i);
  const props = xml.slice(i,j);
  assert(i>0 && props.includes('name="CanCollide">true'));
  xml = xml.slice(0,i)+props.replace('name="CanCollide">true','name="CanCollide">false')+xml.slice(j);
}
const {sin,cos,PI,hypot,atan2} = Math;
const pieces = [];
const vec = ([x,y,z]) => `<X>${x}</X><Y>${y}</Y><Z>${z}</Z>`;
function part(name,p,size,rgb,mat=256,solid=false,yaw=0,pitch=0,shape=1,alpha=0) {
  const c=cos(yaw), s=sin(yaw), a=cos(pitch), b=sin(pitch);
  const rotation=[c*a,-c*b,-s,b,a,0,s*a,-s*b,c].map((v,i)=>{
    const k='R'+Math.floor(i/3)+i%3;
    return '<'+k+'>'+v+'</'+k+'>';
  }).join('');
  const id=pieces.length;
  pieces.push(`<Item class="Part" referent="E022_${id}"><Properties>
    <string name="Name">${name}_${id}</string>
    <CoordinateFrame name="CFrame">${vec(p)}${rotation}</CoordinateFrame>
    <Vector3 name="size">${vec(size)}</Vector3>
    <Color3uint8 name="Color3uint8">${rgb}</Color3uint8>
    <token name="Material">${mat}</token><token name="shape">${shape}</token>
    <token name="TopSurface">0</token><token name="BottomSurface">0</token>
    <bool name="Anchored">true</bool><bool name="CanCollide">${solid}</bool>
    <bool name="CanTouch">false</bool><bool name="CanQuery">${solid}</bool>
    <bool name="CastShadow">${alpha===0}</bool><float name="Transparency">${alpha}</float>
  </Properties>${shape===0 && size[0]!==size[1] ? '<Item class="SpecialMesh" referent="Oval_'+id+'"><Properties><token name="MeshType">3</token></Properties></Item>' : ''}</Item>`);
}
const hub=[28,36.12,-40.806];
const islands=[[-47,27.4,-105.806],[8,23.4,-140.806],[68,28.4,-145.806],[120,24.4,-105.806]];
const radial=(p,r,a,h=0)=>[p[0]+r*cos(a),p[1]+h,p[2]+r*sin(a)];
const beam=(name,p,q,w,h,color,mat,solid=false,shape=1)=>{
  const [x,y,z]=q.map((v,i)=>v-p[i]);
  part(name,p.map((v,i)=>(v+q[i])/2),[hypot(x,y,z)+.04,h,w],color,mat,solid,atan2(z,x),atan2(y,hypot(x,z)),shape);
};
const glow=0x73f9ff, gold=0xffca70, timber=0x653b39;

const deg=PI/180, scale=1.28;
const stone=0x938585, ink=0x24344b, rice=0xffdfae, vermilion=0xa43e33;
const trees=[], shops=[];
const positions=[[23,-47],[50,15],[24,45],[-22,46],[-51,-4],[-21,-47]];
const world=([x,z],y=36)=>[28+x,y,hub[2]+z];
const offset=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
const direction=(a,b)=>atan2(b[2]-a[2],b[0]-a[0]);
const distance=(a,b)=>hypot(b[2]-a[2],b[0]-a[0]);
function transform(block,field,fn){
  const re=new RegExp('name="'+field+'">\\s*<X>([^<]+)</X>\\s*<Y>([^<]+)</Y>\\s*<Z>([^<]+)</Z>');
  assert(re.test(block),field);
  return block.replace(re,(_,x,y,z)=>'name="'+field+'">'+vec(fn([+x,+y,+z])));
}
let ship=0;
xml=xml.replace(/^( *)<Item class="(?:Part|MeshPart|WedgePart|SpawnLocation)"[^>]*>[\s\S]*?^\1<\/Item>/gm,b=>{
  const n=b.match(/name="Name">([^<]+)/)[1].slice(4);
  // Keep the original asset reference for archival builds.
  if(n==='SkyfallWaterfall') b=b.replace(/name="Transparency">[^<]+/,'name="Transparency">1');
  const size=fn=>b=transform(b,'size',fn);
  const move=fn=>b=transform(b,'CFrame',fn);
  const expand=(s=scale)=>move(([x,y,z])=>world([(x-28)*s,(z-hub[2])*s],y));
  if(n.startsWith("EdgeLantern")){expand(1.19);move(p=>offset(p,0,-.21,0));return b;}
  // Rigid yaw around the original ship bounds keeps hull, sails and rigging together.
  if(n.startsWith('Skyship')){
    ship++;
    const c=cos(-38*deg), s=sin(-38*deg);
    move(([x,y,z])=>[158.5125+c*(x-97.5125)-s*(z+41.806),y+16,-30.806+s*(x-97.5125)+c*(z+41.806)]);
    b=b.replace(/<CoordinateFrame name="CFrame">[\s\S]*?<\/CoordinateFrame>/,cf=>{
      const r=[...cf.matchAll(/<R(\d\d)>([^<]+)/g)].map(m=>+m[2]);
      assert.equal(r.length,9);
      return cf.replace(/<R([02])(\d)>([^<]+)/g,(_,row,col)=>
        '<R'+row+col+'>'+(row==='0'?c*r[+col]-s*r[6+(+col)]:s*r[+col]+c*r[6+(+col)]));
    });
  }
  if(/^(Island_GreenCrown|InvisibleGuard|TurfLobe|Island_GeologicalShell|SkyfallWaterfall|Cliff|IslandKeel|Waterfall|ExposedRoot|EdgePebble)/.test(n)){
    expand();
    if(n==='Island_GreenCrown') size(([x,y,z])=>[x,y*scale,z*scale]);
    else if(n.startsWith('InvisibleGuard')) size(([x,y,z])=>[x*scale,y,z]);
    else if(!/^(EdgeLantern|Skyfall)/.test(n))size(([x,y,z])=>[x*scale,y,z*scale]);
  }
  if(/^(Path_|CrystalCluster|CherryTree_\d|Station_|Bench_)/.test(n))return '';
  const tree=n.match(/CherryTree_Variant_(\d)(_B)?/);
  if(tree){
    const i=+tree[1]-1+(tree[2]?3:0), p=world(positions[i],35.77), s=[1,.95,1.09,.88,1.04,1][i];
    move(()=>p);size(d=>d.map(v=>v*s));trees.push({i,p,s});
  }
  if(n.startsWith('Pavilion')){
    move(([x,y,z])=>{
      const a=atan2(z-hub[2],x-28), p=radial(hub,44,a,-.16);
      shops.push({p,a,key:n.slice(9)});return p;
    });
    size(([x,y,z])=>[x,y*1.26,z]);
  }
  if(n.startsWith('DistantIsle')){
    const p=islands[+n.split('_')[1]-1];
    if(n.endsWith('Crystal'))move(()=>offset(p,0,1.54,-5));
    else {
      move(([x,y,z])=>offset(p,(x-p[0])*1.35,y-p[1],(z-p[2])*1.35));
      size(([x,y,z])=>n.endsWith('GrassCap')?[x,y*1.35,z*1.35]:[x*1.35,y,z*1.35]);
    }
  }
  return b;
});
assert.equal(ship,73);
assert.equal(trees.length,6);
assert.equal(shops.length,4);
// Feed each satellite crystal from the fountain pedestal.
for(let i=0;i<5;i++){
  const a=i*2.4, base=[28,36.38,hub[2]];
  const shoulder=radial(base,1.5+(i%2)*.4,a,2.86+i%3*.65);
  beam('FountainJet',radial(base,.24,a,1.59),shoulder,.16,.16,0x60bcd7,256,false,2);
  beam('FountainJet',shoulder,offset(shoulder,0,.46,0),.15,.15,0x60bcd7,256,false,2);
}
const oval=(n,p,d,c,m=256,a=0)=>part(n,p,d,c,m,false,a,0,0);
function bed(p,a,i){
  oval('Moss',offset(p,0,-.28,0),[6.7,1.27,3.8],0x598453,1280,a);
  for(let k=-1;k<=1;k++){
    const q=radial(p,k*1.63,a,.38);
    oval('Azalea',q,[2.45,k?1.64:2.15,2.2],k?0x387563:0x508f58,1280);
    for(const side of [-1,1])oval('Floret',radial(q,.69,a+side*1.35,k?.43:.65),
      [.77,.54,.77],[0xffc188,0xff97af,0xffe8dc][(i+k+3)%3]);
  }
  oval('RiverRock',radial(p,2.86,a,.14),[1.7,1.35,1.4],stone,800,a);
}
// Reinforce the immutable uploaded trees in local OBJ coordinates.
for(const {i,p,s} of trees){
  const {lean,branches}=cherryGeometry(i%3);
  const sign=i<3?s:-s;
  const at=(x,y,z)=>offset(p,x*sign,y*s,z*sign);
  part('TrunkCollider',at(0,2,0),[1.28,4.4,1.28],timber,512,true,0,0,1,1);
  branches.forEach(([start,height,depth,x,y,z],j)=>{
    const root=height<7?-.25+(lean*.45+.25)*(height-4)/3:lean*(.45+.55*(height-7)/3);
    const joint=at(start,height,depth);
    beam('Bough',at(root,height-.26,.1),joint,.53*s,.54*s,0x633e2c,512,false,2);
    oval('Knot',joint,[.78*s,.81*s,.76*s],0x633e2c,512);
    const r=(1.79+.29*cos(j*3+i))*s;
    oval('Sakura',at(x,y,z),[r*2.5,r*1.48,r*2.12],[0xe795ae,0xffbdcc,0xd783a2][(j+i)%3]);
  });
  // Low branches join the crown even on the tall, left-leaning variant.
  beam('Fork',at(lean,9,.12),at(lean*1.1,11,0),.42,.45,0x633e2c,512,false,2);
  bed(radial(p,2.25,direction(hub,p),.18),direction(hub,p)+PI/2,i);
}


function path(a,end,bend=1.2){
  const count=Math.ceil((end-17)/3.25);
  const point=i=>radial(radial(hub,17+(end-17)*i/count,a,-.19+.16*(1-i/count)),bend*sin(PI*i/count),a+PI/2);
  for(let i=0;i<count;i++){
    const p=point(i),q=point(i+1);
    beam('Andesite',p,q,5.3,.34,i%2?0xbcb0a1:0xc6b8a9,800,true);
    if(i%2===0)for(const sign of [-1,1])
      oval('Curb',radial(p,sign*2.8,a+PI/2),[1.52,.64,1.07],stone,800,a);
  }
}
for(const a of [-90,30,150])path(a*deg,38);
for(const [index,{p,a,key}] of shops.entries()){
  const [tile,cloth,height,width]={
    Shop:[0x216061,0xe27949,2,9.2],Summon:[0x453561,0xb7759a,3.4,8.3],
    Rankings:[0x293c59,0xe1a84c,2.6,9.6],Quests:[0x933b35,0x488e85,2.2,8.4]
  }[key];
  path(a,39,-1);
  const yaw=a-PI/2;
  const at=(x,y,z)=>radial(radial(p,x,yaw,y),z,a);
  const block=(name,x,y,z,w,h,d,c,m=512,solid=false)=>part(key+name,at(x,y,z),[w,h,d],c,m,solid,yaw);
  block('Plinth',0,.19,0,13,.91,9.6,stone,800,true);
  block('Veranda',0,.73,0,13.5,.24,10,timber,528,true);
  block('Step',0,.21,-5.47,8.5,.5,1.45,0xc2b39b,800,true);
  block('Counter',0,1.89,-3.98,8,2.1,.85,timber,528,true);
  block('Countertop',0,3,-4,8.55,.2,1.4,0xc78752);
  block('Screen',0,3.76,3.45,9.6,5.9,.35,rice,512,true);
  for(let x=-4;x<=4;x+=2)block('Lattice',x,3.76,3.22,.14,5.85,.16,timber);
  for(const sign of [-1,1]){
    for(const z of [-3.4,3.4]){
      block('Column',sign*4.68,3.99,z,.66,6.83,.66,vermilion,512,true);
      block('Foot',sign*4.68,1.16,z,.96,.8,.96,ink,800);
      block('Capital',sign*4.68,6.62,z,1.28,.45,1.17,gold);
      beam(key+'Brace',at(sign*4.68,5.38,z),at(sign*6.5,7,z),.4,.42,timber,512);
    }
    block('Lintel',0,7,sign*3.4,15,.61,.66,timber);
    block('Banner',sign*5.94,4.75,-4.45,1.41,4.5,.16,cloth,256);
    block('Hem',sign*5.94,2.78,-4.56,1.43,.16,.12,gold);
    block('Cord',sign*3.32,6.11,-5,.09,1.97,.09,timber);
    oval(key+'Paper',at(sign*3.32,5.13,-5),[1.13,1.65,1.13],0xffb76b,288);
    block('Tassel',sign*3.32,4.29,-5,.54,.23,.54,ink);
  }
  block('Soffit',0,7.53,0,15.6,.95,11.8,tile);
  block('CurtainRail',0,7.03,-4.65,14,.55,1.86,timber);
  for(const sign of [-1,1])block('SignHook',sign*1.77,6.52,-4.43,.13,.86,.14,gold);
  block('Sign',0,5.04,-4.43,4.85,2.4,.28,timber);
  block('Enamel',0,5.04,-4.61,4.52,2.08,.15,ink);
  const title={Shop:'LOJA',Quests:'MISS\u00d5ES',Summon:'INVOCA\u00c7\u00c3O',Rankings:'RANKING'}[key];
  const sign=pieces.pop();
  pieces.push(sign.replace('</Properties></Item>',`</Properties>
    <Item class="SurfaceGui" referent="Panel_${key}"><Properties>
    <token name="Face">5</token><float name="LightInfluence">0.2</float>
    <Vector2 name="CanvasSize"><X>480</X><Y>220</Y></Vector2></Properties>
    <Item class="TextLabel" referent="Label_${key}"><Properties>
    <UDim2 name="Size"><XS>0.92</XS><XO>0</XO><YS>0.62</YS><YO>0</YO></UDim2>
    <UDim2 name="Position"><XS>0.04</XS><XO>0</XO><YS>0.19</YS><YO>0</YO></UDim2>
    <string name="Text">${title}</string><bool name="TextScaled">true</bool>
    <Color3 name="TextColor3"><R>1</R><G>0.84</G><B>0.55</B></Color3>
    <float name="BackgroundTransparency">1</float>
    </Properties></Item></Item></Item>`));
  // Curved ridge and corner returns. Local x follows the span of the shop.
  function roof(y,w,d,rise){
    for(const side of [-1,1]){
      const line=(v,u=0)=>at(u,y+rise*(1-v)**2+.48*v**8,side*v*d);
      for(let j=0;j<4;j++){
        beam(key+'Tile',line(j/4),line((j+1)/4),2*w,.52,tile,256);
        for(const x of [-w,w])beam(key+'Verge',line(j/4,x),line((j+1)/4,x),.29,.63,gold,512);
      }
      block('Eave',0,y+.31,side*d,w*2+.3,.26,.38,vermilion);
      beam(key+'Horn',at(side*(w-1),y+rise,0),at(side*(w+.65),y+rise+.64,0),.51,.46,gold,512);
    }
    block('Ridge',0,y+rise+.17,0,2*w+.36,.51,.57,ink);
  }
  roof(7.95,width,6.65,height);
  if(key==='Summon'||key==='Rankings'){
    block('Clerestory',0,10.62,0,9,2.95,4,vermilion);
    roof(11.92,key==='Summon'?5.1:6.7,3.48,1.44);
  }
  if(key==='Shop')for(let j=-2;j<=2;j++)block('Noren',j*1.17,6.36,-5.47,1.1,1.8,.1,cloth,256);
  if(key==='Quests')for(let j=-2;j<=2;j++)block('Scroll',j*1.38,2,-4.46,1,.95,.08,rice);
  bed(at(-8.4,0,1),a,index);
}
function bridge(start,end,index){
  const a=direction(start,end), spans=Math.ceil(distance(start,end)/10.6), n=spans*4;
  function at(i,side=0,h=0){
    const t=i/n;
    const p=start.map((v,k)=>v+(end[k]-v)*t);
    return radial(p,side+1.35*sin(PI*t),a+PI/2,h-1.82*sin(PI*t));
  }
  for(let i=0;i<n;i++){
    beam('Deck'+index,at(i,0,-.22),at(i+1,0,-.22),6.74,.47,i%2?0xb77955:0xc88e66,528,true);
    if(i%4)continue;
    for(const side of [-3.18,3.18]){
      beam('Stringer',at(i,side,-.47),at(i+4,side,-.47),.42,.52,timber,512);
      beam("LowerRope",at(i,side,1.25),at(i+4,side,1.25),.16,.16,0xdcb578,512,true);
      {
        const h=2.78;
        const mid=at(i+2,side,h-.42);
        beam('Hemp',at(i,side,h),mid,.18,.2,0xeac283,512,true);
        beam('Hemp',mid,at(i+4,side,h),.18,.2,0xeac283,512,true);
      }
    }
  }
  for(let i=0;i<=n;i+=4)for(const side of [-3.18,3.18]){
    part('Pier',at(i,side,1.1),[.49,4.09,.49],timber,512,true,a);
    part('Binding',at(i,side,2.8),[.6,.52,.6],0xd6a363,512,false,a);
    if(i===0||i===n){
      part('Beacon',at(i,side,3.62),[.87,1.06,.87],0xffbb6c,288,false,a);
      part('Cap',at(i,side,4.23),[1.23,.27,1.23],ink,512,false,a);
    }
  }
}
for(const [gate,index] of [[-130,0],[-70,2]]){
  const a=gate*deg, start=radial(hub,55,a), island=islands[index];
  path(a,55);
  bridge(start,radial(island,9,direction(island,start)),index);
}
for(let i=0;i<3;i++){
  const p=islands[i], q=islands[i+1], a=direction(p,q);
  bridge(radial(p,8,a),radial(q,-8,a),3+i);
}
function seat(p,a){
  for(const sign of [-1,1])part('BenchFoot',radial(p,sign*1.89,a,.6),[.51,1.4,1.4],timber,512,true,a);
  part('Seat',offset(p,0,1.36,0),[5.3,.31,1.62],0xb8784f,528,true,a);
  part('Back',radial(p,.76,a+PI/2,2),[5.3,1.42,.32],timber,528,true,a);
}
for(const [i,p] of islands.entries()){
  const q=offset(p,0,0,-5);
  bed(offset(q,0,0,-1.5),0,i);
  part('Reliquary',q,[4,.72,3],ink,800,true);
  for(const side of [-1,1]){
    const x=side*2.35;
    part('Gate',offset(q,x,2.48,0),[.46,5.23,.5],vermilion,512,true);
    oval('Bud',offset(q,x*.61,1.13,0),[1,2.13,1],i%2?gold:glow,288);
  }
  if(i%2===0)for(const side of [-1,1])part('Wing',offset(q,side*3.2,5.49,0),[2,.36,.86],ink,512,false,0,side*.31);
  part('Transom',offset(q,0,4.3,0),[6,.36,.47],vermilion,512);
  part('Kasagi',offset(q,0,5.19,0),[7,.43,.82],ink,512);
  if(i===0||i===2)bed(offset(p,-6,0,-3),PI/2,i);
  if(i===1||i===3)seat(offset(p,0,0,6),0);
}
for(const angle of [-174,-108,-55,8,48,130,76,105]){
  const a=angle*deg;
  bed(radial(hub,angle===8?34:29,a,-.23),a+PI/2,Math.abs(angle));
}
for(const angle of [58,122,16,-163]){
  const a=angle*deg;
  seat(radial(hub,34,a,-.23),a-PI/2);
}
for(const [x,z,r] of [[-34,39,7],[35,38,8],[-50,13,6],[9,50,7],[-8,-48,6],[40,12,5]]){
  const p=world([x,z],35.63);
  part("Slope",offset(p,0,.51,0),[r*1.15,1.22,r*.82],stone,800,true,x,0,1,1);
  oval('Knoll',p,[r*2,2.9,r*1.36],0x56764c,1280,x);
  bed(offset(p,0,1.28,0),x,r);
}
// West terrace leaves the centre clear for the auction house.
path(180*deg,36);
for(let i=0;i<3;i++)part('Terrace',world([-38,0],35.79+i*.16),[20-2*i,.32,22-2*i],i===2?0xbcaa91:stone,800,true);
for(let i=0;i<19;i++){
  const p=radial(hub,85+(i%3)*49,i*2.4,-64-(i%4)*7);
  for(let j=0;j<4;j++)oval('Cloud',radial(p,16,j*2.4,j*2.1),[68-j*5,14+j*2.7,43+j*3],0xe1e6f9,256,i);
}
waterfall({part,pieces,vec});
const at=xml.indexOf('</Properties>',xml.indexOf('<Item class="Workspace"'))+13;
assert(at>13);
const model='<Item class="Model" referent="E022"><Properties><string name="Name">E02_2</string></Properties>'+pieces.join('\n')+'</Item>';
xml=xml.slice(0,at)+model+xml.slice(at);
assert(!xml.includes('name="Name">Baseplate<'));
assert.equal(xml.match(/<Item /g).length,xml.match(/<\/Item>/g).length);
assert.equal(xml.match(/<Item class="MeshPart"/g).length,16);
fs.writeFileSync('build/E02.2.rbxlx',xml);
console.log({ship,newParts:pieces.length,parts:xml.match(/<Item class="(Part|WedgePart|MeshPart|SpawnLocation)"/g).length});
