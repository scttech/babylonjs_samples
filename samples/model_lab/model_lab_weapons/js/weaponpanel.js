// The weapons' controls on the page: which hand is the main one, what is in the main hand and the off hand (menus that offer only what fits), how the weapon is held
// and how far the second hand is from its second grip, a switch for the marks that show where the hands go, and buttons to throw what can be thrown.
// Like the rest of the panel it puts text on the page with textContent only. See ../tests/weaponpanel.tests.js.

// The words of the readouts, as small functions so that they can be tested without a page.
function stanceText(weapon) {
  return weapon ? `${weapon.label}: ${STANCES[weapon.stance].label.toLowerCase()}` : "Nothing held";
}

function gapText(gap, weapon) {
  if (gap === null || !weapon) return null;
  return `The off hand is ${gap.toFixed(2)} m from the ${weapon.label.toLowerCase()}'s second grip. Closing that gap takes an animation for holding it in two hands, or IK.`;
}

class WeaponPanel {
  constructor(container) {
    this.container = container;
    this.loadout = null;
    this.projectiles = null;
    this.menus = {};
    this.throwButtons = {};
  }

  // Builds the controls for a loadout (what a character holds) and the place where thrown things fly.
  show(loadout, projectiles) {
    this.loadout = loadout;
    this.projectiles = projectiles;
    this.menus = {};
    this.throwButtons = {};

    const hand = document.createElement("select");
    hand.setAttribute("aria-label", "Which hand is the main hand");
    Object.entries(HANDEDNESS).forEach(([id, info]) => hand.append(new Option(info.label, id)));
    hand.value = loadout.handedness;
    hand.addEventListener("change", () => {
      loadout.setHandedness(hand.value);
      this.sync();
    });

    const rows = el("div", null, "slots");
    for (const slot of SLOTS) {
      const row = el("div", null, "slot");
      const label = el("span", null, "slot-label");
      const menu = document.createElement("select");
      menu.setAttribute("aria-label", `Weapon in the ${slot} hand`);
      menu.append(new Option("(nothing)", ""));
      WEAPONS.filter((weapon) => fitsSlot(weapon, slot)).forEach((weapon) => menu.append(new Option(weapon.label, weapon.id)));
      menu.addEventListener("change", () => this.choose(slot, menu.value));
      const toss = makeButton("Throw", "small wide", () => this.throw(slot));
      row.append(label, menu, toss);
      rows.append(row);
      this.menus[slot] = { menu, label };
      this.throwButtons[slot] = toss;
    }

    this.stance = el("p", null, "message");
    this.gap = el("p", null, "message");
    this.note = el("p", null, "message error");
    const marks = el("label", null, "option");
    const marksBox = document.createElement("input");
    marksBox.type = "checkbox";
    marksBox.checked = loadout.markers;
    marksBox.addEventListener("change", () => loadout.showMarkers(marksBox.checked));
    marks.append(marksBox, el("span", "Show where the hands go (blue: main hand, orange: off hand)"));
    const clear = makeButton("Put everything down", "transport", () => {
      SLOTS.forEach((slot) => loadout.unequip(slot));
      this.note.textContent = "";
      this.sync();
    });

    const body = el("div", null, "player-controls");
    body.append(hand, rows, this.stance, this.gap, marks, clear, this.note);
    this.container.replaceChildren(makeSection("Weapons", null, body, true));
    this.sync();
  }

  // Puts the weapon from a menu in its slot, or says why it cannot be.
  choose(slot, weaponId) {
    const loadout = this.loadout;
    if (weaponId === "") loadout.unequip(slot);
    else {
      const result = loadout.equip(slot, weaponId);
      this.note.textContent = result.ok ? "" : result.reason;
    }
    this.sync();
  }

  // Throws what is in a slot: it leaves the hand and flies.
  throw(slot) {
    const released = this.loadout.release(slot);
    if (released) this.projectiles.launch(released.node, released.velocity);
    this.sync();
  }

  // Brings the menus and labels up to what the loadout holds (after any change).
  sync() {
    const loadout = this.loadout;
    for (const slot of SLOTS) {
      const held = loadout.weaponIn(slot);
      const { menu, label } = this.menus[slot];
      menu.value = held ? held.id : "";
      label.textContent = `${slot === "main" ? "Main" : "Off"} (${loadout.sideOf(slot)})`;
    }
    this.refresh();
  }

  // Called every frame: the gap, and which throw buttons can be pressed.
  refresh() {
    const loadout = this.loadout;
    if (!loadout || !this.stance) return;
    const main = loadout.weaponIn("main");
    const off = loadout.weaponIn("off");
    this.stance.textContent = [stanceText(main), off ? stanceText(off) : null].filter(Boolean).join(" | ");
    this.gap.textContent = gapText(loadout.offHandGap(), main) || "";
    for (const slot of SLOTS) {
      const weapon = loadout.weaponIn(slot);
      this.throwButtons[slot].disabled = !(weapon && weapon.throwable);
    }
  }

  // Empties the panel (no model, or a model with no skeleton).
  clear(text) {
    this.loadout = null;
    this.container.replaceChildren(el("p", text, "message"));
  }
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { stanceText, gapText, WeaponPanel };
} else {
  Object.assign(window, { stanceText, gapText, WeaponPanel });
}
