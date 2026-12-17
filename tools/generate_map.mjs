import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(root, "src/map/AnimeActionHouseHub.rbxmx");
const nodes = [];
const itemXml = new Map();
let ref = 0;
let partCount = 0;

const esc = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const n = (value) => Number(value.toFixed(4));
const str = (name, value) => `<string name="${name}">${esc(value)}</string>`;
const bool = (name, value) => `<bool name="${name}">${value ? "true" : "false"}</bool>`;
const float = (name, value) => `<float name="${name}">${n(value)}</float>`;
const int = (name, value) => `<int name="${name}">${Math.round(value)}</int>`;
const token = (name, value) => `<token name="${name}">${value}</token>`;
const vector3 = (name, v) => `<Vector3 name="${name}"><X>${n(v[0])}</X><Y>${n(v[1])}</Y><Z>${n(v[2])}</Z></Vector3>`;
const color3 = (name, c) => `<Color3 name="${name}"><R>${n(c[0])}</R><G>${n(c[1])}</G><B>${n(c[2])}</B></Color3>`;
const coordinateFrame = (name, p, yaw = 0, roll = 0, pitch = 0) => {
  const cy = Math.cos(yaw); const sy = Math.sin(yaw);
  const cr = Math.cos(roll); const sr = Math.sin(roll);
  const cp = Math.cos(pitch); const sp = Math.sin(pitch);
  // Rotation around Y, then Z, then local X.
  const m = [
    cy * cp, -cy * sp * cr + sy * sr, cy * sp * sr + sy * cr,
    sp, cp * cr, -cp * sr,
    -sy * cp, sy * sp * cr + cy * sr, -sy * sp * sr + cy * cr,
  ];
  return `<CoordinateFrame name="${name}"><X>${n(p[0])}</X><Y>${n(p[1])}</Y><Z>${n(p[2])}</Z><R00>${n(m[0])}</R00><R01>${n(m[1])}</R01><R02>${n(m[2])}</R02><R10>${n(m[3])}</R10><R11>${n(m[4])}</R11><R12>${n(m[5])}</R12><R20>${n(m[6])}</R20><R21>${n(m[7])}</R21><R22>${n(m[8])}</R22></CoordinateFrame>`;
};

function item(className, name, properties = [], children = []) {
  const id = `RBX${ref++}`;
  const nested = children.map((childId) => itemXml.get(childId) ?? "");
  for (const childXml of nested) {
    const index = nodes.indexOf(childXml);
    if (index >= 0) nodes.splice(index, 1);
  }
  const xml = `<Item class="${className}" referent="${id}"><Properties>${str("Name", name)}${properties.join("")}</Properties>${nested.join("")}</Item>`;
  itemXml.set(id, xml);
  nodes.push(xml);
  return id;
}

function countParts(xml) {
  return (xml.match(/<Item class="(?:Part|WedgePart|SpawnLocation)"/g) ?? []).length;
}

function model(name, build) {
  const modelRef = ref++;
  const before = nodes.length;
  const startParts = partCount;
  const children = [];
  const add = (child) => children.push(child);
  build(add);
  const generated = nodes.splice(before);
  partCount = startParts;
  const modelXml = `<Item class="Model" referent="RBX${modelRef}"><Properties>${str("Name", name)}</Properties>${generated.join("")}</Item>`;
  const groupName = name.includes("Skyship") || name.includes("Distant")
    ? "AAH_Folder_SkyAndBackdrop"
    : name.includes("Island") || name.includes("Central") || name.includes("StonePaths") || name.includes("FallProtection")
      ? "AAH_Folder_IslandAndPlaza"
      : "AAH_Folder_GardensAndPortals";
  if (!groups.has(groupName)) groups.set(groupName, []);
  groups.get(groupName).push(modelXml);
  partCount += countParts(generated.join(""));
}

