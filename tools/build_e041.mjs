import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

import {execFileSync} from 'node:child_process';
// Replay the approved procedural build from its E04 baseline.
let xml=execFileSync('git',['show','ac6085f7177b28e6874ed310ea8f0243f7ac491f:AnimeAuctionHouse.rbxlx'],
 {encoding:'utf8',maxBuffer:16*1024*1024}).replaceAll('\r\n','\n');
assert(!xml.includes('E041Art') && xml.includes('E04Atmosphere'));
const {cos,sin,hypot,atan2,PI}=Math;
const origin=[28,36.12,-40.806];
const islands=[[-47,27.4,-105.806],[8,23.4,-140.806],[68,28.4,-145.806],[120,24.4,-105.806]];
const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
const offset=([x,y,z],a,r,h=0)=>[x+r*cos(a),y+h,z+r*sin(a)];
const angle=(p,q)=>atan2(q[2]-p[2],q[0]-p[0]);
const vec=([x,y,z])=>`<X>${x}</X><Y>${y}</Y><Z>${z}</Z>`;
const added=[];
function piece(name,p,d,col,mat,hit,yaw=0,pitch=0,shape=1,alpha=0){
 const c=cos(yaw),s=sin(yaw),a=cos(pitch),b=sin(pitch);
 const rot=[c*a,-c*b,-s,b,a,0,s*a,-s*b,c].map((v,i)=>{
   const k='R'+Math.floor(i/3)+i%3;
   return '<'+k+'>'+v+'</'+k+'>';
 }).join('');
 assert([...p,...d].every(Number.isFinite)&&Math.min(...d)>0);
 added.push(`<Item class="Part" referent="New041_${added.length}"><Properties>
<string name="Name">${name}</string><CoordinateFrame name="CFrame">${vec(p)}${rot}</CoordinateFrame>
<Vector3 name="size">${vec(d)}</Vector3><Color3uint8 name="Color3uint8">${col}</Color3uint8>
<token name="Material">${mat}</token><token name="shape">${shape}</token><token name="TopSurface">0</token><token name="BottomSurface">0</token>
<bool name="Anchored">true</bool><bool name="CanCollide">${hit}</bool><bool name="CanTouch">false</bool><bool name="CanQuery">${hit}</bool>
<bool name="CastShadow">${alpha===0}</bool><float name="Transparency">${alpha}</float></Properties></Item>`);
}
function beam(n,p,q,w,h,c,m,hit,lap=0){
 const [x,y,z]=q.map((v,i)=>v-p[i]);
 piece(n,mix(p,q,.5),[hypot(x,y,z)+lap,h,w],c,m,hit,angle(p,q),atan2(y,hypot(x,z)));
}
const cuts=new Map();
// Trim only the positive-X end of the western perimeter rail, leaving its other joint fixed.
const guard=xml.indexOf('name="Name">AAH_InvisibleGuard_23<');
const guardEnd=xml.indexOf('</Properties>',guard);
assert(guard>0);
const rail=xml.slice(guard,guardEnd)
 .replace(/name="size">\s*<X>[^<]+/,'name="size"><X>10.388')
 .replace(/name="CFrame"><X>[^<]+<\/X><Y>41.95<\/Y><Z>[^<]+/,'name="CFrame">'+vec(offset([-20.43853056,41.95,-81.4507616],-50*PI/180,-.95)).slice(0,-4));
