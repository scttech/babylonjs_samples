// What a weapon is, as data. A weapon is more than its shape: it also says *how it is held*. That is its **grip**: where the hand goes on it, which way it
// points out of the fist, and whether it needs one hand or two. Games keep all of that with the weapon, in a table, so that "equip the spear" is one
// lookup and not a pile of special cases. This file is that table and the sums on it, with no scene in it. See ../tests/weapons.tests.js.

// The ways of holding something, in a table. Each says how many hands it takes, and which slots (the main hand, the off hand) it can be in.
// *Main* is the hand the character favours, and *off* is the other one.
const STANCES = {
  oneHand: { label: "One hand", hands: 1, slots: ["main", "off"] },
  twoHand: { label: "Two hands", hands: 2, slots: ["main"] },
  shield: { label: "Shield arm", hands: 1, slots: ["off"] },
  carry: { label: "Carried", hands: 1, slots: ["main", "off"] },
};

// The slots, and which hand each is in for a right-handed and a left-handed character.
const SLOTS = ["main", "off"];
const HANDEDNESS = {
  right: { label: "Right-handed", main: "rightHand", off: "leftHand", side: { main: "right", off: "left" } },
  left: { label: "Left-handed", main: "leftHand", off: "rightHand", side: { main: "left", off: "right" } },
};

// A grip is an offset (see sockets.js) for the **right** hand: the weapon's own origin is the middle of the part you hold, so the grip is where that
// middle goes in the hand, and how the weapon is turned from the way the hand points. In these hands the socket's y axis runs along the fingers, so
// a weapon with no turn points down the fingers, at the floor. A rotation about x of -90 degrees turns it to point forward (measured: along
// 0.26, 0.36, 0.89 in the world, which is forward and a little up), and -135 degrees tilts it up to about 45 degrees above forward, which is how a
// weapon is held with the arm at the side. The turns of the other weapons were found the same way: by trying them and looking.
//
// `offGrip` (two-handed weapons) is a second place to hold it: a point, in the weapon's own coordinates, where the other hand goes.
// `throwable` says whether it can be let go of and thrown.
const WEAPONS = [
  {
    id: "sword",
    label: "Sword",
    stance: "oneHand",
    throwable: false,
    grip: { position: { x: -0.025, y: 0.075, z: 0 }, rotation: { x: -135, y: 0, z: 0 }, scale: 1 },
    offGrip: null,
  },
  {
    id: "axe",
    label: "Axe",
    stance: "oneHand",
    throwable: true,
    grip: { position: { x: -0.025, y: 0.075, z: 0 }, rotation: { x: -135, y: 0, z: 0 }, scale: 1 },
    offGrip: null,
  },
  {
    id: "spear",
    label: "Spear",
    stance: "twoHand",
    throwable: true,
    grip: { position: { x: -0.025, y: 0.075, z: 0 }, rotation: { x: -150, y: 0, z: 0 }, scale: 1 },
    offGrip: { x: 0, y: 0.5, z: 0 },
  },
  {
    id: "shield",
    label: "Shield",
    stance: "shield",
    throwable: false,
    grip: { position: { x: -0.03, y: -0.02, z: 0 }, rotation: { x: 0, y: 90, z: 0 }, scale: 1 },
    offGrip: null,
  },
  {
    id: "rock",
    label: "Rock",
    stance: "carry",
    throwable: true,
    grip: { position: { x: -0.04, y: 0.08, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: 1 },
    offGrip: null,
  },
];

// The weapon with an id, or null.
function findWeapon(id) {
  return WEAPONS.find((weapon) => weapon.id === id) || null;
}

// Whether a weapon can go in a slot.
function fitsSlot(weapon, slot) {
  return !!weapon && Object.hasOwn(STANCES, weapon.stance) && STANCES[weapon.stance].slots.includes(slot);
}

// A grip as it must be for the **left** hand. The left hand's axes are the right hand's, mirrored, so the same offset would put the weapon in the wrong
// place: it has to be mirrored too. The axes of the hands are mirror images with the x axis reversed (the right hand's x comes out of the back of the
// hand, and so does the left's, which is not the mirror of the right's but its opposite), so a position mirrors as (-x, y, z). A turn about an axis
// that lies in the mirror (y and z) goes the other way round, and a turn about the axis that is across it (x) is the same: (rx, -ry, -rz). The size is
// the same.
function mirrorOffset(offset) {
  return {
    position: { x: -offset.position.x, y: offset.position.y, z: offset.position.z },
    rotation: { x: offset.rotation.x, y: -offset.rotation.y, z: -offset.rotation.z },
    scale: offset.scale,
  };
}

// The offset that holds a weapon in a hand of a side ("right" or "left").
function gripFor(weapon, side) {
  const offset = makeOffset(weapon.grip);
  return side === "left" ? mirrorOffset(offset) : offset;
}

// The mirror of a point in the weapon's own coordinates is the same point, because a weapon is not mirrored when it goes in the left hand: its
// *grip* is. (The off-grip point is a place on the weapon.) This is only here so that it is said.
function offGripPoint(weapon) {
  return weapon.offGrip ? { ...weapon.offGrip } : null;
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { STANCES, SLOTS, HANDEDNESS, WEAPONS, findWeapon, fitsSlot, mirrorOffset, gripFor, offGripPoint };
} else {
  Object.assign(window, { STANCES, SLOTS, HANDEDNESS, WEAPONS, findWeapon, fitsSlot, mirrorOffset, gripFor, offGripPoint });
}