const groups = new Map();
const palette = {
  grass: [0.27, 0.52, 0.3], grassLight: [0.39, 0.64, 0.36],
  rock: [0.25, 0.29, 0.36], rockLight: [0.38, 0.43, 0.5],
  stone: [0.55, 0.58, 0.66], stoneDark: [0.35, 0.38, 0.47],
  gold: [0.91, 0.64, 0.24], goldLight: [1, 0.79, 0.38],
  wood: [0.37, 0.22, 0.15], woodLight: [0.56, 0.35, 0.22],
  bark: [0.28, 0.17, 0.13], pink: [0.96, 0.57, 0.76], pinkLight: [1, 0.72, 0.84],
  violet: [0.53, 0.28, 0.95], blue: [0.25, 0.69, 1], cyan: [0.42, 0.9, 1],
  teal: [0.22, 0.7, 0.65], cream: [0.96, 0.87, 0.68], red: [0.68, 0.2, 0.22],
  leaf: [0.31, 0.57, 0.3], white: [1, 0.97, 0.88],
};

function part(name, position, size, color, options = {}) {
  const className = options.className ?? (options.wedge ? "WedgePart" : options.spawn ? "SpawnLocation" : "Part");
  const props = [
    vector3("Size", size),
    coordinateFrame("CFrame", position, options.yaw ?? 0, options.roll ?? 0, options.pitch ?? 0),
    color3("Color", color),
    token("Material", options.material ?? (options.neon ? 288 : 256)),
    bool("Anchored", true),
    bool("CanCollide", options.collide ?? !options.neon),
    bool("CanTouch", options.touch ?? !options.neon),
    bool("CanQuery", options.query ?? !options.neon),
    float("Transparency", options.transparency ?? 0),
    float("Reflectance", 0),
  ];
  if (options.shape !== undefined) props.push(token("Shape", options.shape));
  if (options.spawn) {
    props.push(bool("Enabled", true), bool("Neutral", true), bool("AllowTeamChangeOnTouch", false), float("Duration", 0));
  }
  const children = options.children ?? [];
  partCount += 1;
  return item(className, name, props, children);
}

function ball(name, position, diameter, color, options = {}) {
  return part(name, position, [diameter, diameter, diameter], color, { ...options, shape: 1 });
}

function disc(name, position, diameter, thickness, color, options = {}) {
  return part(name, position, [thickness, diameter, diameter], color, { ...options, shape: 2, pitch: (options.pitch ?? 0) + Math.PI / 2 });
}

function light(color, brightness = 1.2, range = 12) {
  return item("PointLight", "AAH_SoftGlow", [color3("Color", color), float("Brightness", brightness), float("Range", range), bool("Shadows", false)]);
}

function sparkleEmitter(color) {
  const emitter = item("ParticleEmitter", "AAH_LightMotes", [
    bool("Enabled", true), float("Rate", 0.8), float("LightEmission", 0.8),
    `<NumberRange name="Lifetime">1.3 2.2 </NumberRange>`,
    `<NumberRange name="Speed">0.15 0.55 </NumberRange>`,
    `<NumberRange name="Rotation">0 360 </NumberRange>`,
    `<NumberRange name="RotSpeed">-25 25 </NumberRange>`,
    `<NumberSequence name="Size">0 0.12 0 1 0.02 0 </NumberSequence>`,
    `<NumberSequence name="Transparency">0 0.08 0 1 1 0 </NumberSequence>`,
    `<ColorSequence name="Color">0 ${color.join(" ")} 0 1 1 1 1 0 </ColorSequence>`,
    `<Content name="Texture"><url>rbxasset://textures/particles/sparkles_main.dds</url></Content>`,
  ]);
  return item("Attachment", "AAH_MoteAttachment", [], [emitter]);
}

function block(add, name, p, s, c, options = {}) { add(part(name, p, s, c, options)); }
function ballAdd(add, name, p, d, c, options = {}) { add(ball(name, p, d, c, options)); }
function wedgeAdd(add, name, p, s, c, options = {}) { add(part(name, p, s, c, { ...options, wedge: true })); }