assert(rail.includes('<X>10.388</X>')&&rail.includes('<X>-21.'));
xml=xml.slice(0,guard)+rail+xml.slice(guardEnd);
const shop=/^(Shop|Rankings|Summon|Quests)(Tile|Horn|Verge|Eave|Ridge|Clerestory|Soffit|Noren|Brace)_/;
const bridge=/^(Deck[02345]|Stringer|LowerRope|Hemp|Pier|Binding|Beacon|Cap)_/;
// Restrict replacement to standalone E02.2 parts. The archived MeshParts stay intact.
xml=xml.replace(/<Item class="Part" referent="E022_\d+"><Properties>[\s\S]*?<\/Properties>(?:<Item class="SpecialMesh"[^]*?<\/Item>)?<\/Item>/g,b=>{
 const name=b.match(/name="Name">([^<]+)/)[1];
 const join=name.match(/^(Shop|Quests|Rankings|Summon)(Column|Capital|Lintel|Screen|SignHook|Cord|Banner)_/);
 if(join){
   // Vertical intervals above the veranda datum. Contacts meet on the bearing plane.
   const limits={Column:[1.56,6.245],Capital:[6.245,6.695],Lintel:[6.695,7.305],
     Screen:[.85,6.695],SignHook:[6.24,6.755],Cord:[5.94,6.755],Banner:[2.5,6.755]};
   const [lo,hi]=limits[join[2]];
   const setY=(field,y)=>b=b.replace(new RegExp('(<[^>]+ name="'+field+'"><X>[^<]+</X><Y>)[^<]+'),(_,start)=>start+y);
   setY('CFrame',35.96+(lo+hi)/2);
   setY('size',hi-lo);
   return b;
 }
 const id=Number(name.split('_').at(-1));
 const shift=id>=588&&id<=598?[3.6,-2.6]:id>=1360&&id<=1370?[-2,2.28]:id>=1423&&id<=1426?[-4,-.55]:null;
 if(shift){
   assert(/^(Moss|Floret|Azalea|RiverRock|BenchFoot|Seat|Back)_/.test(name));
   return b.replace(/name="CFrame"><X>([^<]+)<\/X><Y>([^<]+)<\/Y><Z>([^<]+)<\/Z>/,
     (_,x,y,z)=>'name="CFrame">'+vec([+x+shift[0],+y,+z+shift[1]]));
 }
 if(shop.test(name)||bridge.test(name)||/^(FountainJet|Curb)_/.test(name)){
   const k=name.split('_')[0];cuts.set(k,(cuts.get(k)||0)+1);return '';
 }
 return b;
});
assert(cuts.has('Deck0') && cuts.has('ShopTile'));
const ink=0x243248,red=0x993634,gold=0xe6aa58,wood=0x58313a;
const routes=[];
function crossing(id,start,end,r1,r2){
 const a=angle(start,end),s=offset(start,a,r1),e=offset(end,a,-r2);
 const length=hypot(e[0]-s[0],e[2]-s[2]);
 const spans=Math.max(4,Math.round(length/7.8)),steps=spans*4;
 // West cliff peaks at Y 36.731. Raise the saddle at the bank and taper to the opposite shore.
 const rise=id===0?.71:0;
 const at=(t,z=0,h=0)=>offset(mix(s,e,t),a+PI/2,z,h+.16+rise*(1-t)+1.15*sin(PI*t));
 const label='Span'+id;
 // Level stone abutments terminate at the first board. Keep the centerline clear.
 for(const side of [0,1]){
   const sign=side?1:-1;
   const dist=side?r2:r1;
   const p=at(side);
   const len=dist-((side||id>=3)?6.4:0);
   const foot=offset(p,a,sign*len/2,-.23);
   if(id===0 && side===0){
     beam(label+'Landing',offset(p,a,-len,-rise-.23),offset(p,a,0,-.23),7.58,.46,0xb59e83,800,true,.05);
   }else piece(label+'Landing',foot,[len,.46,7.58],0xb59e83,800,true,a);
   piece(label+'Sill',offset(p,a,sign*.52,-.84),[1.04,1.22,8.12],ink,800,false,a);
   for(const z of [-3.4,3.4]){
     piece(label+'Shoe',at(side,z,-.64),[1.32,1.64,1.24],0x696175,800,false,a);
     beam(label+'Knee',at(side,z,-1.53),at(side+(side?-1:1)*.8/spans,z,-.64),.38,.46,wood,512,false);
   }
 }
 for(let i=0;i<steps;i++){
   const t=i/steps,u=(i+1)/steps;
   beam(label+'Board',at(t,0,-.17),at(u,0,-.17),7,.34,[0xb76e47,0xc78957,0xb97850,0xcd8c5c][i%4],528,false,-.024);
   if(i%4)continue;
   const v=(i+4)/steps;
   beam(label+'Floor',at(t,0,-.26),at(v,0,-.26),6.83,.52,wood,512,true,.075);
   for(const z of [-3.27,3.27]){
     beam(label+'Keel',at(t,z,-.5),at(v,z,-.5),.45,.48,wood,512,false,.03);
     for(const h of [1.05,2.57]) beam(label+'Rail',at(t,z,h),at(v,z,h),.25,.25,h>2?ink:red,512,true);
   }
 }
 for(let i=0;i<=spans;i++)for(const z of [-3.27,3.27]){
   const t=i/spans;
   piece(label+'Post',at(t,z,1.04),[.49,3.8,.49],red,512,true,a);
   piece(label+'Finial',at(t,z,2.99),[.62,.19,.62],gold,1088,false,a);
   if(!i||i===spans){
     piece(label+'Lantern',at(t,z,3.54),[.73,.91,.73],0xffc782,288,false,a);
     piece(label+'Hat',at(t,z,4.08),[1.12,.19,1.12],ink,512,false,a);
   }
 }
 routes.push([s,e,spans]);
}
for(const [deg,i] of [[-130,0],[-70,2]]){
 const p=offset(origin,deg*PI/180,55);
 crossing(i,p,islands[i],3.9,13.65);
}
for(let i=0;i<3;i++)crossing(i+3,islands[i],islands[i+1],[13.65,11.65,13.65][i],[11.65,13.65,10.95][i]);
// Gangway: replace the buried approach with a stone apron, taper to the ship's first exposed planks.
// Recess the underside of the two shore boards, leaving the approved walking plane untouched.
for (const id of [1928,1929]) {
 const at=xml.indexOf('name="Name">Plank_'+id+'<');
 assert(at>0);
 const end=xml.indexOf('</Properties>',at);
 const b=xml.slice(at,end);
 const size=b.replace(/(name="size"><X>[^<]+<\/X><Y>)0.4</,(_,prefix)=>prefix+'0.2<');
 assert.notEqual(b,size);
 xml=xml.slice(0,at)+size.replace(/(<Y>)([^<]+)/,(_,tag,y)=>tag+(Number(y)+.1))+xml.slice(end);
}
for(let i=0;i<8;i++){
 const t=i/7;
 piece('DockPath',[54.65+3.1*i,35.89+.08*t,-40.806],[3.09,.3,5.4+t*1.43],i%2?0xc6b8a9:0xbcb0a1,800,true);
}
piece('DockApron',[80.1,35.94,-40.806],[4.4,.44,7.54],0xb29a80,800,true);
piece('DockThreshold',[82.18,36.135,-40.806],[.24,.08,7.54],gold,1088,false);
for(const z of [-3.56,3.56])piece('DockSocket',[82.3,35.91,-40.806+z],[1.14,1.12,1.14],ink,800,false);
// Keep the spawn center and collision shape. Face the plaza instead of the gap between shops.
const spawnStart=xml.indexOf('name="Name">AAH_IntegratedSpawn<');
const spawnEnd=xml.indexOf('</Properties>',spawnStart);
assert(spawnStart>0 && spawnEnd>spawnStart);
const spawn=xml.slice(spawnStart,spawnEnd).replace(/<CoordinateFrame name="CFrame">[\s\S]*?<\/CoordinateFrame>/,cf=>
 cf.replace('<R00>1','<R00>0').replace('<R02>0','<R02>1').replace('<R20>0','<R20>-1').replace('<R22>1','<R22>0'));
