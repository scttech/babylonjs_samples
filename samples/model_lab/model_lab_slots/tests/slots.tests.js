QUnit.module("the tables of slots and items", () => {
  QUnit.test("each slot has an id, a label and a kind that is one of the three, and no two ids match", (assert) => {
    const ids = new Set();
    for (const slot of SLOT_TABLE) {
      assert.ok(slot.id && slot.label, slot.id);
      assert.ok(["armour", "gear", "hand"].includes(slot.kind), slot.id);
      assert.false(ids.has(slot.id), `${slot.id} is twice`);
      ids.add(slot.id);
    }
  });

  QUnit.test("the hand slots are the slots of the Weapons tutorial: one table is not two", (assert) => {
    assert.deepEqual(SLOT_TABLE.filter((slot) => slot.kind === "hand").map((slot) => slot.id), SLOTS);
  });

  QUnit.test("no two items have the same id, across armour, gear and weapons", (assert) => {
    const ids = ITEMS.map((item) => item.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    assert.strictEqual(ITEMS.length, ARMOUR_ITEMS.length + GEAR.length + WEAPONS.length);
  });

  QUnit.test("the armour items put on every piece in the table of armour, and each piece belongs to one item", (assert) => {
    const used = ARMOUR_ITEMS.flatMap((item) => item.pieces);
    assert.deepEqual([...used].sort(), ARMOUR_PIECES.map((piece) => piece.id).sort());
    assert.strictEqual(new Set(used).size, used.length);
    for (const item of ARMOUR_ITEMS) assert.strictEqual(findSlot(item.slot).kind, "armour", item.id);
  });

  QUnit.test("every armour slot has an item, every slot of gear has gear, and each item goes in the slot that it says", (assert) => {
    for (const slot of SLOT_TABLE.filter((candidate) => candidate.kind !== "hand")) {
      const items = itemsFor(slot.id);
      assert.ok(items.length > 0, slot.id);
      for (const item of items) assert.strictEqual(item.slot, slot.id);
    }
  });

  QUnit.test("a weapon goes where its way of being held says: the spear only in the main hand, the shield only in the off hand", (assert) => {
    const main = itemsFor("main").map((item) => item.id);
    const off = itemsFor("off").map((item) => item.id);
    assert.ok(main.includes("spear") && !off.includes("spear"));
    assert.ok(off.includes("shield") && !main.includes("shield"));
    assert.ok(main.includes("sword") && off.includes("sword"));
    for (const weapon of WEAPONS) {
      for (const slot of SLOTS) assert.strictEqual(itemsFor(slot).some((item) => item.id === weapon.id), fitsSlot(weapon, slot), `${weapon.id} in ${slot}`);
    }
  });

  QUnit.test("a weapon is in no slot that is not a hand, and armour is in no hand", (assert) => {
    assert.false(itemFitsSlot(findItem("sword"), "head"));
    assert.false(itemFitsSlot(findItem("helmet"), "main"));
    assert.false(itemFitsSlot(findItem("helmet"), "chest"));
    assert.true(itemFitsSlot(findItem("helmet"), "head"));
    assert.false(itemFitsSlot(null, "head"));
    assert.false(itemFitsSlot(findItem("helmet"), "elbow"));
  });

  QUnit.test("findSlot and findItem find one by id, and nothing for any other word, including the names every object has", (assert) => {
    assert.strictEqual(findSlot("head").label, "Head");
    assert.strictEqual(findItem("gloves").label, "Gloves");
    for (const word of ["nothing", "", "constructor", "toString", "__proto__"]) {
      assert.strictEqual(findSlot(word), null, word);
      assert.strictEqual(findItem(word), null, word);
    }
  });
});

QUnit.module("checkLoadout", () => {
  const good = () => ({
    format: "model-lab-loadout",
    version: 1,
    handedness: "left",
    thickness: 1.5,
    slots: { head: "helmet", chest: null, shoulders: "pauldrons", forearms: null, hands: "gloves", back: "quiver", main: "sword", off: "shield" },
  });
  const problemsOf = (data) => checkLoadout(data).problems;

  QUnit.test("a loadout that is right is taken whole, with no problems", (assert) => {
    const { loadout, problems } = checkLoadout(good());
    assert.deepEqual(problems, []);
    assert.deepEqual(loadout, good());
  });

  QUnit.test("makeLoadoutData has every slot, empty where it was not given, and is what checkLoadout takes", (assert) => {
    const data = makeLoadoutData("right", 1, { head: "helmet" });
    assert.deepEqual(Object.keys(data.slots), SLOT_TABLE.map((slot) => slot.id));
    assert.strictEqual(data.slots.head, "helmet");
    assert.strictEqual(data.slots.back, null);
    assert.deepEqual(checkLoadout(data).problems, []);
  });

  QUnit.test("what is not an object at all is not a loadout: nothing is taken", (assert) => {
    for (const value of [null, 7, "text", [], undefined, true]) {
      const result = checkLoadout(value);
      assert.strictEqual(result.loadout, null, String(value));
      assert.strictEqual(result.problems.length, 1, String(value));
    }
  });

  QUnit.test("an object that does not say that it is a loadout is not one", (assert) => {
    assert.strictEqual(checkLoadout({ slots: {} }).loadout, null);
    assert.strictEqual(checkLoadout({ ...good(), format: "something-else" }).loadout, null);
  });

  QUnit.test("a loadout of a version that this lab does not know is refused, and the problem names the version", (assert) => {
    for (const version of [2, 99, 0, -1, 1.5, "1", null, undefined]) {
      const result = checkLoadout({ ...good(), version });
      assert.strictEqual(result.loadout, null, String(version));
      assert.ok(result.problems[0].includes("version"), String(version));
    }
  });

  QUnit.test("a main hand that is not known is the right hand, and the problem says so", (assert) => {
    for (const handedness of ["both", 3, null, "constructor"]) {
      const { loadout, problems } = checkLoadout({ ...good(), handedness });
      assert.strictEqual(loadout.handedness, "right", String(handedness));
      assert.strictEqual(problems.length, 1, String(handedness));
    }
  });

  QUnit.test("a thickness that is a number is held between the limits, and one that is not is the start", (assert) => {
    assert.strictEqual(checkLoadout({ ...good(), thickness: 100 }).loadout.thickness, ARMOUR_LIMITS.thickness.max);
    assert.strictEqual(checkLoadout({ ...good(), thickness: -5 }).loadout.thickness, ARMOUR_LIMITS.thickness.min);
    assert.deepEqual(problemsOf({ ...good(), thickness: 100 }), []);
    for (const thickness of ["thick", NaN, Infinity, null, undefined]) {
      const { loadout, problems } = checkLoadout({ ...good(), thickness });
      assert.strictEqual(loadout.thickness, ARMOUR_LIMITS.thickness.start, String(thickness));
      assert.strictEqual(problems.length, 1, String(thickness));
    }
  });

  QUnit.test("an item that does not exist is left out, with a problem, and the rest are taken", (assert) => {
    const { loadout, problems } = checkLoadout({ ...good(), slots: { ...good().slots, head: "crown" } });
    assert.strictEqual(loadout.slots.head, null);
    assert.strictEqual(loadout.slots.main, "sword");
    assert.strictEqual(problems.length, 1);
    assert.ok(problems[0].includes("crown"));
  });

  QUnit.test("an item in a slot that it does not belong in is left out, with a problem", (assert) => {
    const { loadout, problems } = checkLoadout({ ...good(), slots: { ...good().slots, head: "sword", main: "shield" } });
    assert.strictEqual(loadout.slots.head, null);
    assert.strictEqual(loadout.slots.main, null);
    assert.strictEqual(problems.length, 2);
  });

  QUnit.test("a slot that does not exist is ignored, with a problem", (assert) => {
    const { loadout, problems } = checkLoadout({ ...good(), slots: { ...good().slots, tail: "sword" } });
    assert.strictEqual(Object.hasOwn(loadout.slots, "tail"), false);
    assert.strictEqual(problems.length, 1);
    assert.ok(problems[0].includes("tail"));
  });

  QUnit.test("something that is not the name of an item is a problem and not a crash", (assert) => {
    for (const value of [5, {}, [], true]) {
      const { loadout, problems } = checkLoadout({ ...good(), slots: { head: value } });
      assert.strictEqual(loadout.slots.head, null, JSON.stringify(value));
      assert.strictEqual(problems.length, 1, JSON.stringify(value));
    }
  });

  QUnit.test("a loadout with no list of slots (or one that is not a list) is empty, with a problem", (assert) => {
    for (const slots of [undefined, null, [], "head", 3]) {
      const { loadout, problems } = checkLoadout({ ...good(), slots });
      assert.true(Object.values(loadout.slots).every((item) => item === null), JSON.stringify(slots));
      assert.strictEqual(problems.length, 1, JSON.stringify(slots));
    }
  });

  QUnit.test("a loadout that is trying to be clever with the names that every object has does no harm", (assert) => {
    const text = '{"format":"model-lab-loadout","version":1,"handedness":"right","thickness":1,"slots":{"__proto__":"sword","constructor":"helmet","toString":"sword","head":"helmet"}}';
    const { loadout, problems } = parseLoadout(text);
    assert.strictEqual(loadout.slots.head, "helmet");
    assert.strictEqual(problems.length, 3);
    assert.strictEqual(({}).sword, undefined);
    assert.strictEqual(Object.getPrototypeOf(loadout.slots), Object.prototype);
    assert.deepEqual(Object.keys(loadout.slots), SLOT_TABLE.map((slot) => slot.id));
  });

  QUnit.test("a name that is long is cut short in the problem, so that a file cannot fill the page with it", (assert) => {
    const { problems } = checkLoadout({ ...good(), slots: { ["x".repeat(500)]: "sword" } });
    assert.ok(problems[0].length < 120, `${problems[0].length}`);
  });

  QUnit.test("the data that is given back is a new object: changing it does not change what was given", (assert) => {
    const given = good();
    const { loadout } = checkLoadout(given);
    loadout.slots.head = "changed";
    assert.strictEqual(given.slots.head, "helmet");
  });
});

QUnit.module("parseLoadout", () => {
  QUnit.test("reads the text that a loadout is saved as, and gets back what was saved", (assert) => {
    const data = makeLoadoutData("left", 2, { main: "axe", off: "shield", hands: "gloves" });
    const { loadout, problems } = parseLoadout(JSON.stringify(data, null, 2));
    assert.deepEqual(problems, []);
    assert.deepEqual(loadout, data);
  });

  QUnit.test("text that is not JSON is a problem, with no loadout, and not a crash", (assert) => {
    for (const text of ["", "hello", "{", "{'a': 1}", "<html></html>"]) {
      const result = parseLoadout(text);
      assert.strictEqual(result.loadout, null, text);
      assert.ok(result.problems[0].includes("not JSON"), text);
    }
  });

  QUnit.test("text that is too long is not read at all", (assert) => {
    const result = parseLoadout(" ".repeat(LOADOUT_FILE.maxText + 1));
    assert.strictEqual(result.loadout, null);
    assert.ok(result.problems[0].includes("too long"));
  });

  QUnit.test("something that is not text is not read either", (assert) => {
    for (const value of [null, undefined, 5, {}]) assert.strictEqual(parseLoadout(value).loadout, null, String(value));
  });

  QUnit.test("a saved loadout is far shorter than the longest that is allowed", (assert) => {
    const text = JSON.stringify(makeLoadoutData("right", 1, Object.fromEntries(SLOT_TABLE.map((slot) => [slot.id, itemsFor(slot.id)[0].id]))), null, 2);
    assert.ok(text.length < LOADOUT_FILE.maxText / 10, `${text.length}`);
  });
});
