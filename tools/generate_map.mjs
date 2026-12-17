import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(root, "src/map/AnimeAuctionHouseHub.rbxmx");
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
  grass: [0.28, 0.47, 0.3], grassLight: [0.38, 0.55, 0.35],
  rock: [0.25, 0.29, 0.34], rockLight: [0.38, 0.42, 0.47],
  stone: [0.53, 0.55, 0.6], stoneDark: [0.35, 0.37, 0.42],
  gold: [0.76, 0.55, 0.27], goldLight: [0.92, 0.74, 0.43],
  wood: [0.37, 0.22, 0.15], woodLight: [0.56, 0.35, 0.22],
  bark: [0.28, 0.17, 0.13], pink: [0.82, 0.5, 0.64], pinkLight: [0.92, 0.68, 0.75],
  violet: [0.44, 0.32, 0.67], blue: [0.3, 0.55, 0.69], cyan: [0.45, 0.75, 0.79],
  teal: [0.28, 0.58, 0.55], cream: [0.91, 0.84, 0.69], red: [0.55, 0.24, 0.25],
  leaf: [0.31, 0.57, 0.3], white: [1, 0.97, 0.88],
};
const originalSkyshipColors = {
  gold: [0.91, 0.64, 0.24], goldLight: [1, 0.79, 0.38],
  cream: [0.96, 0.87, 0.68], red: [0.68, 0.2, 0.22],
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
function ellipsoidAdd(add, name, p, s, c, options = {}) { block(add, name, p, s, c, { ...options, shape: 1 }); }

function cylinderAlong(add, name, start, end, diameter, color, options = {}) {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const dz = end[2] - start[2];
  const length = Math.hypot(dx, dy, dz);
  const yaw = Math.atan2(-dz, dx);
  const pitch = Math.atan2(dy, Math.hypot(dx, dz));
  part(name, [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2, (start[2] + end[2]) / 2], [length, diameter, diameter], color, { ...options, shape: 2, yaw, pitch });
}

function column(add, name, x, z, baseY, height, diameter, color, options = {}) {
  cylinderAlong(add, name, [x, baseY, z], [x, baseY + height, z], diameter, color, options);
}

model("AAH_MainIsland", (add) => {
  // One walkable green crown, softened by uneven turf lobes around its silhouette.
  disc("AAH_Island_GreenCrown", [0, 47.15, 0], 90, 1.5, palette.grass, { material: 1280 });
  for (let i = 0; i < 32; i += 1) {
    const a = Math.PI * 2 * i / 32;
    const radius = 44.1 + Math.sin(i * 2.17) * 1.25;
    const p = [Math.cos(a) * radius, 47.56 + Math.sin(i * 1.7) * 0.08, Math.sin(a) * radius];
    ellipsoidAdd(add, `AAH_TurfLobe_${String(i + 1).padStart(2, "0")}`, p, [8.8 + (i % 3) * 0.6, 0.9, 7.2 + (i % 4) * 0.4], i % 3 ? palette.grass : palette.grassLight, { collide: true, material: 1280 });
  }

  // A broken, multi-level cliff band of rounded boulders and angular rock faces.
  for (let i = 0; i < 32; i += 1) {
    const a = Math.PI * 2 * i / 32;
    const radius = 44 + Math.sin(i * 1.91) * 2.4 + Math.cos(i * 0.73) * 1.1;
    const y = 45.2 + Math.sin(i * 2.4) * 1.15;
    const size = [7.4 + (i % 4) * 0.65, 5.4 + (i % 5) * 0.75, 7.5 + (i % 3) * 0.9];
    ellipsoidAdd(add, `AAH_CliffUpperRock_${String(i + 1).padStart(2, "0")}`, [Math.cos(a) * radius, y, Math.sin(a) * radius], size, i % 4 ? palette.rock : palette.rockLight, { yaw: a, material: 1024 });
    if (i % 4 === 0) {
      wedgeAdd(add, `AAH_CliffFacet_${String(i / 4 + 1).padStart(2, "0")}`, [Math.cos(a) * (radius - 2), y - 3, Math.sin(a) * (radius - 2)], [5 + (i % 2), 5.5 + (i % 4), 6], palette.rock, { yaw: a + 0.25, material: 1024 });
    }
  }
  for (let i = 0; i < 22; i += 1) {
    const a = Math.PI * 2 * (i + 0.45) / 22;
    const radius = 35 + (i % 5) * 1.45 + Math.sin(i * 1.4) * 1.7;
    const y = 39.2 + Math.cos(i * 1.8) * 2.5 - (i % 3) * 0.65;
    ellipsoidAdd(add, `AAH_CliffLowerBoulder_${String(i + 1).padStart(2, "0")}`, [Math.cos(a) * radius, y, Math.sin(a) * radius], [8.2 + (i % 4) * 0.9, 7.5 + (i % 5) * 1.4, 7.8 + (i % 3) * 1.1], i % 3 ? palette.rock : palette.rockLight, { yaw: a, material: 1024 });
  }
  for (let i = 0; i < 12; i += 1) {
    const a = Math.PI * 2 * i / 12;
    const radius = 21 + (i % 3) * 2.3;
    const y = 34.4 + (i % 4) * 1.6;
    wedgeAdd(add, `AAH_CliffTaperedSpur_${String(i + 1).padStart(2, "0")}`, [Math.cos(a) * radius, y, Math.sin(a) * radius], [7.2 + (i % 3), 13 + (i % 4) * 2.2, 7.6], i % 2 ? palette.rock : palette.rockLight, { yaw: a + 0.18, material: 1024 });
  }
  wedgeAdd(add, "AAH_IslandKeel_Main", [0, 29.8, 0], [20, 19, 17], palette.rock, { yaw: 0.2, material: 1024 });
  wedgeAdd(add, "AAH_IslandKeel_DeepShard", [3.5, 20.1, -2.2], [11, 12, 10], palette.rockLight, { yaw: -0.25, material: 1024 });

  // Soil, little stones and roots soften the grass-to-rock seam.
  for (let i = 0; i < 26; i += 1) {
    const a = Math.PI * 2 * i / 26 + 0.04;
    const radius = 46 + Math.sin(i * 1.3) * 1.6;
    ballAdd(add, `AAH_EdgeGrassTuft_${String(i + 1).padStart(2, "0")}`, [Math.cos(a) * radius, 47.9 + (i % 2) * 0.12, Math.sin(a) * radius], 1.6 + (i % 4) * 0.28, i % 3 ? palette.grassLight : palette.leaf, { collide: false });
    if (i % 4 === 0) {
      ellipsoidAdd(add, `AAH_EdgePebble_${String(i / 4 + 1).padStart(2, "0")}`, [Math.cos(a) * 47.8, 48.05, Math.sin(a) * 47.8], [1.8, 0.55, 1.25], i % 2 ? palette.rock : palette.rockLight, { material: 1024 });
    }
  }
  for (let i = 0; i < 8; i += 1) {
    const a = Math.PI * 2 * (i + 0.35) / 8;
    const dx = Math.cos(a); const dz = Math.sin(a);
    const sideX = -dz; const sideZ = dx;
    cylinderAlong(add, `AAH_ExposedRoot_${i + 1}_Upper`, [dx * 30, 46, dz * 30], [dx * 39, 40, dz * 39], 1.35 + (i % 3) * 0.2, palette.bark, { material: 512 });
    cylinderAlong(add, `AAH_ExposedRoot_${i + 1}_Lower`, [dx * 39, 40, dz * 39], [dx * 46, 32 + (i % 4) * 1.2, dz * 46], 0.85, palette.bark, { material: 512 });
    cylinderAlong(add, `AAH_ExposedRoot_${i + 1}_Branch`, [dx * 34, 43, dz * 34], [dx * 35 + sideX * 4, 38, dz * 35 + sideZ * 4], 0.7, palette.wood, { material: 512 });
  }
  // A short, static waterfall makes the cliff readable from a distance.
  block(add, "AAH_Waterfall_Lip", [-8, 47.55, -45.7], [5.2, 0.35, 2.2], palette.cyan, { neon: true, transparency: 0.32, collide: false });
  block(add, "AAH_Waterfall_MainVeil", [-8, 37.7, -47.2], [2, 19.5, 0.28], palette.cyan, { neon: true, transparency: 0.38, collide: false });
  block(add, "AAH_Waterfall_LeftRibbon", [-9.2, 38.6, -47.6], [0.8, 17.5, 0.22], palette.blue, { neon: true, transparency: 0.44, collide: false });
  block(add, "AAH_Waterfall_RightRibbon", [-6.8, 39.2, -46.9], [0.9, 16, 0.2], palette.cyan, { neon: true, transparency: 0.46, collide: false });
  disc("AAH_Waterfall_FoamPool", [-8, 27.5, -45.4], 8.5, 0.55, palette.blue, { material: 288, transparency: 0.25, collide: false });
});

model("AAH_CentralPlaza", (add) => {
  disc("AAH_Plaza_CircularPaving", [0, 48.08, 0], 35, 0.42, palette.stone, { material: 800 });
  disc("AAH_Plaza_OuterInlayRing", [0, 48.33, 0], 32, 0.12, palette.gold, { material: 800 });
  disc("AAH_Plaza_WalkSurface", [0, 48.43, 0], 29.5, 0.12, palette.stoneDark, { material: 800 });
  disc("AAH_Plaza_InnerPaving", [0, 48.51, 0], 25.8, 0.08, palette.stone, { material: 800 });
  for (let i = 0; i < 16; i += 1) {
    const a = Math.PI * 2 * i / 16;
    const r = 15.8;
    block(add, `AAH_Plaza_BorderInlay_${String(i + 1).padStart(2, "0")}`, [Math.cos(a) * r, 48.58, Math.sin(a) * r], [1.55, 0.16, 0.5], i % 3 ? palette.cream : palette.goldLight, { yaw: a, collide: false });
  }
  // Compass rose and fine radial seams leave an open 35-stud circulation ring.
  for (let i = 0; i < 12; i += 1) {
    const a = Math.PI * 2 * i / 12;
    block(add, `AAH_Plaza_CompassMark_${String(i + 1).padStart(2, "0")}`, [Math.cos(a) * 11.7, 48.58, Math.sin(a) * 11.7], [0.42, 0.12, 1.65], palette.goldLight, { yaw: a, collide: false });
  }
  for (let i = 0; i < 8; i += 1) {
    const a = Math.PI * 2 * i / 8;
    const r = 13.4;
    ellipsoidAdd(add, `AAH_Plaza_Runestone_${String(i + 1).padStart(2, "0")}`, [Math.cos(a) * r, 48.64, Math.sin(a) * r], [0.65, 0.2, 0.9], i % 2 ? palette.stone : palette.gold, { collide: false });
  }

  // Layered basin, sculpted pedestal and a three-piece crystal centerpiece.
  disc("AAH_Fountain_BasinFoot", [0, 48.76, 0], 12, 0.52, palette.stoneDark, { material: 800 });
  disc("AAH_Fountain_Basin", [0, 49.02, 0], 10.8, 0.4, palette.stone, { material: 800 });
  disc("AAH_Fountain_Water", [0, 49.25, 0], 9.1, 0.08, [0.38, 0.65, 0.7], { material: 288, collide: false, transparency: 0.15 });
  disc("AAH_Fountain_BrassLip", [0, 49.29, 0], 10, 0.16, palette.gold, { material: 256 });
  disc("AAH_Fountain_CrystalDais", [0, 49.48, 0], 4.4, 0.42, palette.stoneDark, { material: 800 });
  wedgeAdd(add, "AAH_Fountain_PedestalLower", [0, 50.35, 0], [3.4, 1.65, 3.4], palette.stone, { material: 800 });
  wedgeAdd(add, "AAH_Fountain_PedestalUpper", [0, 51.25, 0], [2.5, 1.1, 2.5], palette.gold, { material: 800, yaw: Math.PI / 4 });
  wedgeAdd(add, "AAH_Fountain_CrystalLower", [0, 53.1, 0], [2.2, 3.2, 2.2], palette.cyan, { material: 288, collide: false });
  wedgeAdd(add, "AAH_Fountain_CrystalCore", [0, 55.45, 0], [1.65, 3.4, 1.65], palette.blue, { yaw: Math.PI, material: 288, collide: false });
  wedgeAdd(add, "AAH_Fountain_CrystalCrown", [0, 57.55, 0], [1.15, 1.7, 1.15], palette.violet, { material: 288, collide: false });
  for (let i = 0; i < 4; i += 1) {
    const a = Math.PI * 2 * i / 4;
    const x = Math.cos(a) * 2.4;
    const z = Math.sin(a) * 2.4;
    wedgeAdd(add, `AAH_Fountain_SatelliteCrystal_${i + 1}`, [x, 51.7 + (i % 2) * 0.5, z], [0.7, 1.6, 0.7], i % 2 ? palette.cyan : palette.goldLight, { yaw: a, material: 288, collide: false });
  }
  for (let i = 0; i < 8; i += 1) {
    const a = Math.PI * 2 * i / 8;
    const x = Math.cos(a) * 5.05;
    const z = Math.sin(a) * 5.05;
    column(add, `AAH_Fountain_Spout_${i + 1}`, x, z, 49.25, 1.2, 0.46, palette.gold, { material: 512 });
    ballAdd(add, `AAH_Fountain_Lantern_${i + 1}`, [x * 1.18, 49.7, z * 1.18], 0.55, palette.cyan, { neon: true, collide: false, children: [light(palette.cyan, 0.45, 7)] });
  }
});

model("AAH_StonePaths", (add) => {
  const destinations = [
    { name: "North", x: 0, z: -38 },
    { name: "Southwest", x: -32.91, z: 19 },
    { name: "Southeast", x: 32.91, z: 19 },
  ];
  for (const target of destinations) {
    const len = Math.hypot(target.x, target.z);
    const ux = target.x / len; const uz = target.z / len;
    const angle = Math.atan2(-uz, ux);
    for (let i = 0; i < 8; i += 1) {
      const d = 19.2 + i * 2.55;
      const side = (i % 2 ? 0.24 : -0.24);
      const x = ux * d - uz * side;
      const z = uz * d + ux * side;
      ellipsoidAdd(add, `AAH_Path_${target.name}_Stone_${i + 1}`, [x, 48.36, z], [3.1 + (i % 3) * 0.3, 0.3, 2.65 + (i % 2) * 0.35], i % 3 ? palette.stone : palette.stoneDark, { yaw: angle, material: 800 });
      if (i === 2 || i === 6) {
        for (const sideSign of [-1, 1]) {
          const sx = x - uz * sideSign * 3.1;
          const sz = z + ux * sideSign * 3.1;
          ellipsoidAdd(add, `AAH_Path_${target.name}_EdgeStone_${i}_${sideSign}`, [sx, 48.2, sz], [1.35, 0.42, 1], palette.rockLight, { yaw: angle, material: 800 });
        }
      }
      if (i === 4) {
        for (const sideSign of [-1, 1]) {
          const lx = x - uz * sideSign * 4;
          const lz = z + ux * sideSign * 4;
          column(add, `AAH_Path_${target.name}_Lantern_${i}_${sideSign}_Post`, lx, lz, 48.35, 2.6, 0.35, palette.wood, { material: 512 });
          ballAdd(add, `AAH_Path_${target.name}_Lantern_${i}_${sideSign}_Glow`, [lx, 50.85, lz], 0.65, palette.goldLight, { neon: true, collide: false, children: [light([1, 0.78, 0.5], 0.32, 7)] });
        }
      }
    }
  }
});

model("AAH_ThreeAnimePortals", (add) => {
  const portals = [
    { name: "Purple", x: 0, z: -38, color: palette.violet, trim: palette.goldLight, glow: [0.57, 0.38, 0.76] },
    { name: "Gold", x: -32.91, z: 19, color: palette.gold, trim: palette.cream, glow: [0.86, 0.67, 0.36] },
    { name: "Blue", x: 32.91, z: 19, color: palette.blue, trim: palette.cyan, glow: [0.38, 0.65, 0.76] },
  ];
  for (const portal of portals) {
    const rad = Math.atan2(portal.z, portal.x);
    const tangent = [-Math.sin(rad), Math.cos(rad)];
    const at = (across, y, depth = 0) => [portal.x + tangent[0] * across + Math.cos(rad) * depth, y, portal.z + tangent[1] * across + Math.sin(rad) * depth];
    const baseY = 48.4;
    const prefix = `AAH_Portal_${portal.name}`;
    const portalYaw = -rad - Math.PI / 2;
    // Stone threshold, carved column bases and a rounded oval energy aperture.
    block(add, `${prefix}_Threshold`, at(0, baseY + 0.2), [12.2, 0.42, 3.1], palette.stoneDark, { yaw: portalYaw, material: 800 });
    const leftFoot = at(-4.25, baseY + 0.52);
    const rightFoot = at(4.25, baseY + 0.52);
    disc(`${prefix}_LeftColumnFoot`, leftFoot, 3.2, 0.55, palette.stone, { material: 800 });
    disc(`${prefix}_RightColumnFoot`, rightFoot, 3.2, 0.55, palette.stone, { material: 800 });
    column(add, `${prefix}_LeftColumn`, leftFoot[0], leftFoot[2], baseY + 0.75, 8.1, 1.45, portal.color, { material: 800 });
    column(add, `${prefix}_RightColumn`, rightFoot[0], rightFoot[2], baseY + 0.75, 8.1, 1.45, portal.color, { material: 800 });
    for (const [side, point] of [["Left", leftFoot], ["Right", rightFoot]]) {
      for (let band = 0; band < 2; band += 1) {
        const y = baseY + 2.1 + band * 2.35;
        disc(`${prefix}_${side}ColumnBand_${band + 1}`, [point[0], y, point[2]], 1.88, 0.42, portal.trim, { material: 800 });
      }
      wedgeAdd(add, `${prefix}_${side}Buttress`, at(side === "Left" ? -5.25 : 5.25, baseY + 3.3, 0.45), [2.1, 4.8, 1.3], portal.color, { yaw: portalYaw, material: 800 });
    }
    part(`${prefix}_EnergyHalo`, at(0, baseY + 5, 0.6), [7.8, 9.5, 0.38], portal.glow, { yaw: portalYaw, shape: 1, neon: true, transparency: 0.53, collide: false, children: [light(portal.glow, 0.72, 16)] });
    for (let bead = 0; bead <= 6; bead += 1) {
      const a = Math.PI * bead / 6;
      const across = Math.cos(a) * 5.25;
      const y = baseY + 5.1 + Math.sin(a) * 4.8;
      ballAdd(add, `${prefix}_ArchBead_${String(bead + 1).padStart(2, "0")}`, at(across, y, 0.95), 1.05 + (bead % 2) * 0.2, bead % 2 ? portal.trim : palette.stone, { collide: false });
    }
    block(add, `${prefix}_CrownBeam`, at(0, baseY + 9.4), [9.8, 0.9, 2], portal.trim, { yaw: portalYaw, material: 800 });
    // Distinct silhouettes: layered shrine eaves, an asymmetric crystal crown, and tide-like blue fins.
    if (portal.name === "Purple") {
      wedgeAdd(add, `${prefix}_LeftEave`, at(-2.4, baseY + 10.1), [5.2, 1.05, 2.8], portal.color, { yaw: portalYaw, material: 800 });
      wedgeAdd(add, `${prefix}_RightEave`, at(2.4, baseY + 10.1), [5.2, 1.05, 2.8], portal.color, { yaw: portalYaw + Math.PI, material: 800 });
      wedgeAdd(add, `${prefix}_CrownCrystal`, at(0, baseY + 11.3, 0.2), [2.2, 2.3, 1.8], palette.cyan, { material: 288, collide: false });
    } else if (portal.name === "Gold") {
      wedgeAdd(add, `${prefix}_LeftRoofWing`, at(-3.2, baseY + 10.1), [5.2, 1.4, 3.2], portal.trim, { yaw: portalYaw, material: 800 });
      wedgeAdd(add, `${prefix}_RightRoofWing`, at(3.2, baseY + 10.1), [5.2, 1.4, 3.2], portal.trim, { yaw: portalYaw + Math.PI, material: 800 });
      block(add, `${prefix}_SunCrest`, at(0, baseY + 11.2, 0.2), [2.4, 1.8, 0.7], portal.color, { yaw: portalYaw, material: 800 });
    } else {
      for (const side of [-1, 1]) {
        wedgeAdd(add, `${prefix}_TideFin_${side < 0 ? "L" : "R"}`, at(side * 3.2, baseY + 10.6, 0.1), [2.5, 4.6, 1.8], portal.color, { yaw: portalYaw + side * 0.18, material: 800 });
      }
      ballAdd(add, `${prefix}_TidePearl`, at(0, baseY + 11.5, 0.3), 1.4, palette.cyan, { neon: true, collide: false });
    }
    for (const side of [-1, 1]) {
      const orb = at(side * 5.25, baseY + 5.1, 1.15);
      ballAdd(add, `${prefix}_${side < 0 ? "Left" : "Right"}Beacon`, orb, 0.6, portal.glow, { neon: true, collide: false, children: [light(portal.glow, 0.35, 7)] });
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
    [21, -36.4], [42, 0], [21, 36.4],
    [-21, 36.4], [-42, 0], [-21, -36.4],
  ];
  trees.forEach(([x, z], index) => {
    const i = index + 1;
    const height = 8.5 + (index % 3) * 0.8;
    const leanX = Math.sin(i * 2.3) * 1.6;
    const leanZ = Math.cos(i * 1.7) * 1.4;
    cylinderAlong(add, `AAH_CherryTree_${i}_Trunk`, [x, 48.1, z], [x + leanX, 48.1 + height, z + leanZ], 1.15, palette.bark, { material: 512 });
    for (let branch = 0; branch < 3; branch += 1) {
      const a = branch * Math.PI * 2 / 3 + i * 0.37;
      const branchY = 53.5 + (branch % 2) * 1.25;
      const start = [x + leanX * 0.62, branchY, z + leanZ * 0.62];
      const end = [x + leanX + Math.cos(a) * 3.8, branchY + 3 + (branch % 2) * 0.45, z + leanZ + Math.sin(a) * 3.8];
      cylinderAlong(add, `AAH_CherryTree_${i}_Branch_${branch + 1}`, start, end, 0.52, palette.bark, { material: 512 });
    }
    for (let root = 0; root < 3; root += 1) {
      const a = root * Math.PI * 2 / 3 + i * 0.4;
      cylinderAlong(add, `AAH_CherryTree_${i}_Root_${root + 1}`, [x, 48.25, z], [x + Math.cos(a) * 2.1, 48.18, z + Math.sin(a) * 2.1], 0.42, palette.wood, { material: 512 });
    }
    const crownY = 58.6 + (index % 2) * 0.8;
    const offsets = [[0, 0, 0], [-2.45, 0.1, 0.9], [2.2, -0.25, 0.7], [-0.7, 0.15, -2.35], [1.15, 0.4, 2.25]];
    offsets.slice(0, 4).forEach(([ox, oy, oz], crown) => {
      ellipsoidAdd(add, `AAH_CherryTree_${i}_BlossomCloud_${crown + 1}`, [x + leanX + ox, crownY + oy, z + leanZ + oz], [4.3 + (crown % 2) * 0.55, 3.4 + (crown % 3) * 0.35, 4.1 + ((crown + 1) % 3) * 0.45], crown % 2 ? palette.pink : palette.pinkLight, { collide: false });
    });
    for (let blossom = 0; blossom < 4; blossom += 1) {
      const a = blossom * Math.PI * 2 / 4 + i;
      ballAdd(add, `AAH_CherryTree_${i}_PetalCluster_${blossom + 1}`, [x + leanX + Math.cos(a) * 3.45, crownY + (blossom % 2) * 0.8, z + leanZ + Math.sin(a) * 3.45], 0.85, blossom % 2 ? palette.pink : palette.pinkLight, { collide: false });
    }
  });
});

model("AAH_CrystalGarden", (add) => {
  const clusters = [[25, 0], [12.5, 21.65], [-12.5, 21.65], [-25, 0], [-12.5, -21.65], [12.5, -21.65]];
  clusters.forEach(([x, z], ci) => {
    const color = ci % 3 === 0 ? palette.violet : ci % 3 === 1 ? palette.cyan : palette.blue;
    for (let j = 0; j < 3; j += 1) {
      const dx = (j - 1) * 0.72;
      const h = 1.9 + ((ci + j) % 3) * 0.7;
      wedgeAdd(add, `AAH_CrystalCluster_${ci + 1}_Shard_${j + 1}`, [x + dx, 48.45 + h / 2, z + (j % 2) * 0.3], [0.65, h, 0.72], j === 1 ? palette.cyan : color, { yaw: j * 1.2, material: 288, collide: false });
    }
    ellipsoidAdd(add, `AAH_CrystalCluster_${ci + 1}_Foot`, [x, 48.28, z], [2.2, 0.38, 1.8], palette.stoneDark, { material: 800 });
  });
  for (let i = 0; i < 8; i += 1) {
    const a = i * Math.PI * 2 / 8 + Math.PI / 8;
    const x = Math.cos(a) * 46;
    const z = Math.sin(a) * 46;
    column(add, `AAH_EdgeLantern_${String(i + 1).padStart(2, "0")}_Post`, x, z, 48, 1.4, 0.34, palette.wood, { material: 512 });
    ellipsoidAdd(add, `AAH_EdgeLantern_${String(i + 1).padStart(2, "0")}_Body`, [x, 49.55, z], [1.05, 1.25, 1.05], palette.goldLight, { collide: false, children: [light([1, 0.82, 0.62], 0.32, 8)] });
    disc(`AAH_EdgeLantern_${String(i + 1).padStart(2, "0")}_Cap`, [x, 50.25, z], 1.45, 0.24, palette.wood, { material: 512 });
  }
});

model("AAH_SocialCorners", (add) => {
  const benchPoints = [[-15, -23], [15, -23], [-15, 23], [15, 23]];
  benchPoints.forEach(([x, z], i) => {
    const yaw = (i % 2) * Math.PI / 2;
    block(add, `AAH_Bench_${i + 1}_Seat`, [x, 48.45, z], [4.5, 0.38, 1.25], palette.woodLight, { yaw, material: 512 });
    for (let slat = 0; slat < 3; slat += 1) {
      block(add, `AAH_Bench_${i + 1}_BackSlat_${slat + 1}`, [x, 49.35 + slat * 0.48, z - 0.52], [4.5, 0.31, 0.3], palette.wood, { yaw, material: 512 });
    }
    for (const side of [-1, 1]) column(add, `AAH_Bench_${i + 1}_Leg_${side < 0 ? "L" : "R"}`, x + side * 1.62, z, 47.95, 0.55, 0.34, palette.wood, { material: 512 });
  });
  const stations = [
    { name: "Summon", x: 24, z: -22, color: palette.violet },
    { name: "Shop", x: 34, z: -9, color: palette.gold },
    { name: "Missions", x: 0, z: 31, color: palette.teal },
    { name: "Rankings", x: -28, z: -17, color: palette.blue },
  ];
  for (const station of stations) {
    const { name, x, z, color } = station;
    const prefix = `AAH_Station_${name}`;
    disc(`${prefix}_Foundation`, [x, 48.14, z], 11, 0.48, palette.stoneDark, { material: 800 });
    disc(`${prefix}_Paving`, [x, 48.4, z], 9.2, 0.12, palette.stone, { material: 800 });
    disc(`${prefix}_InnerMark`, [x, 48.48, z], 6.6, 0.1, color, { material: 800 });
    for (const [post, px, pz] of [["NW", -2.6, -2.3], ["NE", 2.6, -2.3], ["SW", -2.6, 2.3], ["SE", 2.6, 2.3]]) {
      const postX = x + px;
      const postZ = z + pz;
      column(add, `${prefix}_${post}_Pillar`, postX, postZ, 48.5, 4.65, 0.62, palette.wood, { material: 512 });
      disc(`${prefix}_${post}_Capital`, [postX, 52.9, postZ], 1.05, 0.35, color, { material: 800 });
    }
    if (name === "Summon") {
      for (const side of [-1, 1]) wedgeAdd(add, `${prefix}_ShrineRoof_${side < 0 ? "L" : "R"}`, [x + side * 2.4, 53.8, z], [5.8, 1.2, 4.8], palette.woodLight, { yaw: side * 0.12, material: 512 });
      block(add, `${prefix}_Ridge`, [x, 54.55, z], [1.1, 0.65, 5.2], palette.gold, { material: 512 });
      wedgeAdd(add, `${prefix}_OfferingStone`, [x, 49.5, z], [3.2, 1.2, 2.8], palette.stoneDark, { material: 800 });
      ellipsoidAdd(add, `${prefix}_FutureCrystalAnchor`, [x, 52.4, z], [1.6, 2.2, 1.55], palette.cyan, { neon: true, collide: false, children: [light(palette.cyan, 0.45, 8)] });
    } else if (name === "Shop") {
      wedgeAdd(add, `${prefix}_AwningLeft`, [x - 2.1, 53.25, z], [5.2, 1, 4.5], palette.gold, { yaw: Math.PI / 2, material: 512 });
      wedgeAdd(add, `${prefix}_AwningRight`, [x + 2.1, 53.25, z], [5.2, 1, 4.5], palette.cream, { yaw: -Math.PI / 2, material: 512 });
      block(add, `${prefix}_SignBoard`, [x, 51.8, z - 2.5], [3.8, 1.7, 0.3], palette.wood, { material: 512 });
      disc(`${prefix}_SignSeal`, [x, 52.05, z - 2.72], 1.25, 0.18, palette.gold, { material: 800 });
    } else if (name === "Missions") {
      block(add, `${prefix}_ToriiCrossbeam`, [x, 54.4, z], [8.6, 0.75, 1.15], palette.red, { material: 512 });
      wedgeAdd(add, `${prefix}_ToriiRoofWing_L`, [x - 3.2, 54.95, z], [3.6, 0.75, 2.2], palette.wood, { yaw: Math.PI / 2, material: 512 });
      wedgeAdd(add, `${prefix}_ToriiRoofWing_R`, [x + 3.2, 54.95, z], [3.6, 0.75, 2.2], palette.wood, { yaw: -Math.PI / 2, material: 512 });
      block(add, `${prefix}_ScrollFrame`, [x, 52.1, z - 2.25], [2.7, 2.6, 0.28], palette.gold, { material: 512 });
      block(add, `${prefix}_Scroll`, [x, 52.1, z - 2.43], [2.1, 2, 0.12], palette.cream, { collide: false });
    } else {
      block(add, `${prefix}_RankingTablet`, [x, 52.15, z - 2.5], [5.6, 5.2, 0.65], palette.stoneDark, { material: 800 });
      wedgeAdd(add, `${prefix}_TabletCrown`, [x, 55.15, z - 2.5], [3, 1.4, 1.5], palette.gold, { material: 800 });
      for (let rank = 0; rank < 3; rank += 1) {
        disc(`${prefix}_RankMedallion_${rank + 1}`, [x + (rank - 1) * 1.45, 52.5 - rank * 0.7, z - 2.88], 0.72, 0.14, [palette.goldLight, palette.stone, palette.woodLight][rank], { material: 800 });
      }
    }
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
      if (i % 2 === 0) block(add, `AAH_Skyship_RailPost_${side}_${i}`, [x, deckY + 1.35, cz + side * 4.5], [0.42, 1.8, 0.42], originalSkyshipColors.gold, { material: 512 });
    }
  }
  // Two masts and three stylized canvas sails.
  for (const [mastIndex, x, mastHeight] of [[1, cx - 7, 16], [2, cx + 7, 13]]) {
    block(add, `AAH_Skyship_Mast_${mastIndex}`, [x, deckY + mastHeight / 2, cz], [0.85, mastHeight, 0.85], palette.wood, { material: 512 });
    block(add, `AAH_Skyship_Yard_${mastIndex}_Upper`, [x, deckY + mastHeight * 0.72, cz], [0.65, 0.55, 11], palette.woodLight, { material: 512 });
    block(add, `AAH_Skyship_Yard_${mastIndex}_Lower`, [x, deckY + mastHeight * 0.39, cz], [0.6, 0.5, 9], palette.woodLight, { material: 512 });
    block(add, `AAH_Skyship_Sail_${mastIndex}_Upper`, [x, deckY + mastHeight * 0.59, cz], [0.22, mastHeight * 0.26, 8.1], originalSkyshipColors.cream, { collide: false });
    block(add, `AAH_Skyship_Sail_${mastIndex}_Lower`, [x, deckY + mastHeight * 0.25, cz], [0.2, mastHeight * 0.2, 6.7], [0.9, 0.79, 0.58], { collide: false });
    block(add, `AAH_Skyship_SailStripe_${mastIndex}`, [x + 0.14, deckY + mastHeight * 0.59, cz], [0.12, 0.28, 8.05], originalSkyshipColors.red, { collide: false });
  }
  block(add, "AAH_Skyship_Figurehead", [cx + 23.5, deckY + 0.8, cz], [1.8, 2.5, 1.8], originalSkyshipColors.gold, { material: 512 });
  ballAdd(add, "AAH_Skyship_CompassEmblem", [cx + 24, deckY + 2.2, cz], 1.05, originalSkyshipColors.goldLight, { neon: true, collide: false });
  block(add, "AAH_Skyship_CaptainsCabin", [cx - 15, deckY + 1.2, cz], [8, 2.8, 6.2], palette.woodLight, { material: 512 });
  block(add, "AAH_Skyship_CabinRoof", [cx - 15, deckY + 3, cz], [9.2, 0.6, 7.2], originalSkyshipColors.red, { material: 512 });
  block(add, "AAH_Skyship_PennantPole", [cx - 18, deckY + 8.2, cz], [0.3, 5.4, 0.3], originalSkyshipColors.gold, { material: 512 });
  wedgeAdd(add, "AAH_Skyship_CompassPennant", [cx - 17.2, deckY + 9.2, cz], [3.3, 1.8, 0.18], originalSkyshipColors.red, { collide: false });
  for (const side of [-1, 1]) {
    block(add, `AAH_Skyship_HullBand_${side}`, [cx, deckY - 1.7, cz + side * 5.1], [28, 0.45, 0.35], originalSkyshipColors.gold, { material: 512 });
  }
});

model("AAH_DistantFloatingIsles", (add) => {
  const islands = [
    { x: -75, y: 39, z: -65, d: 22 },
    { x: -20, y: 35, z: -100, d: 19 },
    { x: 40, y: 40, z: -105, d: 22 },
    { x: 92, y: 36, z: -65, d: 18 },
  ];
  islands.forEach((isle, i) => {
    disc(`AAH_DistantIsle_${i + 1}_GrassCap`, [isle.x, isle.y, isle.z], isle.d - 2, 0.8, palette.grass, { material: 1280 });
    for (let lobe = 0; lobe < 4; lobe += 1) {
      const a = lobe * Math.PI * 2 / 4 + i * 0.13;
      const r = isle.d * (0.28 + (lobe % 2) * 0.04);
      ellipsoidAdd(add, `AAH_DistantIsle_${i + 1}_TurfLobe_${lobe + 1}`, [isle.x + Math.cos(a) * r, isle.y + 0.35, isle.z + Math.sin(a) * r], [isle.d * 0.42, 0.65, isle.d * 0.35], lobe % 3 ? palette.grass : palette.grassLight, { collide: false, material: 1280 });
    }
    for (let j = 0; j < 6; j += 1) {
      const a = j * Math.PI * 2 / 6 + i * 0.19;
      const r = isle.d * (0.28 + (j % 3) * 0.045);
      ellipsoidAdd(add, `AAH_DistantIsle_${i + 1}_Boulder_${j + 1}`, [isle.x + Math.cos(a) * r, isle.y - 2.2 - (j % 3) * 1.15, isle.z + Math.sin(a) * r], [3.8 + (j % 2), 4.4 + (j % 3), 3.5 + (j % 2)], j % 2 ? palette.rock : palette.rockLight, { shape: 1, yaw: a, material: 1024 });
    }
    for (let spur = 0; spur < 3; spur += 1) {
      const a = spur * Math.PI * 2 / 3 + i * 0.2;
      wedgeAdd(add, `AAH_DistantIsle_${i + 1}_UndersideSpur_${spur + 1}`, [isle.x + Math.cos(a) * isle.d * 0.2, isle.y - 5 - (spur % 2), isle.z + Math.sin(a) * isle.d * 0.2], [isle.d * 0.3, 7 + (spur % 3), isle.d * 0.22], palette.rock, { yaw: a, material: 1024 });
    }
    wedgeAdd(add, `AAH_DistantIsle_${i + 1}_Crystal`, [isle.x, isle.y + 2.5, isle.z], [1.4, 3.4, 1.3], i % 2 ? palette.violet : palette.cyan, { material: 288, collide: false });
  });
});

model("AAH_FallProtection", (add) => {
  // Invisible segmented guard ring follows the expanded 100-stud island.
  for (let i = 0; i < 36; i += 1) {
    const a = i * Math.PI * 2 / 36;
    const x = Math.cos(a) * 49.4; const z = Math.sin(a) * 49.4;
    const tangentYaw = -a - Math.PI / 2;
    block(add, `AAH_InvisibleGuard_${String(i + 1).padStart(2, "0")}`, [x, 53.95, z], [9.6, 12, 0.35], [1, 1, 1], { yaw: tangentYaw, transparency: 1, collide: true, touch: false, query: false });
  }
  block(add, "AAH_InvisibleFallCatch", [35, 13, -12], [190, 2, 150], [1, 1, 1], { transparency: 1, collide: true, touch: false, query: false });
  // Retain the tested spawn on open turf just beyond the enlarged plaza rim.
  part("AAH_IntegratedSpawn", [19, 48.04, 0], [3.2, 0.28, 3.2], palette.gold, { spawn: true, material: 800 });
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
