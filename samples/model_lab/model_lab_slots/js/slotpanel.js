// The slots' controls on the page: one menu for each slot (offering only what belongs in it), a switch for hiding the body under the armour, a button to take everything off, and
// two to save the loadout to a file and to load one. Like the rest of the panel it puts text on the page with textContent only. See ../tests/slotpanel.tests.js.

// The words of the readouts, as small functions so that they can be tested without a page.
function maskText(hidden, total) {
  return total > 0 && hidden > 0 ? `Hidden under the armour: ${formatCount(hidden)} of ${formatCount(total)} triangles of the body.` : "";
}

// What a person is told after a loadout was loaded: how many things were put on, and anything that was wrong (the first few, and how many more).
function loadedText(result, shown = 4) {
  if (!result.ok) return `Not loaded. ${result.problems.join(" ")}`;
  const extra = result.problems.length - shown;
  const problems = result.problems.slice(0, shown).join(" ") + (extra > 0 ? ` (and ${extra} more ${extra === 1 ? "problem" : "problems"})` : "");
  return `Loaded: ${result.applied} ${result.applied === 1 ? "item" : "items"} put on.${problems ? ` ${problems}` : ""}`;
}

// Gives a person a file to keep: the text, under a name. (The one thing in this file that needs a browser: a link to the text that is clicked by the program.)
function downloadFile(name, text) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

class SlotPanel {
  constructor(container) {
    this.container = container;
    this.equipment = null;
    this.onChange = () => {};
    this.saveFile = downloadFile; // a property so that a test can put something else there
    this.menus = {};
    this.seen = "";
  }

  // Builds the controls for a character's equipment. `onChange` is called after anything is changed *here*, so that the other panels can catch up.
  show(equipment, onChange = () => {}) {
    this.equipment = equipment;
    this.onChange = onChange;
    this.menus = {};
    this.seen = "";

    const rows = el("div", null, "gear-slots");
    for (const slot of SLOT_TABLE) {
      const row = el("div", null, "gear-slot");
      const label = el("span", slot.label, "gear-slot-label");
      const menu = document.createElement("select");
      menu.setAttribute("aria-label", `Item in the ${slot.label.toLowerCase()} slot`);
      menu.append(new Option("(nothing)", ""));
      itemsFor(slot.id).forEach((item) => menu.append(new Option(item.label, item.id)));
      menu.addEventListener("change", () => this.choose(slot.id, menu.value));
      row.append(label, menu);
      rows.append(row);
      this.menus[slot.id] = { menu, label };
    }

    this.note = el("p", null, "message error");
    this.masked = el("p", null, "message");
    this.maskBox = document.createElement("input");
    this.maskBox.type = "checkbox";
    this.maskBox.checked = equipment.armour ? equipment.armour.mask.enabled : false;
    this.maskBox.disabled = !equipment.armour;
    this.maskBox.addEventListener("change", () => {
      equipment.armour.mask.setEnabled(this.maskBox.checked);
      this.refresh();
    });
    const maskRow = el("label", null, "option");
    maskRow.append(this.maskBox, el("span", "Hide the body under the armour"));

    const clear = makeButton("Take everything off", "transport", () => {
      equipment.clear();
      this.say("");
      this.changed();
    });
    const save = makeButton("Save loadout", "transport", () => this.save());
    this.fileInput = document.createElement("input");
    this.fileInput.type = "file";
    this.fileInput.accept = ".json,application/json";
    this.fileInput.addEventListener("change", async () => {
      const file = this.fileInput.files[0];
      this.fileInput.value = "";
      if (file) this.loadText(file.size > LOADOUT_FILE.maxText ? null : await file.text());
    });
    const load = el("label", "Load loadout...", "file-button");
    load.append(this.fileInput);

    const body = el("div", null, "player-controls");
    body.append(rows, maskRow, this.masked, clear, save, load, this.note);
    this.container.replaceChildren(makeSection("Slots", null, body, true));
    this.refresh();
  }

  // Puts the item from a menu in its slot, or says why it cannot be.
  choose(slotId, itemId) {
    this.say("");
    if (itemId === "") this.equipment.unequip(slotId);
    else {
      const result = this.equipment.equip(slotId, itemId);
      if (!result.ok) this.say(result.reason);
    }
    this.changed();
  }

  // Writes the loadout to a file.
  save() {
    this.saveFile("loadout.json", JSON.stringify(this.equipment.save(), null, 2));
    this.say("");
  }

  // Puts on the loadout that some text is (the text of a file), and says what came of it. Answers the result.
  loadText(text) {
    const parsed = parseLoadout(text);
    // What was wrong in the file (checkLoadout, inside parseLoadout) is told with what was wrong in putting it on (the rules of the hands, say).
    const result = parsed.loadout ? this.equipment.load(parsed.loadout) : { ok: false, applied: 0, problems: [] };
    result.problems = [...parsed.problems, ...result.problems];
    this.say(loadedText(result), !result.ok || result.problems.length > 0);
    this.changed();
    return result;
  }

  // Says something under the controls, in the colour of a problem or (if `bad` is false) of any other message.
  say(text, bad = true) {
    this.note.textContent = text;
    this.note.className = bad ? "message error" : "message";
  }

  // After a change made here: the menus and the other panels catch up. (A menu that was set to something that was then refused has to be set back, so what the
  // panel last saw is forgotten.)
  changed() {
    this.seen = "";
    this.refresh();
    this.onChange();
  }

  // Called every frame, and after any change: the menus show what is in the slots (it can have changed in another panel), and the readout says how much of the body is hidden.
  refresh() {
    const equipment = this.equipment;
    if (!equipment || !this.masked) return;
    const contents = equipment.contents();
    const signature = JSON.stringify(contents) + SLOT_TABLE.map((slot) => equipment.piecesIn(slot.id)).join("");
    if (signature !== this.seen) {
      this.seen = signature;
      for (const slot of SLOT_TABLE) {
        const { menu, label } = this.menus[slot.id];
        menu.value = contents[slot.id] || "";
        const some = equipment.piecesIn(slot.id);
        label.textContent = slot.label + (!contents[slot.id] && some > 0 ? " (part)" : "");
      }
    }
    const mask = equipment.armour ? equipment.armour.mask : null;
    this.masked.textContent = mask && mask.enabled ? maskText(mask.hiddenTriangles, mask.original.length / 3) : "";
  }

  // Empties the panel (no model, or a model with no skeleton).
  clear(text) {
    this.equipment = null;
    this.container.replaceChildren(el("p", text, "message"));
  }
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { maskText, loadedText, downloadFile, SlotPanel };
} else {
  Object.assign(window, { maskText, loadedText, downloadFile, SlotPanel });
}
