QUnit.module("Equipment, on the real fire bender", (hooks) => {
  let engine, scene, container, body, tree, loadout, armour, gear, equipment;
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
    gear = new SocketRig(scene, container.skeletons[0], tree, GEAR_LIBRARY);
    equipment = new Equipment(loadout, armour, gear, tree);
  });
  hooks.afterEach(() => {
    equipment.dispose();
    loadout.dispose();
    armour.dispose();
    scene.dispose();
    engine.dispose();
  });

  const empty = () => Object.fromEntries(SLOT_TABLE.map((slot) => [slot.id, null]));

  QUnit.test("begins with every slot empty", (assert) => {
    assert.deepEqual(equipment.contents(), empty());
  });

  QUnit.test("an armour item puts on every piece of it, and says that it is in its slot", (assert) => {
    assert.deepEqual(equipment.equip("hands", "gloves"), { ok: true, reason: null });
    assert.true(armour.isWorn("gloveRight") && armour.isWorn("gloveLeft"));
    assert.strictEqual(equipment.itemIn("hands"), "gloves");
    assert.strictEqual(equipment.contents().hands, "gloves");
  });

  QUnit.test("a weapon goes in the loadout, in the hand that the slot is", (assert) => {
    assert.true(equipment.equip("main", "sword").ok);
    assert.strictEqual(loadout.weaponIn("main").id, "sword");
    assert.strictEqual(equipment.itemIn("main"), "sword");
  });

  QUnit.test("gear hangs on the back, in a socket of its own, and is in the back slot", (assert) => {
    assert.true(equipment.equip("back", "backpack").ok);
    assert.strictEqual(equipment.itemIn("back"), "backpack");
    assert.strictEqual(gear.items.length, 1);
    assert.strictEqual(gear.items[0].propId, "backpack");
  });

  QUnit.test("the pack is on the back, and not on the front: behind the chest, at the height of the chest", (assert) => {
    equipment.equip("back", "backpack");
    const item = gear.items[0];
    item.prop.computeWorldMatrix(true);
    const spine = container.skeletons[0].bones[item.bone].getTransformNode();
    spine.computeWorldMatrix(true);
    const forward = loadout.forward();
    const away = item.prop.getAbsolutePosition().subtract(spine.getAbsolutePosition());
    const behind = -(away.x * forward.x + away.z * forward.z);
    assert.ok(behind > 0.1 && behind < 0.3, `${behind.toFixed(3)} m behind the spine`);
    assert.ok(Math.abs(away.y) < 0.15, `${away.y.toFixed(3)} m above the spine`);
  });

  QUnit.test("putting an item in a slot that has one replaces it: one thing in a slot at a time", (assert) => {
    equipment.equip("back", "backpack");
    equipment.equip("back", "quiver");
    assert.strictEqual(equipment.itemIn("back"), "quiver");
    assert.strictEqual(gear.items.length, 1);
    equipment.equip("main", "sword");
    equipment.equip("main", "axe");
    assert.strictEqual(equipment.itemIn("main"), "axe");
    assert.strictEqual(loadout.rig.items.length, 1);
  });

  QUnit.test("putting on what is already on does not make it again", (assert) => {
    equipment.equip("chest", "chestPlate");
    const mesh = armour.worn.get("chest").mesh;
    equipment.equip("chest", "chestPlate");
    assert.strictEqual(armour.worn.get("chest").mesh, mesh);
  });

  QUnit.test("taking an item off empties its slot, and throws away what it made", (assert) => {
    const meshes = scene.meshes.length;
    const nodes = scene.transformNodes.length;
    equipment.equip("head", "helmet");
    equipment.equip("back", "backpack");
    equipment.equip("main", "spear");
    equipment.unequip("head");
    equipment.unequip("back");
    equipment.unequip("main");
    assert.deepEqual(equipment.contents(), empty());
    assert.strictEqual(scene.meshes.length, meshes);
    assert.strictEqual(scene.transformNodes.length, nodes);
  });

  QUnit.test("an item that does not belong in a slot is refused, with the reason, and nothing changes", (assert) => {
    const result = equipment.equip("head", "sword");
    assert.false(result.ok);
    assert.ok(result.reason.includes("does not go in the head slot"), result.reason);
    assert.false(equipment.equip("main", "helmet").ok);
    assert.false(equipment.equip("back", "gloves").ok);
    assert.false(equipment.equip("tail", "sword").ok);
    assert.false(equipment.equip("head", "crown").ok);
    assert.deepEqual(equipment.contents(), empty());
  });

  QUnit.test("the rules of the hands are the rules of the loadout: a spear takes both hands, and a shield needs the off hand free", (assert) => {
    equipment.equip("main", "spear");
    const refused = equipment.equip("off", "sword");
    assert.false(refused.ok);
    assert.ok(refused.reason.includes("Both hands"), refused.reason);
    equipment.unequip("main");
    assert.true(equipment.equip("off", "shield").ok);
    equipment.equip("main", "spear");
    assert.strictEqual(equipment.itemIn("off"), null, "a spear in the main hand puts the shield down");
  });

  QUnit.test("one glove is not gloves: the slot is full only when every piece of its item is on, and says how many are", (assert) => {
    armour.put("gloveRight");
    assert.strictEqual(equipment.itemIn("hands"), null);
    assert.strictEqual(equipment.piecesIn("hands"), 1);
    equipment.equip("hands", "gloves");
    assert.strictEqual(equipment.itemIn("hands"), "gloves");
    assert.strictEqual(equipment.piecesIn("hands"), 2);
  });

  QUnit.test("taking off a slot of armour takes off the pieces that were put on by hand, too", (assert) => {
    armour.put("gloveLeft");
    equipment.unequip("hands");
    assert.strictEqual(equipment.piecesIn("hands"), 0);
    assert.strictEqual(armour.worn.size, 0);
  });

  QUnit.test("armour on the body hides the body under it, through the slot, as it does through the panel of armour", (assert) => {
    equipment.equip("chest", "chestPlate");
    assert.ok(armour.mask.hiddenTriangles > 100);
    equipment.unequip("chest");
    assert.strictEqual(armour.mask.hiddenTriangles, 0);
  });

  QUnit.test("take it all off empties every slot", (assert) => {
    equipment.equip("head", "helmet");
    equipment.equip("hands", "gloves");
    equipment.equip("back", "quiver");
    equipment.equip("main", "axe");
    equipment.equip("off", "shield");
    equipment.clear();
    assert.deepEqual(equipment.contents(), empty());
    assert.strictEqual(armour.mask.hiddenTriangles, 0);
  });

  QUnit.test("a model with no body that can wear armour refuses armour and says why, and holds and carries as before", (assert) => {
    const bare = new Equipment(loadout, null, gear, tree);
    const result = bare.equip("head", "helmet");
    assert.false(result.ok);
    assert.ok(result.reason.includes("no body"), result.reason);
    assert.true(bare.equip("main", "sword").ok);
    assert.true(bare.equip("back", "backpack").ok);
    assert.strictEqual(bare.itemIn("head"), null);
    assert.strictEqual(bare.piecesIn("head"), 0);
    assert.strictEqual(bare.save().thickness, ARMOUR_LIMITS.thickness.start);
    bare.clear();
  });

  QUnit.test("a model whose bones have other names is refused what needs the bones that it lacks", (assert) => {
    const strange = boneTree(fakeSkeleton([["root", null], ["a", 0], ["b", 1]]));
    const other = new Equipment(loadout, armour, gear, strange);
    assert.ok(other.refusal("back", "backpack").includes("no back"));
    assert.strictEqual(other.refusal("main", "sword"), loadout.refusal("main", "sword"));
    const fake = { available: () => [], isWorn: () => false };
    assert.ok(new Equipment(loadout, fake, gear, tree).refusal("head", "helmet").includes("does not have the bones"));
  });
});

