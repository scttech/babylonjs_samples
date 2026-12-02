// The shapes of the weapons, made in code from simple parts. Each is made at its real size in **metres**, with its origin at **the middle of the part that is
// held**, because that is the point that goes in the hand (see the grips in weapons.js), and with the weapon pointing along +y. The handles are **chunky**
// on purpose: these hands are open (the characters have no finger bones to close them), so a thick handle that passes through the palm and covers
// where the fingers would be is the cheapest way to make a hand look as though it holds something. See ../tests/weaponmodels.tests.js.

// A coloured cylinder along +y from `bottom` to `top`.
function rod(scene, name, bottom, top, diameter, color) {
  const mesh = BABYLON.MeshBuilder.CreateCylinder(name, { height: top - bottom, diameter, tessellation: 14 }, scene);
  mesh.position.y = (bottom + top) / 2;
  mesh.material = propMaterial(scene, `${name}-material`, color);
  return mesh;
}

// A coloured box, centred at (x, y, z).
function slab(scene, name, size, at, color) {
  const mesh = BABYLON.MeshBuilder.CreateBox(name, { width: size.x, height: size.y, depth: size.z }, scene);
  mesh.position.set(at.x, at.y, at.z);
  mesh.material = propMaterial(scene, `${name}-material`, color);
  return mesh;
}

// A coloured ball, centred at (x, y, z).
function ball(scene, name, diameter, at, color) {
  const mesh = BABYLON.MeshBuilder.CreateSphere(name, { diameter }, scene);
  mesh.position.set(at.x, at.y, at.z);
  mesh.material = propMaterial(scene, `${name}-material`, color);
  return mesh;
}

const STEEL = new BABYLON.Color3(0.75, 0.78, 0.82);
const WOOD = new BABYLON.Color3(0.45, 0.28, 0.14);
const LEATHER = new BABYLON.Color3(0.3, 0.18, 0.1);
const GOLD = new BABYLON.Color3(0.85, 0.65, 0.2);

// What it takes to build each weapon: a function that makes its meshes. The table is keyed by the ids of weapons.js.
const WEAPON_BUILDERS = {
  sword(scene) {
    return [
      rod(scene, "weapon-sword-handle", -0.07, 0.07, 0.04, LEATHER),
      ball(scene, "weapon-sword-pommel", 0.06, { x: 0, y: -0.08, z: 0 }, GOLD),
      slab(scene, "weapon-sword-guard", { x: 0.16, y: 0.02, z: 0.04 }, { x: 0, y: 0.08, z: 0 }, GOLD),
      slab(scene, "weapon-sword-blade", { x: 0.05, y: 0.8, z: 0.012 }, { x: 0, y: 0.49, z: 0 }, STEEL),
    ];
  },
  axe(scene) {
    return [
      rod(scene, "weapon-axe-shaft", -0.15, 0.5, 0.04, WOOD),
      slab(scene, "weapon-axe-head", { x: 0.2, y: 0.17, z: 0.03 }, { x: 0.1, y: 0.42, z: 0 }, STEEL),
      slab(scene, "weapon-axe-back", { x: 0.05, y: 0.09, z: 0.04 }, { x: -0.04, y: 0.42, z: 0 }, STEEL),
    ];
  },
  spear(scene) {
    const head = BABYLON.MeshBuilder.CreateCylinder("weapon-spear-head", { height: 0.3, diameterTop: 0, diameterBottom: 0.08, tessellation: 14 }, scene);
    head.position.y = 1.45;
    head.material = propMaterial(scene, "weapon-spear-head-material", STEEL);
    return [rod(scene, "weapon-spear-shaft", -0.6, 1.3, 0.04, WOOD), head];
  },
  shield(scene) {
    const face = BABYLON.MeshBuilder.CreateCylinder("weapon-shield-face", { height: 0.04, diameter: 0.42, tessellation: 24 }, scene);
    face.rotation.x = Math.PI / 2; // a disc that faces along z
    face.position.set(0, 0, 0.04);
    face.material = propMaterial(scene, "weapon-shield-face-material", new BABYLON.Color3(0.55, 0.2, 0.18));
    const boss = BABYLON.MeshBuilder.CreateSphere("weapon-shield-boss", { diameter: 0.14 }, scene);
    boss.position.set(0, 0, 0.08);
    boss.material = propMaterial(scene, "weapon-shield-boss-material", GOLD);
    return [face, boss, rod(scene, "weapon-shield-grip", -0.07, 0.07, 0.035, LEATHER)];
  },
  rock(scene) {
    const rock = BABYLON.MeshBuilder.CreateIcoSphere("weapon-rock-stone", { radius: 0.055, subdivisions: 1, flat: true }, scene);
    rock.material = propMaterial(scene, "weapon-rock-material", new BABYLON.Color3(0.42, 0.4, 0.37));
    return [rock];
  },
};