assert(spawn.includes('<R20>-1</R20>'));
xml=xml.slice(0,spawnStart)+spawn+xml.slice(spawnEnd);
// Two shallow steps carry the landing from the plaza rim to the first dock stone.
piece('ArrivalWest',[47.2,36.03,-40.806],[3.6,.30,5.28],0x857a71,800,true,0,0,1,1);
piece('ArrivalEast',[51.05,35.95,-40.806],[4.1,.30,5.28],0x857a71,800,true,0,0,1,1);
const art=fs.readFileSync('src/art/E041Art.client.luau','utf8').replaceAll('\r\n','\n');
assert(!art.includes(']]>'));
const insert=(cls,body)=>{
 const pos=xml.indexOf('</Properties>',xml.indexOf('<Item class="'+cls+'"'))+13;
 assert(pos>13);xml=xml.slice(0,pos)+'\n'+body+xml.slice(pos);
};
insert('Workspace','<Item class="Model" referent="Span041"><Properties><string name="Name">E041Crossings</string><token name="ModelStreamingMode">2</token></Properties>'+added.join('\n')+'</Item>');
insert('StarterPlayerScripts',`<Item class="LocalScript" referent="E041Art"><Properties><string name="Name">E041Art</string><string name="Source"><![CDATA[${art}]]></string></Properties></Item>`);
assert.equal(xml.match(/<Item /g).length,xml.match(/<\/Item>/g).length);
fs.mkdirSync('temp',{recursive:true});
const project=JSON.parse(fs.readFileSync('default.project.json','utf8'));
project.tree.StarterPlayer.StarterPlayerScripts.E041Art={$path:'src/art/E041Art.client.luau'};
fs.writeFileSync('temp/E041.project.json',JSON.stringify(project,(key,value)=>key==='$path'?'../'+value:value,2));
fs.writeFileSync('temp/E041-revisada.rbxlx',xml);
console.log({added:added.length,cuts:Object.fromEntries(cuts),routes,sha:createHash('sha256').update(xml).digest('hex')});
