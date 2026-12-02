QUnit.module("the words of the slot panel", () => {
  QUnit.test("maskText says how many triangles are hidden, and nothing when the body has none", (assert) => {
    assert.strictEqual(maskText(1093, 10366), "Hidden under the armour: 1,093 of 10,366 triangles of the body.");
    assert.strictEqual(maskText(0, 0), "");
    assert.strictEqual(maskText(0, 10366), "", "nothing hidden: nothing to say");
  });

  QUnit.test("loadedText says how many things were put on, and the first few problems, and how many more there were", (assert) => {
    assert.strictEqual(loadedText({ ok: true, applied: 1, problems: [] }), "Loaded: 1 item put on.");
    assert.strictEqual(loadedText({ ok: true, applied: 3, problems: ["One."] }), "Loaded: 3 items put on. One.");
    const many = loadedText({ ok: true, applied: 0, problems: ["A.", "B.", "C.", "D.", "E.", "F."] });
    assert.ok(many.includes("A. B. C. D.") && !many.includes("E.") && many.includes("(and 2 more problems)"), many);
  });

  QUnit.test("loadedText for a loadout that was refused says that it was not loaded, and why", (assert) => {
    assert.ok(loadedText({ ok: true, applied: 0, problems: ["A.", "B.", "C.", "D.", "E."] }).includes("(and 1 more problem)"));
    assert.strictEqual(loadedText({ ok: false, applied: 0, problems: ["This is not JSON."] }), "Not loaded. This is not JSON.");
  });
});