model("AAH_MainIsland", (add) => {
  disc("AAH_Island_GreenCrown", [0, 47.15, 0], 62, 1.5, palette.grass, { material: 1280 });
  disc("AAH_Island_StoneRim", [0, 46.15, 0], 63, 0.75, palette.rock, { material: 800 });
  // Irregular underside: staggered boulders and tapered stone fins, not stacked cylinders.
  for (let i = 0; i < 30; i += 1) {
    const a = (Math.PI * 2 * i) / 30;
    const radius = 21.5 + (i % 4) * 1.65;
    const y = 41.3 - (i % 5) * 1.15;
    const sx = 5.1 + (i % 3) * 1.15;
    const sy = 5.2 + (i % 4) * 1.25;
    const sz = 4.2 + (i % 5) * 0.6;
    ballAdd(add, `AAH_Underside_Boulder_${String(i + 1).padStart(2, "0")}`, [Math.cos(a) * radius, y, Math.sin(a) * radius], 1, i % 3 ? palette.rock : palette.rockLight, { shape: undefined });
    // Replace the sphere helper's unit argument by a sized low-poly part for varied rock silhouettes.
    // The surrounding boulders remain individually anchored and intentionally intersect.
    block(add, `AAH_Underside_RockFace_${String(i + 1).padStart(2, "0")}`, [Math.cos(a) * (radius - 2.4), y - 0.6, Math.sin(a) * (radius - 2.4)], [sx, sy, sz], i % 2 ? palette.rock : palette.rockLight, { shape: 1, material: 1024, yaw: a });
    if (i % 3 === 0) wedgeAdd(add, `AAH_Underside_Taper_${String(i / 3 + 1).padStart(2, "0")}`, [Math.cos(a) * 13, 37.4 - (i % 4), Math.sin(a) * 13], [5.5, 10 + (i % 4), 5], palette.rock, { yaw: a, material: 1024 });
  }
  for (let i = 0; i < 20; i += 1) {
    const a = Math.PI * 2 * i / 20;
    const r = 29.3;
    const d = 1.4 + (i % 4) * 0.35;
    ballAdd(add, `AAH_Edge_GrassTuft_${String(i + 1).padStart(2, "0")}`, [Math.cos(a) * r, 47.8 + (i % 2) * 0.12, Math.sin(a) * r], d, i % 3 ? palette.grassLight : palette.leaf, { collide: false });
    if (i % 2 === 0) wedgeAdd(add, `AAH_Edge_RuneStone_${String(i / 2 + 1).padStart(2, "0")}`, [Math.cos(a) * 30.5, 48.05, Math.sin(a) * 30.5], [1.15, 0.35, 0.75], palette.gold, { yaw: a, material: 800 });
  }
});

model("AAH_CentralPlaza", (add) => {
  disc("AAH_Plaza_CircularPaving", [0, 48.08, 0], 25, 0.42, palette.stone, { material: 800 });
  disc("AAH_Plaza_InnerRing", [0, 48.33, 0], 19.5, 0.12, palette.stoneDark, { material: 800 });
  disc("AAH_Plaza_WalkSurface", [0, 48.4, 0], 18.4, 0.12, [0.67, 0.69, 0.75], { material: 800 });
  for (let i = 0; i < 16; i += 1) {
    const a = Math.PI * 2 * i / 16;
    const x = Math.cos(a) * 11.35;
    const z = Math.sin(a) * 11.35;
    block(add, `AAH_Plaza_BorderInlay_${String(i + 1).padStart(2, "0")}`, [x, 48.54, z], [1.15, 0.16, 0.42], i % 2 ? palette.gold : palette.cream, { yaw: a, collide: false });
  }
  // Three fine concentric brass bands and a compass rose around the centerpiece.
  for (let i = 0; i < 12; i += 1) {
    const a = Math.PI * 2 * i / 12;
    block(add, `AAH_Plaza_CompassMark_${String(i + 1).padStart(2, "0")}`, [Math.cos(a) * 7.8, 48.56, Math.sin(a) * 7.8], [0.35, 0.12, 1.15], palette.goldLight, { yaw: a, collide: false });
  }
  disc("AAH_Fountain_Basin", [0, 48.75, 0], 7.2, 0.7, palette.stoneDark, { material: 800 });
  disc("AAH_Fountain_Water", [0, 49.14, 0], 5.8, 0.08, [0.25, 0.72, 0.88], { material: 288, collide: false });
  disc("AAH_Fountain_GoldRim", [0, 49.18, 0], 6.5, 0.2, palette.gold, { material: 256 });
  block(add, "AAH_Fountain_CrystalPedestal", [0, 50.05, 0], [2.2, 2.1, 2.2], palette.stone, { material: 800 });
  wedgeAdd(add, "AAH_Fountain_CrystalLower", [0, 51.55, 0], [1.8, 2.5, 1.8], palette.cyan, { material: 288, collide: false });
  wedgeAdd(add, "AAH_Fountain_CrystalUpper", [0, 53.25, 0], [1.3, 2.5, 1.3], palette.blue, { yaw: Math.PI, material: 288, collide: false });
  for (let i = 0; i < 4; i += 1) {
    const a = Math.PI * i / 2;
    const x = Math.cos(a) * 3.65;
    const z = Math.sin(a) * 3.65;
    block(add, `AAH_Fountain_Spout_${i + 1}`, [x, 49.85, z], [0.55, 1.2, 0.55], palette.gold, { yaw: a });
    ballAdd(add, `AAH_Fountain_Lantern_${i + 1}`, [x * 1.22, 49.35, z * 1.22], 0.55, palette.cyan, { neon: true, collide: false, children: [light(palette.cyan, 0.55, 7)] });
  }
});

