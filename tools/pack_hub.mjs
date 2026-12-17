import fs from 'node:fs';
const dir='assets/mesh-source/';
const data=fs.readdirSync(dir).filter(f=>f.endsWith('.obj')).map(f=>{
const obj=fs.readFileSync(dir+f,'utf8'),mtl=fs.readFileSync(dir+f.replace('.obj','.mtl'),'utf8');
return '{[=['+f.slice(0,-4)+']=],[=['+mtl+']=],[=['+obj+']=]}'
});
process.stdout.write('local sources={'+data.join(',')+'}\n'+fs.readFileSync('tools/integrate_hub.luau','utf8'))
