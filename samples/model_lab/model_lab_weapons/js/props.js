// Some things to put in a socket. Each is made in code from simple shapes, so that the lab has no files to load for this step, and each is made at a size in
// **metres**, with its own origin placed where it would be held: a stick has its end at the origin (so the hand holds the end of it), and a cube is around its
// middle. The pointer is a cone that points along +y, to show which way a socket's y axis goes. The list is a table, read by the panel and by the tests.
// See ../tests/props.tests.js.

// Makes a coloured shape that is lit like the rest of the scene.
function propMaterial(scene, name, color) {
  const material = new BABYLON.StandardMaterial(name, scene);
  material.diffuseColor = color;
  material.specularColor = new BABYLON.Color3(0.25, 0.25, 0.25);
  return material;
}

const PROPS = [
  {
    id: "stick",
    label: "Stick (1 m, held by its end)",
    build(scene) {
      const stick = BABYLON.MeshBuilder.CreateCylinder("prop-stick-shaft", { height: 1, diameter: 0.04, tessellation: 12 }, scene);
      stick.position.y = 0.5; // its end is at the origin and it points along +y
      stick.material = propMaterial(scene, "prop-stick-material", new BABYLON.Color3(0.6, 0.38, 0.18));
      return [stick];
    },
  },
  {
    id: "pointer",
    label: "Pointer (a cone along +y)",
    build(scene) {
      const cone = BABYLON.MeshBuilder.CreateCylinder("prop-pointer-cone", { height: 0.3, diameterTop: 0, diameterBottom: 0.08, tessellation: 16 }, scene);
      cone.position.y = 0.15; // its base is at the origin and its tip points along +y
      cone.material = propMaterial(scene, "prop-pointer-material", new BABYLON.Color3(0.9, 0.3, 0.25));
      return [cone];
    },
  },
  {
    id: "cube",
    label: "Cube (10 cm)",
    build(scene) {
      const cube = BABYLON.MeshBuilder.CreateBox("prop-cube-box", { size: 0.1 }, scene);
      cube.material = propMaterial(scene, "prop-cube-material", new BABYLON.Color3(0.3, 0.7, 0.95));
      return [cube];
    },
  },
  {
    id: "plate",
    label: "Plate (30 x 40 cm, a shield)",
    build(scene) {
      const plate = BABYLON.MeshBuilder.CreateBox("prop-plate-box", { width: 0.3, height: 0.4, depth: 0.03 }, scene);
      plate.material = propMaterial(scene, "prop-plate-material", new BABYLON.Color3(0.65, 0.65, 0.7));
      // A small knob on one face, so that it can be seen which side is which and whether it has been mirrored.
      const knob = BABYLON.MeshBuilder.CreateSphere("prop-plate-knob", { diameter: 0.06 }, scene);
      knob.parent = plate;
      knob.position.z = -0.03;
      knob.material = propMaterial(scene, "prop-plate-knob-material", new BABYLON.Color3(0.95, 0.75, 0.2));
      return [plate];
    },
  },
];

// The prop with an id, or null.
function findProp(id) {
  return PROPS.find((prop) => prop.id === id) || null;
}

// Makes a prop and gives back the node that holds it (a transform node with the prop's meshes under it), or null for an id that is not in the table. The
// shapes cannot be picked with the pointer, so that a click on one chooses a bone (the joint behind it) as it would without it.
function buildProp(id, scene) {
  const prop = findProp(id);
  if (!prop) return null;
  const root = new BABYLON.TransformNode(`prop-${id}`, scene);
  for (const mesh of prop.build(scene)) mesh.parent = root;
  root.getChildMeshes().forEach((mesh) => (mesh.isPickable = false));
  return root;
}

// The props as a library that a SocketRig can build from (see attach.js): it can say whether it has a thing, and make it. Anything that has these two can
// be put in a socket, which is how the weapons of the next tutorial use the same sockets.
const PROP_LIBRARY = { has: (id) => findProp(id) !== null, build: buildProp };


// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { propMaterial, PROPS, findProp, buildProp, PROP_LIBRARY };
} else {
  Object.assign(window, { propMaterial, PROPS, findProp, buildProp, PROP_LIBRARY });
}