model("AAH_StonePaths", (add) => {
  const destinations = [
    { name: "North", x: 0, z: -22 },
    { name: "Southwest", x: -19.05, z: 11 },
    { name: "Southeast", x: 19.05, z: 11 },
  ];
  for (const target of destinations) {
    const len = Math.hypot(target.x, target.z);
    const ux = target.x / len; const uz = target.z / len;
    const angle = Math.atan2(-uz, ux);
    for (let i = 0; i < 7; i += 1) {
      const d = 4 + i * 3.1;
      const side = (i % 2 ? 0.55 : -0.45);
      const x = ux * d - uz * side;
      const z = uz * d + ux * side;
      block(add, `AAH_Path_${target.name}_Stone_${i + 1}`, [x, 48.35, z], [3.35, 0.28, 2.65], i % 2 ? palette.stone : palette.stoneDark, { yaw: angle, material: 800 });
    }
  }
});

model("AAH_ThreeAnimePortals", (add) => {
  const portals = [
    { name: "Purple", x: 0, z: -22.6, color: palette.violet, trim: palette.goldLight, glow: [0.68, 0.3, 1] },
    { name: "Gold", x: -19.4, z: 11.2, color: palette.gold, trim: palette.cream, glow: [1, 0.68, 0.22] },
    { name: "Blue", x: 19.4, z: 11.2, color: palette.blue, trim: palette.cyan, glow: [0.28, 0.68, 1] },
  ];
  for (const portal of portals) {
    const rad = Math.atan2(portal.z, portal.x);
    const tangent = [-Math.sin(rad), Math.cos(rad)];
    const at = (across, y, depth = 0) => [portal.x + tangent[0] * across + Math.cos(rad) * depth, y, portal.z + tangent[1] * across + Math.sin(rad) * depth];
    const baseY = 48.4;
    const prefix = `AAH_Portal_${portal.name}`;
    // Each gate has its own silhouette, trim, floating crest and low-rate motes.
    block(add, `${prefix}_Threshold`, at(0, baseY + 0.25), [8.6, 0.38, 2.1], palette.stoneDark, { yaw: -rad - Math.PI / 2, material: 800 });
    block(add, `${prefix}_LeftPillar`, at(-3.15, baseY + 3.8), [1.35, 7.1, 1.45], portal.color, { yaw: -rad - Math.PI / 2, material: 800 });
    block(add, `${prefix}_RightPillar`, at(3.15, baseY + 3.8), [1.35, 7.1, 1.45], portal.color, { yaw: -rad - Math.PI / 2, material: 800 });
    block(add, `${prefix}_LeftGoldInlay`, at(-3.15, baseY + 3.8, 0.78), [0.28, 6.3, 0.08], portal.trim, { yaw: -rad - Math.PI / 2, collide: false });
    block(add, `${prefix}_RightGoldInlay`, at(3.15, baseY + 3.8, 0.78), [0.28, 6.3, 0.08], portal.trim, { yaw: -rad - Math.PI / 2, collide: false });
    block(add, `${prefix}_CrownBeam`, at(0, baseY + 7.35), [7.4, 1.15, 1.65], portal.trim, { yaw: -rad - Math.PI / 2, material: 800 });
    wedgeAdd(add, `${prefix}_CrownPeak`, at(0, baseY + 8.45), [2.4, 1.5, 1.7], portal.color, { yaw: -rad - Math.PI / 2, material: 800 });
    block(add, `${prefix}_EnergyVeil`, at(0, baseY + 4, 0.35), [4.95, 6.4, 0.18], portal.glow, { yaw: -rad - Math.PI / 2, neon: true, transparency: 0.48, collide: false, children: [light(portal.glow, 1.1, 14)] });
    for (const side of [-1, 1]) {
      const orb = at(side * 3.15, baseY + 7.1, 0.9);
      ballAdd(add, `${prefix}_${side < 0 ? "Left" : "Right"}Beacon`, orb, 0.48, portal.glow, { neon: true, collide: false, children: [light(portal.glow, 0.45, 7)] });
    }
    const emitterAttachment = item("Attachment", `${prefix}_MoteAttachment`, [], [
      item("ParticleEmitter", `${prefix}_LightMotes`, [
        bool("Enabled", true), float("Rate", 0.8), float("LightEmission", 0.8),
        `<NumberRange name="Lifetime">1.1 1.8 </NumberRange>`,
        `<NumberRange name="Speed">0.1 0.4 </NumberRange>`,
        `<NumberRange name="Rotation">0 360 </NumberRange>`,
        `<NumberRange name="RotSpeed">-18 18 </NumberRange>`,
        `<NumberSequence name="Size">0 0.11 0 1 0.01 0 </NumberSequence>`,
        `<NumberSequence name="Transparency">0 0.1 0 1 1 0 </NumberSequence>`,
        `<ColorSequence name="Color">0 ${portal.glow.join(" ")} 0 1 1 1 1 0 </ColorSequence>`,
        `<Content name="Texture"><url>rbxasset://textures/particles/sparkles_main.dds</url></Content>`,
      ]),
    ]);
    block(add, `${prefix}_MoteAnchor`, at(0, baseY + 6.6, 0.65), [0.15, 0.15, 0.15], portal.glow, { transparency: 1, collide: false, touch: false, query: false, children: [emitterAttachment] });
  }
});

