// The lip is on the north shore. All positions below are local to the spillway.
export function waterfall({part,pieces,vec}) {
  const origin=[17.76,36.24,-99.5];
  const at=(x,y,z)=>origin.map((v,i)=>v+[x,y,z][i]);
  function stone(x,y,z,w,h,d,a,color=0x596577) {
    part('SpringStone',at(x,y,z),[w,h,d],color,800,false,a,0,0);
  }
  // Low, overlapping banks continue into the cliff on both sides.
  stone(-2.9,-.28,5.1,3.6,2.8,4.7,.6);
  stone(.3,-.22,6.3,4.8,2.4,3.1,-.23,0x657683);
  stone(3.2,-.48,5,3.8,2.1,3.7,.3);
  for(const side of [-1,1]){
    stone(side*4.3,-.6,2.5,2.4,2.4,4,.3*side,0x727d85);
    stone(side*4.6,-1.25,-.7,3.8,4.15,5,-.38*side);
    stone(side*4.8,-3.3,-2.4,4.6,side<0?7.7:5.9,4.3,.54*side,0x485667);
    stone(side*4.5,-.1,3.8,1.4,1.2,2,.1,0x899090);
  }
  stone(5.3,-2.44,-3.28,3.7,3.77,4.15,.31,0x637888);
  stone(-3.55,-.62,-3.22,1.58,2.22,2.42,-.43,0x6b7781);
  stone(-5.4,-1.4,-2.9,3.4,4.1,4.9,.27,0x697988);
  stone(4.2,-.36,-1.6,2.9,1.8,3.5,.17,0x76838b);
  stone(3.7,-.22,1.3,1.8,1.4,2.1,.9,0x818f93);
  stone(-3.5,-.29,2.1,1.8,1.5,3.3,.4,0x809294);
  stone(-1.8,-.29,4.9,1.8,1.1,2.3,-.2,0x819194);
  part('SpringBasin',at(0,-.17,2.88),[8.7,.52,7.5],0x469eaf,256,false,0,0,0,.13);
  part('SpringLip',at(0,-.12,1.1),[7.7,.36,4.65],0x61b6c6,256,false,0,0,0,.18);
  const items=[];
  function item(type,id,properties,children=''){
    return '<Item class="'+type+'" referent="Falls'+id+'"><Properties><string name="Name">'+id+'</string>'+properties+'</Properties>'+children+'</Item>';
  }
  const prop=(type,k,v)=>'<'+type+' name="'+k+'">'+v+'</'+type+'>';
  const num=(k,v)=>prop('float',k,v);
  const texture='rbxasset://textures/particles/smoke_main.dds';
  function spray(id,rate,size,life,speed,alpha){
    return item('ParticleEmitter',id,
      prop('Content','TextureContent','<uri>'+texture+'</uri>')+
      prop('ColorSequence','Color','0 .78 .95 1 0 1 1 1 1 0 ')+
      prop('NumberSequence','Size','0 '+size*.38+' 0 1 '+size+' 0 ')+
      prop('NumberSequence','Transparency','0 1 0 .19 '+alpha+' 0 1 1 0 ')+
      prop('NumberRange','Lifetime',life*.7+' '+life)+prop('NumberRange','Speed',speed*.4+' '+speed)+
      prop('NumberRange','Rotation','0 360')+prop('NumberRange','RotSpeed','-22 22')+
      prop('Vector2','SpreadAngle','<X>34</X><Y>34</Y>')+
      num('Rate',rate)+num('LightEmission',0)+num('LightInfluence',.32));
  }
  function anchor(id,p,down,children=''){
    // Local X follows the tangent, local Y spans the width of the sheet.
    const r=down?[0,1,0,-1,0,0,0,0,1]:[0,1,0,0,0,-1,-1,0,0];
    const frame=vec(p)+r.map((v,i)=>'<R'+Math.floor(i/3)+i%3+'>'+v+'</R'+Math.floor(i/3)+i%3+'>').join('');
    items.push(item('Attachment',id,prop('CoordinateFrame','CFrame',frame),children));
  }
  function flow(id,x,z,endX,endZ,w,endW,bend,shade,fade,speed=0){
    anchor(id+'Source',[x,.082,z],false);
    anchor(id+'Cloud',[endX,-81,endZ],true);
    items.push(item('Beam',id,prop('Ref','Attachment0','Falls'+id+'Source')+
      prop('Ref','Attachment1','Falls'+id+'Cloud')+num('CurveSize0',bend)+num('CurveSize1',49)+
      num('Width0',w)+num('Width1',endW)+prop('int','Segments',48)+
      prop('ColorSequence','Color',shade)+prop('NumberSequence','Transparency',fade)+
      num('LightEmission',0)+num('LightInfluence',.34)+prop('bool','FaceCamera','false')+
      (speed?prop('Content','TextureContent','<uri>'+texture+'</uri>')+num('TextureSpeed',speed)+num('TextureLength',14):'')));
  }
  const blue='0 .32 .62 .68 0 .14 .28 .62 .77 0 .55 .54 .79 .91 0 1 .94 .98 1 0 ';
  const white='0 .93 1 1 0 1 .73 .93 1 0 ';
  // Short spring at the back of the basin. Its tail runs below the pool.
  stone(-1.55,.1,5.6,1.83,2.1,2.22,.22,0x667480);
  stone(1.65,.08,5.27,2.1,2.6,2.49,-.72,0x596874);
  anchor('Crevice',[0,.68,5.13],false);
  anchor('Eddy',[.21,-.12,3.84],true,spray('EddyFoam',5,2.2,.8,.72,.48));
  items.push(item('Beam','Wellspring',prop('Ref','Attachment0','FallsCrevice')+
    prop('Ref','Attachment1','FallsEddy')+num('CurveSize0',.97)+num('CurveSize1',.56)+
    num('Width0',1.41)+num('Width1',2.25)+prop('int','Segments',10)+
    prop('ColorSequence','Color',blue)+prop('NumberSequence','Transparency','0 .1 0 1 .27 0 ')));
  for(const [x,z,w] of [[-.54,3.87,1.25],[.42,3.66,1.6],[1.1,3.9,.74]]){
    part('SpringRipple',at(x,.097,z),[w,.145,.69],0xd2f6fa,256,false,.18*x,0,0,.32);
  }
  // Uneven clear-water crest between the pool and the steeper sheet.
  for(const [x,z,w] of [[-2.64,.13,1.24],[-2.28,.31,.58],[-1.69,.09,.41],[-.3,.28,.57],[1.47,.17,.66],[2.03,.31,.96],[2.52,.22,.64]]){
    part('Whitecap',at(x,.047,z),[w,.092,.35],0xc8f1f7,256,false,x*.13,0,0,.49);
  }
  flow('Cascade',0,1.3,1.5,-12,6.8,2.6,9.4,blue,'0 .22 0 .22 .41 0 .49 .77 0 .8 1 0 1 1 0 ');
  flow('Current',-.45,1.7,-.9,-13.4,6.7,12,10.5,white,'0 .59 0 .23 .72 0 .8 .92 0 1 1 0 ',.87);
  flow('Spindrift',.7,1.6,1.7,-14,7.4,14,10.9,white,'0 .36 0 .3 .57 0 .85 .83 0 1 1 0 ',1.18);
  flow('Undertow',.3,1.8,.9,-10.2,6.1,4.7,9.2,blue,'0 .43 0 .32 .68 0 .71 1 0 1 1 0 ');
  // Aerated edges and two layers of drifting spray soften the silhouette.
  flow('Crest',.12,.86,.85,-13,6.48,7.4,9.8,white,'0 1 0 .032 .43 0 .075 .71 0 .18 1 0 1 1 0 ',.65);
  flow('Drift',-2.1,1.3,-3.4,-14,4.1,9,10,white,'0 .38 0 .37 .46 0 .81 1 0 1 1 0 ',1.37);
  flow('Ripples',2.25,1.35,4.2,-12.8,3.6,7.7,9.9,white,'0 .39 0 .43 .58 0 .84 1 0 1 1 0 ',1.62);
  anchor('CloudBreak',[.3,-59,-11.5],false,spray('Haze',4,11,2.8,1.9,.76));
  anchor('Breakers',[-.2,-1.9,-2.33],false,spray('Droplets',7,4.3,1.1,1.6,.52));
  for(let i=0;i<3;i++)anchor('Lip'+i,[(i-1)*2.2,-.24,-1.02],false,spray('Foam'+i,6,3.24,1.12,.67,.34));
  anchor('Mist',[.6,-67,-11.8],false,spray('Vapour',5,15,3.5,2.6,.69));
  part('SpringFlow',origin,[.1,.1,.1],0,256,false,0,0,1,1);
  const root=pieces.pop();
  pieces.push(root.replace('</Properties></Item>','</Properties>'+items.join('')+'</Item>'));
}
