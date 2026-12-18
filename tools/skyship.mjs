// Tsuruhime: ship coordinates in studs, -Z toward the beak, +Y up.
// Build ruled surfaces from triangles so the place is self-contained in Edit and Play.
import assert from 'node:assert/strict';
const {sin,cos,PI,hypot}=Math;
const add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]);
const mul=(a,n)=>a.map(v=>v*n), dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const len=a=>hypot(...a), unit=a=>mul(a,1/len(a)), mid=(a,b)=>mul(add(a,b),.5);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1], axes=[X,Y,Z];
const turn=a=>[[cos(a),0,-sin(a)],Y,[sin(a),0,cos(a)]];
const transform=(basis,v)=>basis.reduce((p,u,i)=>add(p,mul(u,v[i])),[0,0,0]);
const basis=turn(PI/15),origin=[158.5125,48,-30.806];
export const world=p=>add(origin,transform(basis,p));
const local=p=>basis.map(u=>dot(sub(p,origin),u));
const round=n=>+n.toFixed(6);
const vector=([x,y,z])=>'<X>'+round(x)+'</X><Y>'+round(y)+'</Y><Z>'+round(z)+'</Z>';
const wood=512, planks=528, metal=1088, fabric=1312, smooth=272;
const oak=0x965231, cedar=0xb87243, teak=0xc78a54, dark=0x472631, shadow=0x281f30;
const jade=0x106164, pine=0x103843, gold=0xe6a24c, light=0xffd57a, rope=0xc29a68;
const red=0xb33438, paper=0xffe4b4, iron=0x263042, glass=0xffbf61;
const sides=[-1,1];
export function skyship(){
  let count=0,solid=0,group;
  const groups=new Map();
  function section(name){
    group=[];groups.set(name,group);
  }
  function piece(name,p,d,c,m=wood,hit=false,frame=axes,shape=1,alpha=0){
    assert(d.every(x=>x>.001&&Number.isFinite(x))&&p.every(Number.isFinite),name);
    assert(Math.abs(dot(cross(frame[0],frame[1]),frame[2])-1)<.0001,name);
    const id='Crane'+(++count), rot=frame.map(v=>transform(basis,v));
    const cf=vector(world(p))+axes.map((_,i)=>rot.map((v,j)=>'<R'+i+j+'>'+round(v[i])+'</R'+i+j+'>').join('')).join('');
    const kind=shape===3?'WedgePart':'Part';
    if(hit)solid++;
    const mesh=shape===0?'<Item class="SpecialMesh" referent="'+id+'M"><Properties><token name="MeshType">3</token></Properties></Item>':'';
    group.push(`<Item class="${kind}" referent="${id}"><Properties>
<string name="Name">${name}_${count}</string>
<CoordinateFrame name="CFrame">${cf}</CoordinateFrame><Vector3 name="size">${vector(d)}</Vector3>
<Color3uint8 name="Color3uint8">${c}</Color3uint8><token name="Material">${m}</token>
${shape===3?'':'<token name="shape">'+shape+'</token>'}<token name="TopSurface">0</token><token name="BottomSurface">0</token>
<bool name="Anchored">true</bool><bool name="CanCollide">${hit}</bool><bool name="CanQuery">${hit}</bool><bool name="CanTouch">false</bool>
<bool name="CastShadow">${alpha===0&&m!==288}</bool><float name="Transparency">${alpha}</float></Properties>${mesh}</Item>`);
  }
  const box=(n,p,d,c,m=wood,h=false,a=0)=>piece(n,p,d,c,m,h,turn(a));
  const oval=(n,p,d,c,m=smooth,frame=axes)=>piece(n,p,d,c,m,false,frame,0);
  function along(x){
    const z=unit(cross(x,Math.abs(x[1])>.995?Z:Y));
    return [x,cross(z,x),z];
  }
  function beam(n,a,b,w,h,c,m=wood,hit=false,shape=1,alpha=0){
    const delta=sub(b,a);
    piece(n,mid(a,b),[len(delta)+.035,h,w],c,m,hit,along(unit(delta)),shape,alpha);
  }
  const rod=(n,a,b,d,c,m=wood,h=false)=>beam(n,a,b,d,d,c,m,h,2);
  // Project onto the longest edge. Both perpendicular feet fall inside it.
  function tri(n,a,b,c,color,mat,thick=.12,hit=false){
    const ab=len(sub(a,b)),bc=len(sub(b,c)),ca=len(sub(c,a));
    if(ab>=bc&&ab>=ca)[a,b,c]=[c,a,b];
    else if(ca>=bc)[a,b,c]=[b,c,a];
    const u=unit(sub(c,b)),foot=add(b,mul(u,dot(sub(a,b),u)));
    const height=len(sub(a,foot));
    if(height<.005)return;
    const y=unit(sub(a,foot));
    for(const end of [b,c]){
      const w=len(sub(foot,end)); if(w<.005)continue;
      const z=unit(sub(foot,end));
      piece(n,mid(a,end),[thick,height,w],color,mat,hit,[cross(y,z),y,z],3);
    }
  }
  function quad(n,a,b,c,d,...opts){
    // Collapse rectangular panels to a single solid instead of four wedges.
    if(len(sub(mid(a,c),mid(b,d)))<.00001 && Math.abs(dot(sub(b,a),sub(d,a)))<.00001){
      const x=unit(sub(b,a)),y=unit(sub(d,a));
      piece(n,mid(a,c),[len(sub(b,a)),len(sub(d,a)),opts[2]],opts[0],opts[1],false,[x,y,cross(x,y)]);
    }else{
      tri(n,a,b,c,...opts);tri(n,a,c,d,...opts);
    }
  }
  function lamp(p){
    const at=y=>add(p,[0,y,0]);
    rod('LanternFoot',at(-.7),at(-.41),.84,iron,metal);
    oval('RicePaper',p,[.94,1.32,.94],glass,288);
    rod('LanternCap',at(.41),at(.69),1,iron,metal);
    rod('Finial',at(.68),at(.88),.32,gold,metal);
  }
  section('Hull');
  const sections=[[-32,.32],[-28,5],[-23,8.2],[-17,10.2],[-11,11.5],[3,11.5],[13,11.5],[19,10.8],[26,9],[29,7.5]];
  function width(z){
    const i=sections.findIndex(([v])=>v>=z);
    if(i<1)return i===0?.32:7.5;
    const [a,x]=sections[i-1],[b,y]=sections[i];
    return x+(y-x)*(z-a)/(b-a);
  }
  const levels=[[0,1],[-2.1,1.015],[-6,.935],[-9,.73],[-12,.37],[-13.1,0]];
  function hull(side,i,k){
    const [z,w]=sections[i],[y,r]=levels[k],end=Math.max(0,(Math.abs(z)-18)/14);
    return [side*w*r,y*(1-.43*end**2),z*(1+.009*y)];
  }
  for(const s of sides){
    for(let i=1;i<sections.length;i++){
      const p=k=>hull(s,i-1,k),q=k=>hull(s,i,k);
      for(let k=0;k<levels.length-1;k++){
        quad('Strake',p(k),q(k),q(k+1),p(k+1),[jade,0x87432e,0x713629,0x592f29,dark][k],k?wood:smooth,.23);
        if(k!==3)beam('Wale',p(k),q(k),k===0?.52:.36,k===1?.42:.28,k===1||k===0?gold:k===2?pine:oak);
      }
      if(i<sections.length-1)for(let k=1;k<4;k++)beam('Frame',q(k),q(k+1),.41,.42,dark);
    }
  }
  for(const i of [0,sections.length-1]){
    for(let k=0;k<levels.length-1;k++){
      const p=(s,j)=>hull(s,i,j);
      if(k===4)tri('Transom',p(-1,k),p(1,k),p(1,k+1),oak,wood,.32);
      else quad('Transom',p(-1,k),p(1,k),p(1,k+1),p(-1,k+1),k?oak:jade,wood,.32);
    }
    for(let k=0;k<5;k++)beam('Stem',mid(hull(-1,i,k),hull(1,i,k)),mid(hull(-1,i,k+1),hull(1,i,k+1)),.74,.82,gold);
  }
  for(let i=1;i<sections.length;i++)beam('Keel',hull(1,i-1,5),hull(1,i,5),.94,1,dark);
  // Deck perimeter with a true stairwell and a raised forecastle.
  section('MainDeck');
  function floor(n,x1,x2,z1,z2,y,c=teak){
    box(n,[(x1+x2)/2,y-.24,(z1+z2)/2],[x2-x1,.48,z2-z1],c,planks,true);
  }
  floor('Deck',-11.5,3,-11,3,0);
  floor('Deck',8,11.5,-11,3,0);
  floor('Deck',-11.5,11.5,3,13,0);
  for(const [z0,z1] of [[-32,-28],[-28,-23],[-23,-17],[-17,-11],[13,19],[19,26],[26,29]]){
    const a=width(z0),b=width(z1),w=Math.min(a,b),y=z1<=-23?3:0;
    floor('Deck',-w,w,z0,z1,y);
    for(const s of sides){
      tri('DeckEdge',[s*a,y-.24,z0],[s*b,y-.24,z1],[s*w,y-.24,a>b?z0:z1],teak,planks,.48,true);
      if(y>0){
        beam('Bow', [s*a,1.45,z0],[s*b,1.45,z1],.38,3,jade);
        beam('BowTrim',[s*a,2.95,z0],[s*b,2.95,z1],.49,.31,gold);
      }
    }
  }
  box('ForeBulkhead',[0,1.35,-23],[16.4,3,.37],oak,planks,true);
  box('Nose',[0,1.5,-32],[.75,3,.66],gold);
  function stairs(n,x,z0,z1,y0,y1,w,steps){
    const rise=(y1-y0)/steps,run=(z1-z0)/steps;
    for(let j=0;j<steps;j++)box(n,[x,y0+rise*(j+1)-.18,z0+run*(j+.5)],[w,.36,Math.abs(run)+.06],j%2?cedar:teak,wood);
    beam('Ramp',[x,y0-.28,z0],[x,y1-.28,z1],w,.5,oak,wood,true,1,1);
    for(const s of sides){
      const p=(t,h)=>[x+s*(w/2-.12),y0+(y1-y0)*t+h,z0+(z1-z0)*t];
      beam('Stringer',p(0,-.3),p(1,-.3),.35,.64,dark);
      beam('Handrail',p(0,2.72),p(1,2.72),.28,.27,gold,wood,true);
      for(const t of [0,.5,1])beam('Stanchion',p(t,-.45),p(t,2.78),.27,.27,pine,wood,true);
    }
  }
  stairs('ForeStair',0,-18,-23,0,3,5.8,6);
  stairs('HoldStair',5.5,-11,3,0,-8,5,14);
  stairs('PoopStair',-8.45,1.2,15,0,9,4.65,16);
  for(const x of [3,8]){
    box('HatchCoaming',[x,.17,-4],[.22,.42,14],dark);
    box('HatchRail',[x,2.6,-4],[.22,.25,14],oak,wood,true);
    for(const z of [-10.9,-6,-1,3])box('HatchPost',[x,1.3,z],[.24,2.7,.24],pine,wood,true);
  }
  box('HatchEnd',[5.5,1.25,3.1],[5,.24,.3],pine,wood,true);
  box('HatchEnd',[5.5,2.6,3.1],[5,.24,.3],gold,wood,true);

  section('Rails');
  function rail(a,b,lantern=false,battery=false){
    const up=(p,y)=>add(p,[0,y,0]);
    const n=battery?1:Math.ceil(len(sub(b,a))/4.5);
    for(let j=0;j<n;j++){
      const p=add(a,mul(sub(b,a),j/n));
      box('Baluster',up(p,1.38),[.35,2.9,.35],dark,wood,true);
    }
    for(const y of battery?[2.87]:[1.1,2.68])beam('Rail',up(a,y),up(b,y),.34,.29,y>2?cedar:pine,wood,true);
    if(lantern)lamp(up(a,3.49));
  }
  for(const s of sides){
    for(const [za,zb] of [[-32,-28],[-28,-23],[-23,-17],[-17,-11],[-11,-9],[-1,3],[3,13],[13,19],[19,26],[26,29]]){
      const y=zb<=-23?3:0;
      if(za===3){
        const breaks=s<0?[3,6.15,9.46,13]:[3,4.34,7.05,8.93,11.67,13];
        for(let j=1;j<breaks.length;j++)rail([s*11.5,y,breaks[j-1]],[s*11.5,y,breaks[j]],j===1,j%2===0);
      }else rail([s*width(za),y,za],[s*width(zb),y,zb],[-28,-17,19].includes(za),za===-17);
    }
    if(s===1){
      rail([11.5,0,-9],[11.5,0,-6.5]);
      rail([11.5,0,-6.5],[11.5,0,-3.5],false,true);
      rail([11.5,0,-3.5],[11.5,0,-1]);
    }
    rail([s*2.9,3,-23],[s*8.2,3,-23]);
    box('BorderPost',[s*8.2,4.4,-23],[.4,2.88,.4],dark);
  }
  rail([-7.5,0,29],[7.5,0,29]);
  function barrel(x,y,z){
    const p=h=>[x,y+h,z];
    rod('Cask',p(0),p(2.65),2.18,oak,wood,true);
    for(const h of [.27,2.38])rod('Hoop',p(h-.1),p(h+.1),2.27,iron,metal);
    rod('Lid',p(2.62),p(2.69),1.96,cedar);
  }
  function crate(x,y,z){
    box('Crate',[x,y+1.26,z],[2.55,2.52,2.55],oak,planks,true);
    for(const sign of sides){
      beam('CrateBrace',[x-1.17,y+.14,z+1.29*sign],[x+1.17,y+2.38,z+1.29*sign],.13,.29,teak);
      box('CrateBand',[x+sign*1.1,y+1.26,z],[.21,2.62,2.69],dark);
    }
  }
  section('Hold');
  floor('HoldFloor',-8.35,8.35,-17,20,-8,cedar);
  for(const s of sides){
    box('InnerHull',[s*8.48,-4.1,1.5],[.3,7.85,37],oak,planks,true);
    for(const z of [-16,-9,-2,5,12,19]){
      box('Rib',[s*8.13,-4.1,z],[.46,7.9,.55],dark);
      if(z!==-9&&z!==-2)box('Joist',[0,-.65,z],[16.4,.54,.52],dark);
    }
    box('HoldEnd',[0,-4,s<0?-17:20],[16.88,8,.4],oak,planks,true);
    for(const z of [-12,1,14]){
      lamp([s*7.51,-3.2,z]);
      beam('Bracket',[s*8.38,-3.86,z],[s*7.5,-3.86,z],.26,.23,iron);
    }
    for(const z of [-14,-6,3,11,17]){
      const p=(x,y)=>[s*x,y,z];
      const w=width(z)*.98;
      rod('Scuttle',p(w-.42,-4.08),p(w+.3,-4.08),1.88,gold,metal);
      rod('ScuttleGlass',p(w+.29,-4.08),p(w+.37,-4.08),1.46,glass,288);
      rod('PortLight',p(8.35,-4.15),p(8.17,-4.15),1.53,glass,288);
    }
  }
  for(const z of [-12,-9,9,12,16])barrel(-5.8,-8,z);
  for(const [x,z] of [[-3,-12],[-5,-4],[-5,-1],[5,13],[5,16],[2,16]])crate(x,-8,z);
  crate(5,-5.48,16);
  section('CaptainsCabin');
  // Enclosed chart room, with a clear central door and an open gallery aft.
  for(const x of [-5.5,6.8]){
    box('CabinWall',[x,4.35,19.8],[.46,8.7,12.3],jade,planks,true);
    for(const z of [13.7,17.6,21.8,25.9]){
      box('Pillar',[x,4.36,z],[.72,8.8,.68],dark);
      box('Capital',[x,8.1,z],[.91,.62,.86],gold);
    }
    for(const z of [15.75,19.7,23.8]){
      box('Lattice',[x,4.58,z],[.58,3.6,2.75],gold);
      box('CabinGlass',[x,4.58,z],[.62,3.17,2.34],glass,288);
      box('Divider',[x,4.58,z],[.66,3.25,.17],dark);
    }
  }
  for(const [x,w] of [[-4.12,2.8],[4.9,3.9]])box('DoorSide',[x,4.25,13.78],[w,8.5,.45],jade,planks,true);
  box('Lintel',[.63,7.83,13.76],[12.59,1.52,.6],dark,wood,true);
  for(const x of [-2.73,2.97]){
    box('DoorPost',[x,3.56,13.62],[.36,7.24,.65],gold,wood,true);
    lamp([x*1.48,5.6,13.2]);
  }
  // Recessed port light and a brass surround above the doorway.
  rod('DoorSeal',[.25,7.86,13.1],[.25,7.86,13.52],1.38,gold,metal);
  rod('DoorSealFace',[.25,7.86,13.01],[.25,7.86,13.12],1.06,red);
  box('SternWall',[.66,4.25,25.91],[12.8,8.5,.46],pine,planks,true);
  for(let j=-2;j<=2;j++){
    const x=.65+j*2.28;
    box('TransomGold',[x,4.66,25.91],[2.11,4.61,.58],gold);
    box('AmberPane',[x,4.66,25.91],[1.76,4.21,.62],glass,288);
    box('Mullion',[x,4.66,25.91],[1.81,.18,.68],dark);
  }
  floor('Quarterdeck',-10.78,9.25,14.77,19.1,9);
  floor('Quarterdeck',-7.65,8.38,19.1,26.85,9);
  floor('Eaves',-6.05,8.38,12.8,14.77,9);
  for(const [x,z] of [[-9.99,18.4],[8.8,18.4],[8.03,13.2],[-7.22,25.8],[7.94,25.8]]){
    box('Knee',[x,4.25,z],[.52,8.62,.52],dark,wood,true);
    box('KneeGold',[x,7.89,z],[.74,.62,.74],gold);
  }
  const edge=[[-10.78,14.77],[-10.78,19.1],[-7.65,19.1],[-7.65,26.85],[8.38,26.85],[8.38,19.1],[9.25,19.1],[9.25,14.77],[8.38,14.77],[8.38,12.8],[-6.05,12.8],[-6.05,14.77]];
  for(let i=1;i<edge.length;i++){
    const [a,b]=edge[i-1],[c,d]=edge[i];
    rail([a,9,b],[c,9,d],[1,4,5,10].includes(i));
    beam('Fascia',[a,8.55,b],[c,8.55,d],.55,1,red);
    beam('Gilt',[a,9,b],[c,9,d],.59,.14,gold);
  }
  box('Rug',[.55,.041,18.7],[6,.07,7.5],red,fabric);
  for(const x of [-2.21,3.31])box('Embroidery',[x,.083,18.7],[.1,.018,7.34],gold,smooth);
  box('Desk',[.55,2.45,22.3],[6.8,.34,2.67],dark,wood,true);
  for(const x of [-2.2,3.3])box('DeskLeg',[x,1.16,22.3],[.49,2.42,2.36],oak,wood,true);
  box('Chart',[.35,2.629,22.24],[3.57,.05,2.04],paper,smooth,false,.12);
  for(let i=0;i<5;i++)oval('Ink',[i*.54-.73,2.656,22.25+.44*sin(i*1.72)],[.4,.03,.3],jade);
  lamp([-2.2,3.33,22.3]);
  for(const s of sides){
    const x=.57+s*4.94;
    box('Bookcase',[x,3.03,19.11],[1.3,6.18,4.2],dark,wood,true);
    for(let k=0;k<3;k++)for(let j=0;j<5;j++){
      const ht=1.14+.45*sin(j*2+k);
      box('Book',[x-s*.5,1.02+1.71*k+ht/2,17.71+.65*j],[.72,ht,.51],[red,jade,cedar,gold,pine][(j+k)%5]);
    }
  }
  // Brass compass rose inlaid at the entrance.
  rod('Compass',[.55,.055,18.48],[.55,.115,18.48],3.76,gold,metal);
  rod('Dial',[.55,.11,18.48],[.55,.127,18.48],3.47,pine);
  for(let i=0;i<8;i++){
    const point=(a,r)=>[.55+r*sin(a),.14,18.48-r*cos(a)],a=i*PI/4;
    tri('Star',point(a-.45,.55),point(a+.45,.55),point(a,i%2?1.14:1.65),i?light:red,smooth,.049);
  }
  // Eight-spoke wheel and binnacle.
  box('Binnacle',[0,10.38,17.28],[1.33,2.86,1.52],oak,wood,true);
  rod('Axle',[0,11.64,16.82],[0,11.64,18.58],.76,gold,metal);
  const wheel=(i,r)=>[r*cos(i*PI/4),11.64+r*sin(i*PI/4),18.29];
  for(let i=0;i<8;i++){
    rod('Spoke',wheel(i,0),wheel(i,2.24),.19,oak);
    rod('Handle',wheel(i,1.93),wheel(i,2.3),.25,gold);
    beam('Rim',wheel(i,1.63),wheel(i+1,1.63),.31,.32,dark);
  }
  section('Battery');
  for(const s of sides){
    for(const z of (s<0?[-14,7.8]:[-14,-5,5.7,10.3])){
      const x=width(z),p=(d,y)=>[s*(x+d),y,z];
      box('Carriage',p(-1.34,.85),[3.2,1.45,2.42],red,wood,true);
      rod('Gun',p(-2.86,1.89),p(1.83,2.25),1.13,iron,metal);
      for(const d of [-2.45,1.42])rod('GunBand',p(d,2.1+d*.077),p(d+.26,2.12+d*.077),1.31,gold,metal);
      rod('Bore',p(1.84,2.25),p(1.9,2.25),.82,shadow,smooth);
      for(const j of sides)rod('Roller',add(p(-1.65,.7),[0,0,j]),add(p(-1.65,.7),[0,0,j*1.41]),1.38,dark);
    }
  }
  for(const [x,z] of [[-4,9],[-4,6.25],[5,10],[-6,-10]])barrel(x,0,z);
  for(const [x,z] of [[-6,-14],[4,6.5],[4.7,-16]])crate(x,0,z);

  section('Rigging');
  function pennant(p,L){
    const point=(i,h)=>add(p,[.8*sin(i*1.77),h+.39*sin(i*1.25),i*L/4]);
    for(let i=0;i<4;i++){
      const h=2.11-i*.34;
      quad('Pennant',point(i,0),point(i+1,0),point(i+1,-h+.25),point(i,-h),red,smooth,.09);
      rod('BannerEdge',point(i,0),point(i+1,0),.095,gold);
    }
    oval('FlagFinial',p,[.62,.64,.62],light);
  }
  function mast(z,H,spread){
    rod('Mast',[0,-8,z],[0,H,z],1.13,oak,wood,true);
    for(const y of [.4,1.19,10,H-2,H-7])rod('Collar',[0,y-.21,z],[0,y+.21,z],1.32,gold,metal);
    rod('Boot',[0,0,z],[0,1,z],1.88,pine,metal,true);
    for(const s of sides){
      const start=[0,H-5,z];
      for(const k of [-1,1]){
        const anchor=[s*(width(z+k*spread)-.22),1.22,z+k*spread];
        if(s>0)rod('Shroud',start,anchor,.125,rope);
        else {
          // Route the port stays outside the canvas and clear of the sun.
          const clew=add([0,z>0?27:26.3,z],transform(turn(z>0?.83:.79),[-(z>0?14.6:10.48)*1.07,0,-.62]));
          rod('Shroud',clew,anchor,.125,rope);
        }
        rod('Belay',[anchor[0],0,anchor[2]],anchor,.33,dark);
      }
    }
    pennant([0,H,z],z>0?10:7);
  }
  mast(3,40,4);mast(-15,31,3);
  rod('Stay',[0,39,3],[0,30,-15],.16,rope);
  for(const s of sides)rod('Backstay',[0,37,3],[s*7.61,11.65,26.85],.13,rope);
  // The ladders share their endpoints with the standing rigging.
  for(let j=0;j<11;j++){
    const t=.15+j*.057;
    const end=k=>[(width(3+k*4)-.22)*(1-t),1.22+t*(35-1.22),3+k*4*(1-t)];
    rod('Ratline',end(-1),end(1),.09,rope);
  }
  section('Sails');
  // Parametric wind pockets. The eased belly returns to both yards and lifts the clews.
  function sail(z,top,drop,span,twist,color,crest){
    const [u,,v]=turn(twist);
    const at=(x,t,extra=0)=>add([0,top-drop*t+.82*x*x*t,z],
      add(mul(u,x*span*(1-.18*t+.07*sin(PI*t))),mul(v,-.62-3.82*sin(t*PI)*(1-.4*x*x)-extra)));
    const steps=[0,.18,.44,.65,.86,1];
    const xs=[-1,-.56,0,.56,1];
    for(let i=1;i<steps.length;i++){
      const a=steps[i-1],b=steps[i];
      for(let j=1;j<xs.length;j++){
        const x=xs[j-1],y=xs[j];
        quad('Canvas',at(x,a),at(y,a),at(y,b),at(x,b),color,smooth,.115);
        if(j>1)rod('Seam',at(x,a,.061),at(x,b,.061),.069,color===paper?0xc89361:0x369189);
      }
      for(const s of sides){
        rod('BoltRope',at(s,a),at(s,b),.195,rope);
        const hem=x=>at(s*.94,x,.055);
        rod('Piping',hem(a),hem(b),.235,color===paper?red:gold);
      }
    }
    for(const t of [0,1]){
      const y=t===1?'Foot':'Yard';
      for(const s of sides){
        rod(y,at(0,t),at(1.09*s,t),t?.31:.52,dark);
        rod('YardTip',at(1.03*s,t),at(1.11*s,t),t?.38:.61,gold,metal);
        if(!t)rod('Lift',at(s*.96,t),[0,top+3.7,z],.105,rope);
        if(s<0)rod('Parrel',[0,top-drop*t,z],at(0,t),.55,iron);
      }
    }
    if(crest){
      // A sun cradled by gold wings. Follow the actual faceted canvas at each motif point.
      const sample=(x,t)=>{
        const i=steps.findIndex(h=>h>=t),j=xs.findIndex(h=>h>=x);
        const a=steps[i-1],b=steps[i],l=xs[j-1],r=xs[j];
        const f=(x-l)/(r-l),g=(t-a)/(b-a);
        const A=at(l,a),B=at(r,a),C=at(r,b),D=at(l,b);
        return add(add(mul(A,1-Math.max(f,g)),mul(C,Math.min(f,g))),add(mul(f>g?B:D,Math.abs(f-g)),mul(v,-.104)));
      };
      const center=sample(0,.44);
      for(let i=0;i<12;i++){
        const sun=j=>sample(.192*cos(j*PI/6),.44+.15*sin(j*PI/6));
        tri('SolarDisk',center,sun(i),sun(i+1),light,smooth,.16);
        const reverse=p=>add(p,mul(v,.23));
        tri('SunReverse',reverse(center),reverse(sun(i)),reverse(sun(i+1)),gold,smooth,.17);
      }
      for(const s of sides){
        const pts=[[0,.8],[.34,.6],[.56,.36],[.47,.61],[.66,.52],[.51,.69],[.23,.74]];
        for(let i=1;i<pts.length;i++){
          const A=pts[i-1],B=pts[i],at=f=>sample(s*(A[0]+(B[0]-A[0])*f),A[1]+(B[1]-A[1])*f);
          const steps=Math.ceil(len(sub(at(0),at(1)))/1.48);
          for(let k=0;k<steps;k++)rod('WingMark',at(k/steps),at((k+1)/steps),.39,gold,smooth);
        }
      }
    }
    for(const s of sides){
      const end=at(s,1);
      if(drop>10)rod('Sheet',end,[s*width(z+2),2.6,z+2],.13,rope);
    }
  }
  sail(3,27,16,14.6,.83,jade,true);
  sail(3,36,7.7,10.55,.83,paper,false);
  sail(-15,26.3,14.1,10.48,.79,paper,false);
  section('Heraldry');
  for(const s of sides){
    // The outer rail sweeps down into layered lacquered wing panels.
    for(const [z0,z1] of [[-28,-23],[-23,-17],[13,19],[19,26]]){
      const a=[s*(width(z0)+.18),-.4,z0],b=[s*(width(z1)+.18),-.4,z1];
      const tip=add(mid(a,b),[s*.1,-1.12,0]);
      beam('Chevron',a,tip,.22,.21,gold,metal);
      beam('Chevron',tip,b,.22,.21,gold,metal);
      rod('Stud',add(tip,[-s*.62,.59,0]),add(tip,[s*.15,.59,0]),.51,light,metal);
    }
    for(let j=0;j<3;j++){
      const p=[s*(2+j*1.42),-2.5,28.37];
      beam('Tail',p,add(p,[s*1.2,-1.3,-.33]),.29,.36,gold);
    }
    box('SternStandard',[s*6.47,4.12,26.25],[.95,7.6,.32],red);
    box('StandardTrim',[s*6.47,.54,26.28],[1.06,.35,.41],gold);
  }
  rod('SternMedallion',[0,-3.73,27.6],[0,-3.73,28.48],3.85,gold,metal);
  rod('SternEnamel',[0,-3.73,28.46],[0,-3.73,28.57],3.37,jade);
  rod('SternSun',[0,-3.73,28.54],[0,-3.73,28.62],2.02,light);
  section('Crane');
  // Carved crane, with long neck, lacquered crown and layered flight feathers.
  rod('Bowsprit',[0,3,-25],[0,6.12,-34.98],.72,gold);
  for(const s of sides)rod('JibStay',[0,30,-15],[s*4.93,5.61,-28],.135,rope);
  beam('SternKnee',[0,-4.4,-30.6],[0,3,-34],1.16,1.24,gold);
  oval('Breast',[0,3.4,-33.05],[3.38,4.55,4.83],paper);
  const neck=[[0,3,-33.8],[0,5.5,-35],[0,7.8,-34.5],[0,9.3,-35.7]];
  for(let i=1;i<neck.length;i++){
    rod('Neck',neck[i-1],neck[i],1.51,paper,smooth);
    oval('Joint',neck[i],[1.52,1.52,1.52],paper);
  }
  oval('Head',[0,9.34,-36.17],[2.42,2.19,3.17],paper);
  oval('Crown',[0,10.22,-36.1],[1.68,.69,2.06],red);
  tri('Beak',[0,9.78,-37],[0,9,-37],[0,8.83,-41.8],gold,metal,.75);
  for(const s of sides){
    oval('Eye',[s*1.05,9.52,-36.75],[.29,.53,.57],shadow);
    oval('Glint',[s*1.18,9.6,-36.82],[.07,.155,.155],light);
    beam('WingRoot',[s*.8,3.9,-33],[s*6.6,6.34,-30],1.33,.96,gold);
    for(let k=0;k<5;k++){
      const base=[s*(1.2+.7*k),3.22+.28*k,-32.7+.3*k];
      const tip=[s*(10.9-.95*k),10.75-1.36*k,-28+k*.68];
      tri('Feather',base,add(base,[s*1.24,1.93,0]),tip,k%2?gold:light,metal,.52);
      rod('Quill',base,tip,.18,k%2?light:gold,metal);
    }
  }
  section('Landing');
  // Shallow fan of stepping stones to the existing plaza, between shop and lookout.
  for(let i=0;i<10;i++){
    const p=local([56.8+2.58*i,35.96,-40.806+1.08*sin(i*PI/9)]);
    piece('Flagstone',p,[2.49,.34,4.23],i%2?0xbcb0a1:0xc6b8a9,800,true,turn(-PI/15-.128*cos(i*PI/9)));
  }
  section('Gangway');
  const start=local([82.3,36.16,-40.806]),end=[-11.2,0,-5];
  const span=8;
  function path(t,side=0,h=0){
    const center=add(start,mul(sub(end,start),t));
    const curve=sin(PI*t);
    return add(center,localOffset(0,h-2*curve,side-2.2*curve));
  }
  function localOffset(x,y,z){return basis.map(u=>dot([x,y,z],u))}
  for(let i=0;i<span;i++){
    const a=i/span,b=(i+1)/span;
    beam('WalkSurface',path(a,0,-.28),path(b,0,-.28),7.31,.59,oak,wood,true,1,1);
    for(let j=0;j<4;j++){
      const t=a+j/32;
      beam('Plank',path(t,0,-.2),path(t+1/32,0,-.2),7.54,.4,j%2?cedar:teak,planks);
    }
    for(const s of sides){
      const p=(t,h)=>path(t,3.56*s,h);
      beam('Truss',p(a,-.49),p(b,-.49),.54,.68,pine);
      for(const h of [1.15,2.8]){
        const m=p((a+b)/2,h-.31);
        rod('Hawser',p(a,h),m,.21,rope,wood,true);
        rod('Hawser',m,p(b,h),.21,rope,wood,true);
      }
      for(const t of i===span-1?[a,b]:[a]){
        box('DockPost',p(t,1.09),[.54,4.08,.54],dark,wood,true);
        box('DockRing',p(t,2.8),[.64,.4,.64],gold,metal);
        if(Math.round(t*span)%2===0)lamp(p(t,3.81));
      }
    }
  }
  // Flare out to the intact perimeter guards.
  for(const s of sides){
    const a=local([91.23,36.7,-40.806+s*5.94]);
    const b=path(.14,3.56*s,.5);
    beam('DockReturn',a,b,.38,3.65,pine,wood,true);
  }
  const xml=[...groups].map(([name,items])=>'<Item class="Model" referent="Crane'+name+'"><Properties><string name="Name">'+name+'</string></Properties>\n'+items.join('\n')+'\n</Item>').join('\n');
  console.log('E03',count,'parts,',solid,'colliders');
  return xml;
}