model("AAH_CherryBlossomGarden", (add) => {
  const trees = [
    [13.25, -22.95], [26.5, 0], [13.25, 22.95],
    [-13.25, 22.95], [-26.5, 0], [-13.25, -22.95],
  ];
  trees.forEach(([x, z], index) => {
    const i = index + 1;
    const height = 6.4 + (index % 3) * 0.7;
    block(add, `AAH_CherryTree_${i}_Trunk`, [x, 48.2 + height / 2, z], [0.8, height, 0.85], palette.bark, { yaw: i * 0.43, material: 512 });
    for (let branch = 0; branch < 3; branch += 1) {
      const a = branch * Math.PI * 2 / 3 + i;
      block(add, `AAH_CherryTree_${i}_Branch_${branch + 1}`, [x + Math.cos(a) * 1, 52.1 + branch * 0.35, z + Math.sin(a) * 1], [0.45, 2.6, 0.5], palette.bark, { yaw: a, roll: 0.55 });
    }
    for (let crown = 0; crown < 5; crown += 1) {
      const a = crown * Math.PI * 2 / 5;
      ballAdd(add, `AAH_CherryTree_${i}_Blossom_${crown + 1}`, [x + Math.cos(a) * 1.55, 55 + (crown % 2) * 0.45, z + Math.sin(a) * 1.55], 3.3, crown % 2 ? palette.pink : palette.pinkLight, { collide: false });
    }
    ballAdd(add, `AAH_CherryTree_${i}_BlossomCore`, [x, 56.1, z], 3, palette.pink, { collide: false });
  });
});

