// Slots. A character has a few places where something can be: a head, a chest, a pair of hands, a back, a main hand, an off hand. A **slot** is one of those places, and the
// rule of a slot is simple: *one thing in it at a time, and only a thing that belongs there*. Everything that a character has on it, whether it is held (a weapon), worn (armour) or
// carried (gear), goes in a slot, which is why "equip the helmet" and "equip the spear" can be one question and one answer. This file is the tables and the rules, as data, with no
// scene in it, and the check for a **saved loadout** that comes from a file. See ../tests/slots.tests.js.

// The slots, in a table. `kind` says what sort of thing goes in: "armour" is worn on a part of the body (the pieces of armour.js), "gear" hangs on a bone (gear.js) and
// "hand" is held in a hand (the weapons of weapons.js, in the main hand or the off hand of the Weapons tutorial).
const SLOT_TABLE = [
  { id: "head", label: "Head", kind: "armour" },
  { id: "chest", label: "Chest", kind: "armour" },
  { id: "shoulders", label: "Shoulders", kind: "armour" },
  { id: "forearms", label: "Forearms", kind: "armour" },
  { id: "hands", label: "Hands", kind: "armour" },
  { id: "back", label: "Back", kind: "gear" },
  { id: "main", label: "Main hand", kind: "hand" },
  { id: "off", label: "Off hand", kind: "hand" },
];

// The things that go in the slots that are not hands. Armour is one item for each *pair* of pieces (a pair of pauldrons is one thing to equip), and `pieces` are the rows of
// ARMOUR_PIECES that it puts on. Gear comes from the table of gear.js, and weapons from the table of weapons.js, so no list is written twice.
const ARMOUR_ITEMS = [
  { id: "helmet", label: "Helmet", slot: "head", kind: "armour", pieces: ["helmet"] },
  { id: "chestPlate", label: "Chest plate", slot: "chest", kind: "armour", pieces: ["chest"] },
  { id: "pauldrons", label: "Pauldrons", slot: "shoulders", kind: "armour", pieces: ["pauldronRight", "pauldronLeft"] },
  { id: "bracers", label: "Bracers", slot: "forearms", kind: "armour", pieces: ["bracerRight", "bracerLeft"] },
  { id: "gloves", label: "Gloves", slot: "hands", kind: "armour", pieces: ["gloveRight", "gloveLeft"] },
];
const ITEMS = [
  ...ARMOUR_ITEMS,
  ...GEAR.map((gear) => ({ id: gear.id, label: gear.label, slot: gear.slot, kind: "gear" })),
  ...WEAPONS.map((weapon) => ({ id: weapon.id, label: weapon.label, slot: null, kind: "weapon" })),
];

function findSlot(id) {
  return SLOT_TABLE.find((slot) => slot.id === id) || null;
}

// The item with an id, or null.
function findItem(id) {
  return ITEMS.find((item) => item.id === id) || null;
}

// Whether an item belongs in a slot. A weapon belongs wherever its way of being held says (see STANCES in weapons.js), and anything else in the one slot it is made for.
function itemFitsSlot(item, slotId) {
  const slot = findSlot(slotId);
  if (!item || !slot) return false;
  if (item.kind === "weapon") return slot.kind === "hand" && fitsSlot(findWeapon(item.id), slotId);
  return item.slot === slotId;
}

// The items that can go in a slot, in the order of the table.
function itemsFor(slotId) {
  return ITEMS.filter((item) => itemFitsSlot(item, slotId));
}

// The limits of a saved loadout: how long its text can be (a file that is longer is not a loadout), the name that marks it, and the version of its form. The version is
// there for the day that the form changes: a later program can tell an old file from a new one, and an old program can say that a file is too new for it.
const LOADOUT_FILE = { format: "model-lab-loadout", version: 1, maxText: 20000 };

// A loadout as data: which hand is the main one, how thick the armour is, and what is in each slot (an item's id, or null).
function makeLoadoutData(handedness, thickness, slots) {
  const filled = {};
  for (const slot of SLOT_TABLE) filled[slot.id] = slots && slots[slot.id] ? slots[slot.id] : null;
  return { format: LOADOUT_FILE.format, version: LOADOUT_FILE.version, handedness, thickness, slots: filled };
}

// Checks what a person gave us as a loadout (after it has been read from text) and answers { loadout, problems }. A file is **not trusted**: it can be anything. The check
// takes what is good, leaves what is not, and says what was wrong in sentences, so that one wrong name does not lose the rest. `loadout` is null only when the file is not
// a loadout at all (or is of a version this program does not know), and otherwise it is whole: every slot is there, null where it was empty or wrong.
function checkLoadout(data) {
  const problems = [];
  if (data === null || typeof data !== "object" || Array.isArray(data)) return { loadout: null, problems: ["This is not a loadout: it is not an object."] };
  if (data.format !== LOADOUT_FILE.format) return { loadout: null, problems: ["This is not a loadout: it does not say that it is one."] };
  if (!Number.isInteger(data.version) || data.version < 1 || data.version > LOADOUT_FILE.version) {
    return { loadout: null, problems: [`This loadout is of version ${String(data.version).slice(0, 20)}, and this lab knows up to version ${LOADOUT_FILE.version}.`] };
  }

  let handedness = "right";
  if (typeof data.handedness === "string" && Object.hasOwn(HANDEDNESS, data.handedness)) handedness = data.handedness;
  else problems.push("The main hand is not one that this lab knows, so it is the right hand.");

  let thickness = ARMOUR_LIMITS.thickness.start;
  if (typeof data.thickness === "number" && Number.isFinite(data.thickness)) thickness = clampTo(ARMOUR_LIMITS.thickness, data.thickness);
  else problems.push(`The thickness of the armour is not a number, so it is ${thickness}.`);

  const slots = {};
  const given = data.slots !== null && typeof data.slots === "object" && !Array.isArray(data.slots) ? data.slots : {};
  if (given !== data.slots) problems.push("There is no list of slots in this loadout.");
  for (const [name, value] of Object.entries(given)) {
    if (!findSlot(name)) problems.push(`There is no slot called "${name.slice(0, 30)}".`);
    else if (value !== null && typeof value !== "string") problems.push(`The ${findSlot(name).label.toLowerCase()} slot does not name an item.`);
    else if (value !== null && !findItem(value)) problems.push(`There is no item called "${value.slice(0, 30)}" (for the ${findSlot(name).label.toLowerCase()} slot).`);
    else if (value !== null && !itemFitsSlot(findItem(value), name)) problems.push(`${findItem(value).label} does not go in the ${findSlot(name).label.toLowerCase()} slot.`);
    else slots[name] = value;
  }
  return { loadout: makeLoadoutData(handedness, thickness, slots), problems };
}

// Reads a loadout from the text of a file, and checks it (see checkLoadout). Text that is too long, or is not JSON, is a problem and not a crash.
function parseLoadout(text) {
  if (typeof text !== "string" || text.length > LOADOUT_FILE.maxText) return { loadout: null, problems: ["This file is too long to be a loadout."] };
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    return { loadout: null, problems: ["This file is not JSON, so it is not a loadout."] };
  }
  return checkLoadout(data);
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { SLOT_TABLE, ARMOUR_ITEMS, ITEMS, findSlot, findItem, itemFitsSlot, itemsFor, LOADOUT_FILE, makeLoadoutData, checkLoadout, parseLoadout };
} else {
  Object.assign(window, { SLOT_TABLE, ARMOUR_ITEMS, ITEMS, findSlot, findItem, itemFitsSlot, itemsFor, LOADOUT_FILE, makeLoadoutData, checkLoadout, parseLoadout });
}
