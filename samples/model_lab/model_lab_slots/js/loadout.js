// What a character is holding. A loadout has two **slots**, the main hand and the off hand, and a weapon goes in a slot: the loadout works out which hand that is
// (for a right-handed character the main hand is the right, and for a left-handed one it is the left), which bone, which grip (mirrored for the left hand), and puts
// it in a socket on that bone with the rig of the last tutorial. It also knows the rules: a two-handed weapon takes both hands, a shield can only be on the off
// arm. It has no buttons in it. See ../tests/loadout.tests.js.

class Loadout {
  // `rig` is a SocketRig made with the library of weapons (WEAPON_LIBRARY), and `tree` is the model's bones.
  constructor(rig, tree) {
    this.rig = rig;
    this.tree = tree;
    this.handedness = "right";
    this.slots = { main: null, off: null }; // each is null, or { weaponId, id } (id is the attachment's)
    this.markers = false;
  }

  // Which hand ("right" or "left") a slot is in, for the character's handedness.
  sideOf(slot) {
    return HANDEDNESS[this.handedness].side[slot];
  }

  // The index of the bone of the hand that a slot is in, or -1 if the model has no such bone.
  handBone(slot) {
    const preset = SOCKET_PRESETS.find((candidate) => candidate.id === HANDEDNESS[this.handedness][slot]);
    return preset ? resolvePreset(this.tree, preset) : -1;
  }

  // The weapon in a slot, or null.
  weaponIn(slot) {
    return this.slots[slot] ? findWeapon(this.slots[slot].weaponId) : null;
  }

  // Why a weapon cannot go in a slot right now, as a sentence, or null if it can.
  refusal(slot, weaponId) {
    const weapon = findWeapon(weaponId);
    if (!weapon) return "There is no such weapon.";
    if (!fitsSlot(weapon, slot)) return `${weapon.label} cannot be held in the ${slot} hand: it is a ${STANCES[weapon.stance].label.toLowerCase()} weapon.`;
    if (slot === "off") {
      const main = this.weaponIn("main");
      if (main && STANCES[main.stance].hands === 2) return `Both hands are on the ${main.label.toLowerCase()}: put it down first.`;
    }
    if (this.handBone(slot) < 0) return "This model has no hand bone to hold it with.";
    return null;
  }

  // Puts a weapon in a slot, in place of what was there. Answers { ok, reason }. A two-handed weapon in the main hand empties the off hand.
  equip(slot, weaponId) {
    const reason = this.refusal(slot, weaponId);
    if (reason) return { ok: false, reason };
    const weapon = findWeapon(weaponId);
    this.unequip(slot);
    if (STANCES[weapon.stance].hands === 2) this.unequip("off");
    const id = this.rig.attach(this.handBone(slot), weaponId);
    if (id === null) return { ok: false, reason: "The weapon could not be attached." };
    this.rig.setOffset(id, gripFor(weapon, this.sideOf(slot)));
    markSlot(this.rig.get(id).prop, slot);
    this.slots[slot] = { weaponId, id };
    this.showMarkers(this.markers);
    return { ok: true, reason: null };
  }

  // Takes what is in a slot away.
  unequip(slot) {
    const held = this.slots[slot];
    if (!held) return;
    this.rig.remove(held.id);
    this.slots[slot] = null;
  }

  // Changes which hand is the main one. What is held goes to the other hand, with its grip mirrored; whatever no longer fits is put down.
  setHandedness(handedness) {
    if (!Object.hasOwn(HANDEDNESS, handedness) || handedness === this.handedness) return;
    const before = { main: this.slots.main && this.slots.main.weaponId, off: this.slots.off && this.slots.off.weaponId };
    this.unequip("main");
    this.unequip("off");
    this.handedness = handedness;
    if (before.main) this.equip("main", before.main);
    if (before.off) this.equip("off", before.off);
  }

  // Shows or hides the marks on the weapons: where each hand goes, blue for the main hand and orange for the off hand (which, for a two-handed weapon, is where the
  // off hand should be).
  showMarkers(visible) {
    this.markers = !!visible;
    for (const slot of SLOTS) {
      const held = this.slots[slot];
      const item = held ? this.rig.get(held.id) : null;
      if (item) item.prop.gripMarkers.forEach((marker) => marker.setEnabled(this.markers));
    }
  }

  // How far the off hand is from the second grip of a two-handed weapon in the main hand, in metres, or null when there is nothing to reach for. A
  // two-handed weapon is held at one place by the hand that it is attached to, and the other hand has to be *at* the second place: this says how far it is
  // from it. With the arms at the side it is a long way. To close the gap takes an animation made for holding the weapon in two hands, or **inverse
  // kinematics** (moving the hand to a target and bending the arm to suit), which is why games have both.
  offHandGap() {
    const main = this.weaponIn("main");
    const held = this.slots.main;
    if (!main || !held || !main.offGrip) return null;
    const item = this.rig.get(held.id);
    const bone = this.handBone("off");
    const node = bone >= 0 ? this.rig.skeleton.bones[bone].getTransformNode() : null;
    if (!item || !node) return null;
    item.prop.computeWorldMatrix(true);
    const target = BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(main.offGrip.x, main.offGrip.y, main.offGrip.z), item.prop.getWorldMatrix());
    node.computeWorldMatrix(true);
    return BABYLON.Vector3.Distance(target, node.getAbsolutePosition());
  }

  // The way the character faces, as a unit vector along the ground: the hips' own z axis, flattened. A model with no hips faces along z.
  forward() {
    const hips = resolvePreset(this.tree, SOCKET_PRESETS.find((preset) => preset.id === "hips"));
    const node = hips >= 0 ? this.rig.skeleton.bones[hips].getTransformNode() : null;
    if (!node) return { x: 0, z: 1 };
    node.computeWorldMatrix(true);
    const z = BABYLON.Vector3.TransformNormal(BABYLON.Axis.Z, node.getWorldMatrix());
    const length = Math.hypot(z.x, z.z);
    return length > 1e-6 ? { x: z.x / length, z: z.z / length } : { x: 0, z: 1 };
  }

  // Lets go of what is in a slot, to be thrown: it is taken out of its socket, keeping where it is in the world, and the node is given back with a velocity
  // for a throw (or null if there is nothing to throw, or it cannot be thrown). The slot is empty after it.
  release(slot) {
    const held = this.slots[slot];
    const weapon = this.weaponIn(slot);
    if (!held || !weapon || !weapon.throwable) return null;
    const node = this.rig.detach(held.id);
    this.slots[slot] = null;
    return { node, velocity: throwVelocity(this.forward()) };
  }

  // What is held, as data, for the panel.
  describe() {
    return SLOTS.map((slot) => {
      const weapon = this.weaponIn(slot);
      return { slot, side: this.sideOf(slot), weaponId: weapon ? weapon.id : null, label: weapon ? weapon.label : null, stance: weapon ? weapon.stance : null };
    });
  }

  dispose() {
    this.unequip("main");
    this.unequip("off");
    this.rig.dispose();
  }
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { Loadout };
} else {
  Object.assign(window, { Loadout });
}