model("AAH_CrystalGarden", (add) => {
  const clusters = [[13, -7.5], [16, -9], [0, 14], [0, 18], [-13, -7.5], [-16, -9]];
  clusters.forEach(([x, z], ci) => {
    const color = ci % 3 === 0 ? palette.violet : ci % 3 === 1 ? palette.cyan : palette.blue;
    for (let j = 0; j < 3; j += 1) {
      const dx = (j - 1) * 0.72;
      const h = 1.9 + ((ci + j) % 3) * 0.7;
      wedgeAdd(add, `AAH_CrystalCluster_${ci + 1}_Shard_${j + 1}`, [x + dx, 49.1 + h / 2, z + (j % 2) * 0.3], [0.65, h, 0.72], j === 1 ? palette.cyan : color, { yaw: j * 1.2, material: 288, collide: false });
    }
  });
  for (let i = 0; i < 10; i += 1) {
    const a = i * Math.PI * 2 / 10 + Math.PI / 10;
    const x = Math.cos(a) * 28.5;
    const z = Math.sin(a) * 28.5;
    ballAdd(add, `AAH_Edge_Lantern_${String(i + 1).padStart(2, "0")}_Post`, [x, 49.25, z], 0.8, palette.gold, { collide: false });
    block(add, `AAH_Edge_Lantern_${String(i + 1).padStart(2, "0")}_Glow`, [x, 50.1, z], [0.48, 0.9, 0.48], palette.goldLight, { neon: true, collide: false, children: [light([1, 0.72, 0.36], 0.45, 6)] });
  }
});

model("AAH_SocialCorners", (add) => {
  const benchPoints = [[-12, -18], [12, -18], [-12, 18], [12, 18]];
  benchPoints.forEach(([x, z], i) => {
    const yaw = (i % 2) * Math.PI / 2;
    block(add, `AAH_Bench_${i + 1}_Seat`, [x, 49.05, z], [4.2, 0.35, 1.2], palette.woodLight, { yaw, material: 512 });
    block(add, `AAH_Bench_${i + 1}_Back`, [x, 50.05, z - 0.5], [4.2, 1.75, 0.3], palette.wood, { yaw, material: 512 });
    for (const side of [-1, 1]) block(add, `AAH_Bench_${i + 1}_Leg_${side < 0 ? "L" : "R"}`, [x + side * 1.55, 48.55, z], [0.35, 0.85, 0.35], palette.wood, { yaw, material: 512 });
  });
  // Two intentionally empty social pads with distinct framing reserved for future shop/NPC content.
  for (const [name, x, z, color] of [["Shop", -8, 14, palette.gold], ["Npc", 8, 14, palette.teal]]) {
    disc(`AAH_${name}Reservation_Platform`, [x, 48.62, z], 6.2, 0.34, palette.stoneDark, { material: 800 });
    disc(`AAH_${name}Reservation_Inlay`, [x, 48.83, z], 4.6, 0.12, color, { material: 800 });
    block(add, `AAH_${name}Reservation_Backboard`, [x, 51.4, z - 2.7], [3.4, 2.4, 0.35], color, { material: 800 });
    block(add, `AAH_${name}Reservation_Header`, [x, 52.85, z - 2.7], [4.5, 0.32, 0.5], palette.goldLight, { material: 800 });
    for (const side of [-1, 1]) block(add, `AAH_${name}Reservation_Pillar_${side < 0 ? "L" : "R"}`, [x + side * 2.45, 50.2, z - 2.7], [0.35, 3.1, 0.45], color, { material: 800 });
  }
});