// The colours of the marks, by hand: blue for the main hand and orange for the off hand. A mark says where a hand goes on a weapon, and the colour says which hand.
const MARKER_COLORS = { main: new BABYLON.Color3(0.3, 0.6, 1), off: new BABYLON.Color3(1, 0.55, 0.15) };

// A small coloured ball, to mark a place on a weapon where a hand goes.
function gripMarker(scene, name, at, color) {
  const marker = BABYLON.MeshBuilder.CreateSphere(name, { diameter: 0.05 }, scene);
  marker.position.set(at.x, at.y, at.z);
  const material = new BABYLON.StandardMaterial(`${name}-material`, scene);
  material.emissiveColor = color;
  material.disableLighting = true;
  marker.material = material;
  marker.renderingGroupId = SKELETON_GROUP;
  return marker;
}

// Makes a weapon and gives back its node, with the meshes under it, and markers for its grip points (hidden until they are asked for), or null for an id that is
// not a weapon. The node is named for the weapon, and `gripMarkers` on it lists the markers.
function buildWeapon(id, scene) {
  const weapon = findWeapon(id);
  const build = Object.hasOwn(WEAPON_BUILDERS, id) ? WEAPON_BUILDERS[id] : null;
  if (!weapon || !build) return null;
  const root = new BABYLON.TransformNode(`weapon-${id}`, scene);
  for (const mesh of build(scene)) mesh.parent = root;
  const markers = [gripMarker(scene, `weapon-${id}-grip-marker`, { x: 0, y: 0, z: 0 }, MARKER_COLORS.main.clone())];
  const off = offGripPoint(weapon);
  if (off) markers.push(gripMarker(scene, `weapon-${id}-off-marker`, off, MARKER_COLORS.off.clone()));
  markers.forEach((marker) => {
    marker.parent = root;
    marker.setEnabled(false);
  });
  root.getChildMeshes().forEach((mesh) => (mesh.isPickable = false));
  root.gripMarkers = markers;
  return root;
}

// Colours the mark of where a weapon is held for the hand that holds it. A weapon is built with its held mark blue, as for the main hand; in the off hand it is
// orange. (The second mark of a two-handed weapon is orange already, because that is where the off hand should go.) A slot that is not a hand changes nothing.
function markSlot(weapon, slot) {
  if (Object.hasOwn(MARKER_COLORS, slot)) weapon.gripMarkers[0].material.emissiveColor = MARKER_COLORS[slot].clone();
}

// The weapons as a library that a SocketRig can build from (see attach.js): it has the same two things that the library of props has.
const WEAPON_LIBRARY = { has: (id) => findWeapon(id) !== null && Object.hasOwn(WEAPON_BUILDERS, id), build: buildWeapon };

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { rod, slab, ball, WEAPON_BUILDERS, MARKER_COLORS, gripMarker, buildWeapon, markSlot, WEAPON_LIBRARY };
} else {
  Object.assign(window, { rod, slab, ball, WEAPON_BUILDERS, MARKER_COLORS, gripMarker, buildWeapon, markSlot, WEAPON_LIBRARY });
}
