// Package the approved private assets. No uploads or network access.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const approved='backups/E041/E041-aprovada.rbxlx';
let xml=fs.readFileSync(fs.existsSync(approved)?approved:'AnimeAuctionHouse.rbxlx','utf8').replaceAll('\r\n','\n');
const meshes=JSON.parse(fs.readFileSync('scene/e041-meshes.json'));
assert.equal(new Set(meshes.map(m=>m.id)).size,25);
const vec=([x,y,z])=>`<X>${x}</X><Y>${y}</Y><Z>${z}</Z>`;
const content=meshes.map(({name,id,frame,size,material,shadow,transparency})=>{
 const rotation=frame.slice(3).map((v,i)=>{
  const k='R'+Math.floor(i/3)+i%3;
  return '<'+k+'>'+v+'</'+k+'>';
 }).join('');
 return `<Item class="MeshPart" referent="Gallery_${name}"><Properties>
<string name="Name">${name}</string>
<Content name="MeshContent"><uri>rbxassetid://${id}</uri></Content>
<CoordinateFrame name="CFrame">${vec(frame)}${rotation}</CoordinateFrame>
<Vector3 name="InitialSize">${vec(size)}</Vector3><Vector3 name="size">${vec(size)}</Vector3>
<token name="Material">${material}</token><Color3uint8 name="Color3uint8">4288914085</Color3uint8>
<float name="Transparency">${transparency}</float><bool name="CastShadow">${shadow}</bool>
<bool name="DoubleSided">true</bool><bool name="Anchored">true</bool>
<bool name="CanCollide">false</bool><bool name="CanTouch">false</bool><bool name="CanQuery">false</bool>
</Properties></Item>`;
}).join('\n');
const model='<Item class="Folder" referent="E041Meshes"><Properties><string name="Name">E041Meshes</string></Properties>\n'+content+'\n</Item>';
if(xml.includes('referent="E041Meshes"')){
 const a=xml.indexOf('<Item class="Folder" referent="E041Meshes"');
 const b=xml.indexOf('</Item>\n</Item>',a);
 assert(a>0 && b>a);
 xml=xml.slice(0,a)+model+xml.slice(b+15);
}else{
 assert.equal(createHash('sha256').update(xml).digest('hex'),'a28b25814df6a3c184470435c26f11dc0fd1737a8322da641eb750f736cc3e42');
 const at=xml.indexOf('</Properties>',xml.indexOf('<Item class="ReplicatedStorage"'))+13;
 assert(at>13);
 xml=xml.slice(0,at)+'\n'+model+xml.slice(at);
}
const src=fs.readFileSync('src/client/E041Gallery.client.luau','utf8').replaceAll('\r\n','\n');
assert(!src.includes(']]>'));
xml=xml.replace(/(<Item class="LocalScript" referent="E041Art">[\s\S]*?<\!\[CDATA\[)[\s\S]*?\]\]>/,(_,head)=>head+src+']]>');
assert(xml.includes(src));
assert.equal(xml.match(/<Content name="MeshContent"><uri>rbxassetid:\/\/\d+<\/uri>/g).length,41);
assert.equal(xml.match(/<Item /g).length,xml.match(/<\/Item>/g).length);
fs.mkdirSync('temp',{recursive:true});
fs.writeFileSync('temp/E041-persistente.rbxlx',xml);
console.log(createHash('sha256').update(xml).digest('hex'));