QUnit.module("Equipment: saving and loading, on the real fire bender", (hooks) => {
  let engine, scene, container, body, tree, loadout, armour, gear, equipment;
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
    gear = new SocketRig(scene, container.skeletons[0], tree, GEAR_LIBRARY);
    equipment = new Equipment(loadout, armour, gear, tree);
  });
  hooks.afterEach(() => {
    equipment.dispose();
    loadout.dispose();
    armour.dispose();
    scene.dispose();
    engine.dispose();
  });

  const dressed = () => {
    equipment.equip("head", "helmet");
    equipment.equip("shoulders", "pauldrons");
    equipment.equip("hands", "gloves");
    equipment.equip("back", "quiver");
    equipment.equip("main", "sword");
    equipment.equip("off", "shield");
  };

  QUnit.test("saves what is in every slot, how thick the armour is, and which hand is the main one", (assert) => {
    dressed();
    armour.setThickness(2);
    loadout.setHandedness("left");
    const data = equipment.save();
    assert.deepEqual(data, makeLoadoutData("left", 2, { head: "helmet", shoulders: "pauldrons", hands: "gloves", back: "quiver", main: "sword", off: "shield" }));
    assert.deepEqual(checkLoadout(JSON.parse(JSON.stringify(data))).problems, []);
  });

  QUnit.test("loads what was saved: another character in the same slots, in the same hands, as thick", (assert) => {
    dressed();
    armour.setThickness(2);
    loadout.setHandedness("left");
    const saved = JSON.stringify(equipment.save());
    equipment.clear();
    loadout.setHandedness("right");
    armour.setThickness(1);
    const result = equipment.load(JSON.parse(saved));
    assert.deepEqual(result, { ok: true, applied: 6, problems: [] });
    assert.strictEqual(JSON.stringify(equipment.save()), saved);
    assert.strictEqual(loadout.sideOf("main"), "left");
    assert.strictEqual(armour.thickness, 2);
  });

  QUnit.test("loading takes off what was on first: it is the loadout, and not what was there and the loadout", (assert) => {
    equipment.equip("chest", "chestPlate");
    equipment.equip("main", "axe");
    equipment.load(makeLoadoutData("right", 1, { head: "helmet" }));
    assert.deepEqual(equipment.contents(), { ...Object.fromEntries(SLOT_TABLE.map((slot) => [slot.id, null])), head: "helmet" });
  });

  QUnit.test("the body is hidden under what was loaded, as much as when it was put on one piece at a time", (assert) => {
    dressed();
    const hidden = armour.mask.hiddenTriangles;
    const saved = equipment.save();
    equipment.clear();
    equipment.load(saved);
    assert.strictEqual(armour.mask.hiddenTriangles, hidden);
  });

  QUnit.test("a loadout that is wrong in one place is put on in the others, and the problems say what was left out", (assert) => {
    const data = makeLoadoutData("right", 1, { head: "helmet", main: "sword" });
    data.slots.chest = "crown";
    data.slots.off = "spear";
    const result = equipment.load(data);
    assert.true(result.ok);
    assert.strictEqual(result.applied, 2);
    assert.strictEqual(result.problems.length, 2);
    assert.strictEqual(equipment.itemIn("head"), "helmet");
    assert.strictEqual(equipment.itemIn("main"), "sword");
  });

  QUnit.test("a two-handed weapon and something in the off hand cannot both be loaded: the main hand has it, and the problem says so", (assert) => {
    const data = makeLoadoutData("right", 1, { main: "spear" });
    data.slots.off = "sword"; // fits the off hand on its own, so it passes the check of the file and is stopped by the rules of the hands
    const result = equipment.load(data);
    assert.strictEqual(equipment.itemIn("main"), "spear");
    assert.strictEqual(equipment.itemIn("off"), null);
    assert.strictEqual(result.applied, 1);
    assert.ok(result.problems.some((problem) => problem.includes("Both hands")), result.problems.join(" "));
  });

  QUnit.test("something that is not a loadout is refused, and the character is as it was", (assert) => {
    dressed();
    const before = JSON.stringify(equipment.save());
    for (const data of [null, "text", { format: "other" }, { ...makeLoadoutData("right", 1, {}), version: 9 }]) {
      const result = equipment.load(data);
      assert.false(result.ok);
      assert.strictEqual(result.applied, 0);
      assert.ok(result.problems.length >= 1);
    }
    assert.strictEqual(JSON.stringify(equipment.save()), before);
  });

  QUnit.test("an empty loadout takes everything off", (assert) => {
    dressed();
    equipment.load(makeLoadoutData("right", 1, {}));
    assert.deepEqual(equipment.contents(), Object.fromEntries(SLOT_TABLE.map((slot) => [slot.id, null])));
  });
});
