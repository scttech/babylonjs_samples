// What a socket is. A **socket** is a place on a bone where something can be held: a sword in a hand, a shield on an arm, a helmet on a head. It is not a thing that
// you can see; it is an invisible object that is fixed to a bone and moves with it, and whatever is put inside it goes where the bone goes. This file is the
// numbers of sockets, with no scene in it: the places that sockets are usually wanted, how far an offset can go, and the sum that makes a prop the
// right size and the right way round on a bone. See ../tests/sockets.tests.js.

// The limits of sockets, in one table. (A model's own bones are measured in whatever units it was made in, but a socket's offsets are always in metres.)
const SOCKET_LIMITS = {
  attachments: { max: 8 }, // props on one model at once
  axesLength: 0.15, // how long the lines that show a socket's directions are, in metres
};

// How far a prop can be moved, turned and scaled from where its socket is.
const OFFSET_LIMITS = {
  position: { min: -0.5, max: 0.5, step: 0.01, start: 0 }, // metres, along each of the socket's axes
  rotation: { min: -180, max: 180, step: 1, start: 0 }, // degrees, about each axis
  scale: { min: 0.1, max: 3, step: 0.05, start: 1 }, // times its own size
};

// The places on a body that sockets are usually wanted. Each says what it is called, and the names that a bone in that place might have: the Mixamo name first, and
// then the names that other tools use, so that a model that was not made in Mixamo can still be found.
const SOCKET_PRESETS = [
  { id: "rightHand", label: "Right hand", bones: ["RightHand", "hand.R", "Hand_R", "hand_r", "R_Hand"] },
  { id: "leftHand", label: "Left hand", bones: ["LeftHand", "hand.L", "Hand_L", "hand_l", "L_Hand"] },
  { id: "head", label: "Head", bones: ["Head", "head", "Head_01"] },
  { id: "back", label: "Back", bones: ["Spine2", "spine.003", "Spine_03", "chest", "Chest"] },
  { id: "hips", label: "Hips (belt)", bones: ["Hips", "pelvis", "Pelvis", "hips"] },
];

// The index of the bone that a preset means in a tree of bones (see bones.js), or -1 when the model has none of its names.
function resolvePreset(tree, preset) {
  for (const name of preset.bones) {
    const index = findBone(tree, name);
    if (index >= 0) return index;
  }
  return -1;
}

// The presets that a model can use, as { preset, index }.
function availablePresets(tree) {
  return SOCKET_PRESETS.map((preset) => ({ preset, index: resolvePreset(tree, preset) })).filter((found) => found.index >= 0);
}

// An offset as the lab keeps it: where (metres), how it is turned (degrees) and how big (times). Anything missing is the start, and each number is held between
// its limits.
function makeOffset(partial = {}) {
  const axis = (group, source = {}) => ({
    x: clampTo(OFFSET_LIMITS[group], source.x ?? OFFSET_LIMITS[group].start),
    y: clampTo(OFFSET_LIMITS[group], source.y ?? OFFSET_LIMITS[group].start),
    z: clampTo(OFFSET_LIMITS[group], source.z ?? OFFSET_LIMITS[group].start),
  });
  return {
    position: axis("position", partial.position),
    rotation: axis("rotation", partial.rotation),
    scale: clampTo(OFFSET_LIMITS.scale, partial.scale ?? OFFSET_LIMITS.scale.start),
  };
}

// An offset with some of its numbers changed: `change` can have position, rotation (each with any of x, y, z) and scale.
function changeOffset(offset, change) {
  return makeOffset({
    position: { ...offset.position, ...(change.position || {}) },
    rotation: { ...offset.rotation, ...(change.rotation || {}) },
    scale: change.scale ?? offset.scale,
  });
}

// Whether an offset is no offset at all.
function isRestingOffset(offset) {
  const start = makeOffset();
  return JSON.stringify(offset) === JSON.stringify(start);
}

// The scale that a socket must have so that whatever is inside it is the size it says it is. A bone's own world scale is whatever its model was made in (the lab's characters
// are made in centimetres and scaled by 0.01 to metres, so a bone's world scale is 0.01, and a prop a metre long that was put straight on it would be a centimetre).
// So the socket has the opposite: a hundred times. And there is a second thing to put right. Models from glTF files are loaded into a world that is
// *mirrored* (the file's handedness is turned into Babylon.js's), and the bones are inside that mirror, so a prop put on one would be a mirror image of itself, with
// its triangles inside out. A bone whose world matrix has a negative determinant is in the mirror, and the socket flips one axis (z) to undo it, which keeps
// the bone's own x and y directions and flips z.
function compensation(worldScale, mirrored) {
  const part = (value) => 1 / (Math.abs(value) > 1e-9 ? Math.abs(value) : 1);
  return { x: part(worldScale.x), y: part(worldScale.y), z: (mirrored ? -1 : 1) * part(worldScale.z) };
}

// Degrees as radians.
function degrees(value) {
  return (value * Math.PI) / 180;
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { SOCKET_LIMITS, OFFSET_LIMITS, SOCKET_PRESETS, resolvePreset, availablePresets, makeOffset, changeOffset, isRestingOffset, compensation, degrees };
} else {
  Object.assign(window, { SOCKET_LIMITS, OFFSET_LIMITS, SOCKET_PRESETS, resolvePreset, availablePresets, makeOffset, changeOffset, isRestingOffset, compensation, degrees });
}
