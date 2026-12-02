// Everything that a character has on it, in one place. The Weapons tutorial gave the character a **Loadout** (what is in its hands) and the last one an **ArmourSet** (what it wears);
// gear.js adds what it carries on its back. Each of them has its own way of doing things. `Equipment` puts them behind **one question**: "put this item in this slot", with one set of rules
// (see slots.js) and one answer, { ok, reason }, and it can say what is in every slot and save it all as data. It has no buttons in it. See ../tests/equipment.tests.js.

class Equipment {
  // `loadout` is a Loadout (the hands), `armour` an ArmourSet (or null, for a model with no body that can wear armour), `gear` a SocketRig made with the library of gear (GEAR_LIBRARY),
  // and `tree` the model's bones.
  constructor(loadout, armour, gear, tree) {
    this.loadout = loadout;
    this.armour = armour;
    this.gear = gear;
    this.tree = tree;
    this.carried = null; // what is hanging on the back: { itemId, id } (id is the attachment's), or null
  }

  // The item that is in a slot (its id), or null. An armour slot is full when **every** piece of its item is on: one glove is not "gloves".
  itemIn(slotId) {
    const slot = findSlot(slotId);
    if (!slot) return null;
    if (slot.kind === "hand") return this.loadout.slots[slotId] ? this.loadout.slots[slotId].weaponId : null;
    if (slot.kind === "gear") return this.carried ? this.carried.itemId : null;
    const item = ARMOUR_ITEMS.find((candidate) => candidate.slot === slotId);
    return item && this.armour && item.pieces.every((piece) => this.armour.isWorn(piece)) ? item.id : null;
  }

  // How many pieces of armour are on in an armour slot, whether or not that is all of them (the panel says so when it is some).
  piecesIn(slotId) {
    const item = ARMOUR_ITEMS.find((candidate) => candidate.slot === slotId);
    return item && this.armour ? item.pieces.filter((piece) => this.armour.isWorn(piece)).length : 0;
  }

  // What is in every slot, as { slotId: itemId or null }.
  contents() {
    const all = {};
    for (const slot of SLOT_TABLE) all[slot.id] = this.itemIn(slot.id);
    return all;
  }

  // Why an item cannot go in a slot right now, as a sentence, or null if it can.
  refusal(slotId, itemId) {
    const item = findItem(itemId);
    const slot = findSlot(slotId);
    if (!item) return "There is no such item.";
    if (!slot) return "There is no such slot.";
    if (!itemFitsSlot(item, slotId)) return `${item.label} does not go in the ${slot.label.toLowerCase()} slot.`;
    if (item.kind === "armour") {
      if (!this.armour) return "This model has no body that can wear armour.";
      const available = new Set(this.armour.available().map((piece) => piece.id));
      if (!item.pieces.every((piece) => available.has(piece))) return `This model does not have the bones that the ${item.label.toLowerCase()} needs.`;
    }
    if (item.kind === "gear") {
      const preset = SOCKET_PRESETS.find((candidate) => candidate.id === findGear(itemId).socket);
      if (!preset || resolvePreset(this.tree, preset) < 0) return "This model has no back to hang it on.";
    }
    if (item.kind === "weapon") return this.loadout.refusal(slotId, itemId);
    return null;
  }

  // Puts an item in a slot, in place of what was there. Answers { ok, reason }.
  equip(slotId, itemId) {
    const reason = this.refusal(slotId, itemId);
    if (reason) return { ok: false, reason };
    const item = findItem(itemId);
    if (item.kind === "weapon") return this.loadout.equip(slotId, itemId);
    if (this.itemIn(slotId) === itemId) return { ok: true, reason: null };
    this.unequip(slotId);
    if (item.kind === "armour") {
      for (const piece of item.pieces) {
        if (this.armour.put(piece) === null) {
          this.unequip(slotId);
          return { ok: false, reason: `The ${item.label.toLowerCase()} could not be fitted: no points of the body belong to its region.` };
        }
      }
      return { ok: true, reason: null };
    }
    const gear = findGear(itemId);
    const preset = SOCKET_PRESETS.find((candidate) => candidate.id === gear.socket);
    const id = this.gear.attach(resolvePreset(this.tree, preset), itemId);
    if (id === null) return { ok: false, reason: "It could not be attached." };
    this.gear.setOffset(id, gear.offset);
    this.carried = { itemId, id };
    return { ok: true, reason: null };
  }

  // Takes what is in a slot away (all of it: for armour, every piece of the slot's item, even if only some are on).
  unequip(slotId) {
    const slot = findSlot(slotId);
    if (!slot) return;
    if (slot.kind === "hand") this.loadout.unequip(slotId);
    else if (slot.kind === "gear") {
      if (this.carried) this.gear.remove(this.carried.id);
      this.carried = null;
    } else if (this.armour) {
      ARMOUR_ITEMS.filter((item) => item.slot === slotId).forEach((item) => item.pieces.forEach((piece) => this.armour.take(piece)));
    }
  }

  // Takes everything off, and puts everything down.
  clear() {
    SLOT_TABLE.forEach((slot) => this.unequip(slot.id));
  }

  // Everything, as data that can be written to a file (see makeLoadoutData).
  save() {
    return makeLoadoutData(this.loadout.handedness, this.armour ? this.armour.thickness : ARMOUR_LIMITS.thickness.start, this.contents());
  }

  // Puts on what a loadout says (see checkLoadout, which looks at it first: it can be from anywhere), after taking everything off. Answers { ok, applied, problems }: a loadout
  // that is wrong in one place is still put on in the others, and the problems say what was left out and why. The slots are done in the order of the table, so that the main hand
  // comes before the off hand and a spear in the main hand sees the off hand empty.
  load(data) {
    const checked = checkLoadout(data);
    if (!checked.loadout) return { ok: false, applied: 0, problems: checked.problems };
    const problems = [...checked.problems];
    const wanted = checked.loadout;
    this.clear();
    this.loadout.setHandedness(wanted.handedness);
    if (this.armour) this.armour.setThickness(wanted.thickness);
    let applied = 0;
    for (const slot of SLOT_TABLE) {
      const itemId = wanted.slots[slot.id];
      if (!itemId) continue;
      const result = this.equip(slot.id, itemId);
      if (result.ok) applied++;
      else problems.push(result.reason);
    }
    return { ok: true, applied, problems };
  }

  dispose() {
    this.clear();
    this.gear.dispose();
  }
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { Equipment };
} else {
  Object.assign(window, { Equipment });
}