QUnit.module("SlotPanel", (hooks) => {
  let engine, scene, container, body, tree, loadout, armour, equipment, holder, panel, saved, changes;
  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    body = container.meshes.find((mesh) => mesh.skeleton && mesh.getTotalVertices() > 100);
    tree = boneTree(container.skeletons[0]);
    loadout = new Loadout(new SocketRig(scene, container.skeletons[0], tree, WEAPON_LIBRARY), tree);
    armour = new ArmourSet(scene, body, tree);
    equipment = new Equipment(loadout, armour, new SocketRig(scene, container.skeletons[0], tree, GEAR_LIBRARY), tree);
    holder = document.createElement("div");
    panel = new SlotPanel(holder);
    saved = [];
    changes = 0;
    panel.saveFile = (name, text) => saved.push({ name, text });
    panel.show(equipment, () => changes++);
  });
  hooks.afterEach(() => {
    equipment.dispose();
    loadout.dispose();
    armour.dispose();
    scene.dispose();
    engine.dispose();
  });

  const menuOf = (id) => panel.menus[id].menu;
  const choose = (id, value) => {
    menuOf(id).value = value;
    menuOf(id).dispatchEvent(new Event("change"));
  };
  const options = (id) => [...menuOf(id).options].map((option) => option.value);

  QUnit.test("has a menu for each slot, that begins with nothing", (assert) => {
    assert.strictEqual(holder.querySelectorAll(".gear-slot select").length, SLOT_TABLE.length);
    for (const slot of SLOT_TABLE) assert.strictEqual(menuOf(slot.id).value, "", slot.id);
  });

  QUnit.test("each menu offers nothing, and what belongs in its slot, and no more", (assert) => {
    assert.deepEqual(options("head"), ["", "helmet"]);
    assert.deepEqual(options("back"), ["", "backpack", "quiver"]);
    assert.ok(options("main").includes("spear") && !options("main").includes("shield"));
    assert.ok(options("off").includes("shield") && !options("off").includes("spear"));
    for (const slot of SLOT_TABLE) assert.deepEqual(options(slot.id), ["", ...itemsFor(slot.id).map((item) => item.id)], slot.id);
  });

  QUnit.test("choosing an item puts it on, and the other panels are told", (assert) => {
    choose("head", "helmet");
    assert.strictEqual(equipment.itemIn("head"), "helmet");
    assert.strictEqual(changes, 1);
    choose("main", "sword");
    assert.strictEqual(loadout.weaponIn("main").id, "sword");
    assert.strictEqual(changes, 2);
  });

  QUnit.test("choosing nothing takes the item off", (assert) => {
    choose("back", "quiver");
    choose("back", "");
    assert.strictEqual(equipment.itemIn("back"), null);
  });

  QUnit.test("an item that is refused says why, and the menu goes back to what is in the slot", (assert) => {
    choose("main", "spear");
    choose("off", "sword");
    assert.ok(panel.note.textContent.includes("Both hands"), panel.note.textContent);
    assert.strictEqual(menuOf("off").value, "");
    assert.strictEqual(equipment.itemIn("off"), null);
  });

  QUnit.test("the note goes when something else is done", (assert) => {
    choose("main", "spear");
    choose("off", "sword");
    choose("head", "helmet");
    assert.strictEqual(panel.note.textContent, "");
  });

  QUnit.test("a change made somewhere else (the panel of armour, or of weapons) shows in the menus when the panel is refreshed", (assert) => {
    equipment.equip("chest", "chestPlate");
    loadout.equip("main", "axe");
    panel.refresh();
    assert.strictEqual(menuOf("chest").value, "chestPlate");
    assert.strictEqual(menuOf("main").value, "axe");
    equipment.clear();
    panel.refresh();
    assert.strictEqual(menuOf("chest").value, "");
  });

  QUnit.test("with only part of an item on (one glove), the slot says so, and the menu says nothing is in it", (assert) => {
    armour.put("gloveLeft");
    panel.refresh();
    assert.strictEqual(menuOf("hands").value, "");
    assert.ok(panel.menus.hands.label.textContent.includes("(part)"), panel.menus.hands.label.textContent);
    equipment.equip("hands", "gloves");
    panel.refresh();
    assert.strictEqual(panel.menus.hands.label.textContent, "Hands");
  });

  QUnit.test("says how much of the body is hidden, and says nothing when no armour is on", (assert) => {
    assert.strictEqual(panel.masked.textContent, "");
    choose("chest", "chestPlate");
    assert.ok(panel.masked.textContent.startsWith("Hidden under the armour: "), panel.masked.textContent);
  });

  QUnit.test("the hiding switch shows the whole body, and hides it again", (assert) => {
    choose("chest", "chestPlate");
    panel.maskBox.checked = false;
    panel.maskBox.dispatchEvent(new Event("change"));
    assert.false(armour.mask.enabled);
    assert.strictEqual(armour.mask.hiddenTriangles, 0);
    assert.strictEqual(panel.masked.textContent, "");
    panel.maskBox.checked = true;
    panel.maskBox.dispatchEvent(new Event("change"));
    assert.true(armour.mask.hiddenTriangles > 100);
  });

  QUnit.test("take everything off empties the slots", (assert) => {
    choose("head", "helmet");
    choose("main", "sword");
    [...holder.querySelectorAll("button")].find((button) => button.textContent === "Take everything off").click();
    assert.strictEqual(menuOf("head").value, "");
    assert.strictEqual(menuOf("main").value, "");
    assert.strictEqual(changes, 3);
  });

  QUnit.test("save gives a file called loadout.json, with the loadout in it as text that a loadout can be read from again", (assert) => {
    choose("head", "helmet");
    choose("back", "quiver");
    [...holder.querySelectorAll("button")].find((button) => button.textContent === "Save loadout").click();
    assert.strictEqual(saved.length, 1);
    assert.strictEqual(saved[0].name, "loadout.json");
    const read = parseLoadout(saved[0].text);
    assert.deepEqual(read.problems, []);
    assert.strictEqual(read.loadout.slots.head, "helmet");
    assert.strictEqual(read.loadout.slots.back, "quiver");
  });

  QUnit.test("loading text puts on the loadout that it is, and says what came of it", (assert) => {
    const result = panel.loadText(JSON.stringify(makeLoadoutData("right", 1, { head: "helmet", main: "axe" })));
    assert.deepEqual(result, { ok: true, applied: 2, problems: [] });
    assert.strictEqual(menuOf("head").value, "helmet");
    assert.strictEqual(menuOf("main").value, "axe");
    assert.strictEqual(panel.note.textContent, "Loaded: 2 items put on.");
    assert.strictEqual(changes, 1);
  });

  QUnit.test("loading what is not a loadout says so, and nothing that was on is taken off", (assert) => {
    choose("head", "helmet");
    const result = panel.loadText("this is not a loadout");
    assert.false(result.ok);
    assert.ok(panel.note.textContent.startsWith("Not loaded."), panel.note.textContent);
    assert.strictEqual(menuOf("head").value, "helmet");
  });

  QUnit.test("what a file says is shown as text and never as HTML", (assert) => {
    const text = JSON.stringify({ ...makeLoadoutData("right", 1, {}), slots: { "<img src=x onerror=alert(1)>": "sword" } });
    panel.loadText(text);
    assert.strictEqual(holder.querySelector("img"), null);
    assert.ok(panel.note.textContent.includes("<img src=x"), panel.note.textContent);
  });

  QUnit.test("a model with no armour has the hiding switch off and greyed, and the other slots work", (assert) => {
    const bare = new Equipment(loadout, null, new SocketRig(scene, container.skeletons[0], tree, GEAR_LIBRARY), tree);
    const other = new SlotPanel(document.createElement("div"));
    other.show(bare);
    assert.true(other.maskBox.disabled);
    other.menus.main.menu.value = "sword";
    other.menus.main.menu.dispatchEvent(new Event("change"));
    assert.strictEqual(bare.itemIn("main"), "sword");
    assert.strictEqual(other.masked.textContent, "");
    bare.dispose();
  });

  QUnit.test("clear says why there is nothing to put on, and the panel can be refreshed after it", (assert) => {
    panel.clear("No skeleton here.");
    assert.strictEqual(holder.textContent, "No skeleton here.");
    panel.refresh();
    assert.strictEqual(holder.textContent, "No skeleton here.");
  });
});
