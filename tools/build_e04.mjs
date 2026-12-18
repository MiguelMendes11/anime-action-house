import fs from 'node:fs';
import assert from 'node:assert/strict';

const sourcePath = 'src/client/E04Atmosphere.client.luau';
const basePath = 'AnimeAuctionHouse.rbxlx';
const outputPath = 'temp/E04.rbxlx';
const source = fs.readFileSync(sourcePath, 'utf8');
let xml = fs.readFileSync(basePath, 'utf8');
assert(xml.includes('name="Name">AAH_FloatingSkyship</string>'), 'Main place does not contain the approved E03 ship');

function findItemBlock(className, name) {
  const marker = `class="${className}"`;
  let itemStart = xml.indexOf('<Item ' + marker);
  while (itemStart >= 0) {
    const propsEnd = xml.indexOf('</Properties>', itemStart);
    const itemEnd = xml.indexOf('</Item>', propsEnd);
    if (propsEnd >= 0 && itemEnd >= 0) {
      const nameAt = xml.indexOf(`name="Name">${name}</string>`, itemStart);
      if (nameAt >= 0 && nameAt < propsEnd) {
        let cursor = itemStart;
        let depth = 0;
        const token = /<Item\b|<\/Item>/g;
        token.lastIndex = itemStart;
        let match;
        while ((match = token.exec(xml))) {
          if (match[0] === '<Item') depth++;
          else depth--;
          if (depth === 0) return { start: itemStart, end: token.lastIndex };
        }
      }
    }
    itemStart = xml.indexOf('<Item ' + marker, itemStart + marker.length);
  }
  return null;
}

const parent = findItemBlock('StarterPlayerScripts', 'StarterPlayerScripts');
assert(parent, 'StarterPlayerScripts container not found in the approved E03 place');
const existing = findItemBlock('LocalScript', 'E04Atmosphere');
const scriptItem = `<Item class="LocalScript" referent="E04_Atmosphere"><Properties>
  <string name="Name">E04Atmosphere</string>
  <string name="Source"><![CDATA[${source.replaceAll(']]>', ']]]]><![CDATA[>')}]]></string>
</Properties></Item>`;
if (existing) {
  assert(existing.start > parent.start && existing.end < parent.end);
  xml = xml.slice(0, existing.start) + scriptItem + xml.slice(existing.end);
} else {
  xml = xml.slice(0, parent.end - 7) + '\n' + scriptItem + xml.slice(parent.end - 7);
}
assert.equal(xml.match(/<Item /g).length, xml.match(/<\/Item>/g).length, 'Unbalanced XML Items after E04 insertion');
assert.equal((xml.match(/name="Name">E04Atmosphere<\/string>/g) || []).length, 1);
fs.mkdirSync('temp', { recursive: true });
fs.writeFileSync(outputPath, xml);
console.log(JSON.stringify({ outputPath, bytes: Buffer.byteLength(xml), scriptBytes: Buffer.byteLength(source) }));
