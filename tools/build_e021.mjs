import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const read = file => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const project = JSON.parse(read('default.project.json'));
const {Workspace, ReplicatedStorage} = project.tree;
assert.equal(Workspace.$ignoreUnknownInstances, true);
assert.equal(Workspace.Map, undefined, 'Live sync must leave the approved map alone');
assert(!JSON.stringify(project).includes('src/map'));
Workspace.Map = {
  $className: 'Folder',
  AnimeAuctionHouseHub: {$path: 'scene/AnimeAuctionHouseHub.rbxm'},
};
Workspace.Baseplate = {$path: 'scene/Baseplate.rbxm'};
Workspace.$properties = {StreamingEnabled: true};

const folder = 'assets/mesh-source';
const models = fs.readdirSync(folder).filter(file => file.endsWith('.obj')).sort();
assert.equal(models.length, 13);
let triangles = 0;
const literal = text => {
  assert(!text.includes(']==]'));
  return '[==[' + text + ']==]';
};
for (const file of models) {
  const key = path.basename(file, '.obj');
  const obj = read(path.join(folder, file));
  const mtl = read(path.join(folder, key + '.mtl'));
  const colors = new Set([...mtl.matchAll(/^newmtl (\w+)$/gm)].map(m => m[1]));
  for (const [,name] of obj.matchAll(/^usemtl (\w+)$/gm)) assert(colors.has(name), name);
  triangles += obj.match(/^f /gm).length;
  ReplicatedStorage.E021Geometry[key] = {
    $className: 'ModuleScript',
    $properties: {Source: 'return {' + literal(mtl) + ',' + literal(obj) + '}'},
  };
}
assert.equal(triangles, 20346);
// Resolve project paths relative to the temporary config under temp/.
function relocate(node) {
  if (node.$path) node.$path = '../' + node.$path;
  for (const [key, child] of Object.entries(node)) {
    if (!key.startsWith('$') && typeof child === 'object') relocate(child);
  }
}
relocate(project.tree);
fs.mkdirSync('temp', {recursive:true});
const config = 'temp/e021-' + process.pid + '.tmp.project.json';
const output = 'build/E02.1.rbxlx';
fs.mkdirSync('build', {recursive: true});
fs.writeFileSync(config, JSON.stringify(project), {flag:'wx'});
try {
  execFileSync(process.env.ROJO || 'rojo', ['build', config, '-o', output], {stdio:'inherit'});
  const ids = JSON.parse(read('scene/mesh-ids.json'));
  assert.equal(new Set(Object.values(ids)).size, 13);
  const used = new Set();
  const xml = read(output).replace(/<Item class="MeshPart"[^>]*>[\s\S]*?<\/Properties>/g, block => {
    const key = block.match(/<string name="Name">([^<]+)</)[1].replace(/_B$/, '');
    const id = ids[key];
    assert(/^\d+$/.test(id), key);
    used.add(key);
    return block.replace(/<Content name="MeshContent">[\s\S]*?<\/Content>/,
      '<Content name="MeshContent"><uri>rbxassetid://' + id + '</uri></Content>');
  });
  assert.equal(used.size, 13);
  assert.equal(xml.match(/<Content name="MeshContent"><uri>rbxassetid:\/\/\d+<\/uri>/g)?.length, 16);
  fs.writeFileSync(output, xml);
  assert.equal(xml.match(/<Item class="MeshPart"/g)?.length, 16);
  assert.equal(xml.match(/<string name="Name">AnimeAuctionHouseHub<\/string>/g)?.length, 1);
  for (const name of ['E02_1','Baseplate','AAH_FloatingSkyship','AAH_IntegratedSpawn','E021Client','E021Geometry']) {
    assert(xml.includes('name="Name">' + name + '</string>'), name);
  }
  for (const file of models) {
    const name = path.basename(file, '.obj');
    assert(xml.split('name="Name">' + name + '</string>').length === 3, name);
  }
  console.log('E02.1 OK: 13 sources, 16 instances, 20346 triangles');
} finally {
  fs.unlinkSync(config);
}