model("AAH_FloatingSkyship", (add) => {
  const cx = 69; const cz = -1; const deckY = 54;
  // Original fantasy pirate skyship: tapered hull, plank deck, rails, masts, sails and a compass pennant.
  for (let i = 0; i < 11; i += 1) {
    const x = cx - 18 + i * 3.6;
    const width = i === 0 || i === 10 ? 2.4 : i === 1 || i === 9 ? 6.4 : 9.2;
    block(add, `AAH_Skyship_HullPlank_${String(i + 1).padStart(2, "0")}`, [x, deckY - 2.4 + Math.abs(i - 5) * 0.13, cz], [3.8, 1.25, width], i % 2 ? palette.wood : palette.woodLight, { yaw: 0, material: 512 });
    block(add, `AAH_Skyship_DeckPlank_${String(i + 1).padStart(2, "0")}`, [x, deckY, cz], [3.55, 0.25, Math.max(2.2, width - 0.35)], i % 2 ? palette.woodLight : palette.wood, { material: 513 });
  }
  wedgeAdd(add, "AAH_Skyship_Bow", [cx + 20, deckY - 1.2, cz], [7.5, 3.8, 5.5], palette.wood, { yaw: Math.PI / 2, material: 512 });
  wedgeAdd(add, "AAH_Skyship_Stern", [cx - 20, deckY - 1, cz], [5.5, 3.4, 7], palette.woodLight, { yaw: -Math.PI / 2, material: 512 });
  block(add, "AAH_Skyship_Keel", [cx, deckY - 4.1, cz], [28, 1.5, 1.6], palette.bark, { material: 512 });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i += 1) {
      const x = cx - 16 + i * 4;
      block(add, `AAH_Skyship_Rail_${side < 0 ? "Port" : "Starboard"}_${i + 1}`, [x, deckY + 1, cz + side * 4.5], [3.7, 1.15, 0.45], palette.woodLight, { material: 512 });
      if (i % 2 === 0) block(add, `AAH_Skyship_RailPost_${side}_${i}`, [x, deckY + 1.35, cz + side * 4.5], [0.42, 1.8, 0.42], palette.gold, { material: 512 });
    }
  }
  // Two masts and three stylized canvas sails.
  for (const [mastIndex, x, mastHeight] of [[1, cx - 7, 16], [2, cx + 7, 13]]) {
    block(add, `AAH_Skyship_Mast_${mastIndex}`, [x, deckY + mastHeight / 2, cz], [0.85, mastHeight, 0.85], palette.wood, { material: 512 });
    block(add, `AAH_Skyship_Yard_${mastIndex}_Upper`, [x, deckY + mastHeight * 0.72, cz], [0.65, 0.55, 11], palette.woodLight, { material: 512 });
    block(add, `AAH_Skyship_Yard_${mastIndex}_Lower`, [x, deckY + mastHeight * 0.39, cz], [0.6, 0.5, 9], palette.woodLight, { material: 512 });
    block(add, `AAH_Skyship_Sail_${mastIndex}_Upper`, [x, deckY + mastHeight * 0.59, cz], [0.22, mastHeight * 0.26, 8.1], palette.cream, { collide: false });
    block(add, `AAH_Skyship_Sail_${mastIndex}_Lower`, [x, deckY + mastHeight * 0.25, cz], [0.2, mastHeight * 0.2, 6.7], [0.9, 0.79, 0.58], { collide: false });
    block(add, `AAH_Skyship_SailStripe_${mastIndex}`, [x + 0.14, deckY + mastHeight * 0.59, cz], [0.12, 0.28, 8.05], palette.red, { collide: false });
  }
  block(add, "AAH_Skyship_Figurehead", [cx + 23.5, deckY + 0.8, cz], [1.8, 2.5, 1.8], palette.gold, { material: 512 });
  ballAdd(add, "AAH_Skyship_CompassEmblem", [cx + 24, deckY + 2.2, cz], 1.05, palette.goldLight, { neon: true, collide: false });
  block(add, "AAH_Skyship_CaptainsCabin", [cx - 15, deckY + 1.2, cz], [8, 2.8, 6.2], palette.woodLight, { material: 512 });
  block(add, "AAH_Skyship_CabinRoof", [cx - 15, deckY + 3, cz], [9.2, 0.6, 7.2], palette.red, { material: 512 });
  block(add, "AAH_Skyship_PennantPole", [cx - 18, deckY + 8.2, cz], [0.3, 5.4, 0.3], palette.gold, { material: 512 });
  wedgeAdd(add, "AAH_Skyship_CompassPennant", [cx - 17.2, deckY + 9.2, cz], [3.3, 1.8, 0.18], palette.red, { collide: false });
  for (const side of [-1, 1]) {
    block(add, `AAH_Skyship_HullBand_${side}`, [cx, deckY - 1.7, cz + side * 5.1], [28, 0.45, 0.35], palette.gold, { material: 512 });
  }
});

