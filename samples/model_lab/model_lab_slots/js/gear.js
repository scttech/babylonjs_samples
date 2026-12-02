// Gear: things that are carried and not held, and not worn as armour either. A backpack and a quiver hang on the **back**, which is a slot of its own. They are made in code from
// simple parts, the way the weapons are (see weaponmodels.js), and go in a socket on the spine, with the sockets of the Sockets tutorial: a rig with a library of its own.
// Each is a row in a table that says where it goes and how it is placed there. See ../tests/gear.tests.js.

// The gear. `socket` is the preset (see sockets.js) of the bone that it hangs on, and `offset` is where it is from that bone, as in sockets.js: metres along the socket's
// axes, degrees, and a size. These were found the way that the weapon grips were: by putting the gear on and looking from the side (see the test that says which way is back).
const GEAR = [
  { id: "backpack", label: "Backpack", slot: "back", socket: "back", offset: { position: { x: 0, y: -0.03, z: 0.16 }, rotation: { x: 0, y: 0, z: 0 }, scale: 0.8 } },
  { id: "quiver", label: "Quiver", slot: "back", socket: "back", offset: { position: { x: 0, y: 0, z: 0.16 }, rotation: { x: 0, y: 0, z: 20 }, scale: 1 } },
];

// The gear with an id, or null.
function findGear(id) {
  return GEAR.find((gear) => gear.id === id) || null;
}

// The shapes of the gear, in metres. Each has its own origin in the middle of itself, and its back (the side away from the body) toward +z.
const GEAR_BUILDERS = {
  backpack(scene) {
    return [
      slab(scene, "gear-backpack-body", { x: 0.3, y: 0.4, z: 0.14 }, { x: 0, y: 0, z: 0 }, LEATHER),
      slab(scene, "gear-backpack-flap", { x: 0.32, y: 0.12, z: 0.16 }, { x: 0, y: 0.15, z: 0 }, WOOD),
      slab(scene, "gear-backpack-roll", { x: 0.34, y: 0.1, z: 0.1 }, { x: 0, y: -0.25, z: 0.02 }, GOLD),
    ];
  },
  quiver(scene) {
    const arrows = [-0.03, 0, 0.03].map((x, i) => {
      const arrow = rod(scene, `gear-quiver-arrow-${i}`, 0.2, 0.42, 0.01, STEEL);
      arrow.position.x = x;
      return arrow;
    });
    return [rod(scene, "gear-quiver-tube", -0.25, 0.22, 0.1, LEATHER), ...arrows];
  },
};

// Makes a piece of gear and gives back its node, with the meshes under it, or null for an id that is not gear. Nothing about it can be picked with the pointer.
function buildGear(id, scene) {
  const build = Object.hasOwn(GEAR_BUILDERS, id) ? GEAR_BUILDERS[id] : null;
  if (!findGear(id) || !build) return null;
  const root = new BABYLON.TransformNode(`gear-${id}`, scene);
  for (const mesh of build(scene)) mesh.parent = root;
  root.getChildMeshes().forEach((mesh) => (mesh.isPickable = false));
  return root;
}

// The gear as a library that a SocketRig can build from (see attach.js): the same two things as the library of props and of weapons.
const GEAR_LIBRARY = { has: (id) => findGear(id) !== null && Object.hasOwn(GEAR_BUILDERS, id), build: buildGear };

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { GEAR, findGear, GEAR_BUILDERS, buildGear, GEAR_LIBRARY };
} else {
  Object.assign(window, { GEAR, findGear, GEAR_BUILDERS, buildGear, GEAR_LIBRARY });
}