model("AAH_DistantFloatingIsles", (add) => {
  const islands = [
    { x: -75, y: 39, z: -50, d: 21 },
    { x: 8, y: 34, z: -83, d: 18 },
    { x: 88, y: 40, z: -58, d: 24 },
    { x: -68, y: 31, z: 57, d: 16 },
  ];
  islands.forEach((isle, i) => {
    disc(`AAH_DistantIsle_${i + 1}_GrassCap`, [isle.x, isle.y, isle.z], isle.d, 0.9, palette.grass, { material: 1280 });
    for (let j = 0; j < 7; j += 1) {
      const a = j * Math.PI * 2 / 7;
      ballAdd(add, `AAH_DistantIsle_${i + 1}_Rock_${j + 1}`, [isle.x + Math.cos(a) * isle.d * 0.28, isle.y - 3 - (j % 3) * 1.6, isle.z + Math.sin(a) * isle.d * 0.28], 1, palette.rockLight, { shape: undefined });
      block(add, `AAH_DistantIsle_${i + 1}_Boulder_${j + 1}`, [isle.x + Math.cos(a) * isle.d * 0.37, isle.y - 2.6, isle.z + Math.sin(a) * isle.d * 0.37], [4 + (j % 2), 4.8 + (j % 3), 4.2], j % 2 ? palette.rock : palette.rockLight, { shape: 1, material: 1024, yaw: a });
    }
    wedgeAdd(add, `AAH_DistantIsle_${i + 1}_Underside`, [isle.x, isle.y - 6, isle.z], [isle.d * 0.52, 9, isle.d * 0.45], palette.rock, { material: 1024 });
    ballAdd(add, `AAH_DistantIsle_${i + 1}_Crystal`, [isle.x, isle.y + 3, isle.z], 1, i % 2 ? palette.violet : palette.cyan, { shape: undefined, neon: true, collide: false });
  });
});

model("AAH_FallProtection", (add) => {
  // Invisible segmented guard ring keeps players on the 65-stud island without a visible fence.
  for (let i = 0; i < 24; i += 1) {
    const a = i * Math.PI * 2 / 24;
    const x = Math.cos(a) * 30.5; const z = Math.sin(a) * 30.5;
    const tangentYaw = -a - Math.PI / 2;
    block(add, `AAH_InvisibleGuard_${String(i + 1).padStart(2, "0")}`, [x, 54, z], [8.4, 12, 0.35], [1, 1, 1], { yaw: tangentYaw, transparency: 1, collide: true, touch: false, query: false });
  }
  block(add, "AAH_InvisibleFallCatch", [35, 13, -12], [190, 2, 150], [1, 1, 1], { transparency: 1, collide: true, touch: false, query: false });
  // Spawn pad sits flush with the grass beside the plaza, clear of the fountain, inlays and portal paths.
  part("AAH_IntegratedSpawn", [15, 48.04, 0], [3.2, 0.28, 3.2], palette.gold, { spawn: true, material: 800 });
});

const folderXml = [...groups.entries()].map(([name, children]) =>
  `<Item class="Folder" referent="RBX${ref++}"><Properties>${str("Name", name)}</Properties>${children.join("")}</Item>`
).join("\n");
const xml = `<?xml version="1.0" encoding="utf-8"?>\n<roblox version="4">\n<Item class="Model" referent="RBX${ref++}"><Properties>${str("Name", "AAH_FantasyFloatingHub")}</Properties>${folderXml}</Item>\n</roblox>\n`;
await mkdir(dirname(output), { recursive: true });
await writeFile(output, xml, "utf8");
console.log(`Wrote ${output}`);
console.log(`Static BaseParts: ${countParts(xml)}`);
console.log(`Organized models: ${[...groups.values()].reduce((total, entries) => total + entries.length, 0)}`);
console.log(`Organization folders: ${groups.size}`);
