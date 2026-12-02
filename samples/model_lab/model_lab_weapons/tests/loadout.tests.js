QUnit.module("Loadout, on the real fire bender", (hooks) => {
  let engine, scene, container, tree, rig, loadout;
  const near = (a, b, tolerance = 1e-3) => Math.abs(a - b) < tolerance;
  const boneOf = (name) => findBone(tree, name);
  const tipOf = (slot, y = 0.8) => {
    const item = rig.get(loadout.slots[slot].id);
    item.prop.computeWorldMatrix(true);
    return BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(0, y, 0), item.prop.getWorldMatrix());
  };

  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    tree = boneTree(container.skeletons[0]);
    rig = new SocketRig(scene, container.skeletons[0], tree, WEAPON_LIBRARY);
    loadout = new Loadout(rig, tree);
    scene.render();
  });
  hooks.afterEach(() => {
    loadout.dispose();
    scene.dispose();
    engine.dispose();
  });

  QUnit.test("begins right-handed with nothing held", (assert) => {
    assert.strictEqual(loadout.handedness, "right");
    assert.strictEqual(loadout.weaponIn("main"), null);
    assert.strictEqual(loadout.weaponIn("off"), null);
  });

  QUnit.test("the main hand of a right-handed character is the right, and the off hand the left", (assert) => {
    assert.strictEqual(loadout.handBone("main"), boneOf("RightHand"));
    assert.strictEqual(loadout.handBone("off"), boneOf("LeftHand"));
    assert.strictEqual(loadout.sideOf("main"), "right");
  });

  QUnit.test("equipping a weapon puts it on the right bone, held as its grip says", (assert) => {
    assert.true(loadout.equip("main", "sword").ok);
    const item = rig.get(loadout.slots.main.id);
    assert.strictEqual(item.bone, boneOf("RightHand"));
    assert.deepEqual(item.offset, makeOffset(findWeapon("sword").grip));
    assert.strictEqual(loadout.weaponIn("main").id, "sword");
  });

  QUnit.test("equipping another weapon in the same slot swaps it", (assert) => {
    loadout.equip("main", "sword");
    loadout.equip("main", "axe");
    assert.strictEqual(rig.items.length, 1);
    assert.strictEqual(loadout.weaponIn("main").id, "axe");
    assert.strictEqual(scene.getMeshByName("weapon-sword-blade"), null, "the sword is gone from the scene");
  });

  QUnit.test("a weapon is refused for a slot it does not fit, with a sentence that says why", (assert) => {
    const result = loadout.equip("main", "shield");
    assert.false(result.ok);
    assert.ok(result.reason.includes("Shield") && result.reason.includes("main"), result.reason);
    assert.strictEqual(rig.items.length, 0);
    assert.false(loadout.equip("off", "spear").ok);
  });

  QUnit.test("a weapon that is not in the table is refused", (assert) => {
    assert.false(loadout.equip("main", "lightsaber").ok);
    assert.false(loadout.equip("main", "toString").ok);
  });

  QUnit.test("a two-handed weapon takes both hands: the off hand is emptied", (assert) => {
    loadout.equip("off", "shield");
    loadout.equip("main", "spear");
    assert.strictEqual(loadout.weaponIn("off"), null);
    assert.strictEqual(rig.items.length, 1);
  });

  QUnit.test("while a two-handed weapon is held, the off hand is refused", (assert) => {
    loadout.equip("main", "spear");
    const result = loadout.equip("off", "sword");
    assert.false(result.ok);
    assert.ok(result.reason.includes("Both hands"), result.reason);
  });

  QUnit.test("two weapons can be held at once, one in each hand", (assert) => {
    loadout.equip("main", "sword");
    loadout.equip("off", "shield");
    assert.strictEqual(rig.items.length, 2);
    assert.deepEqual(rig.items.map((item) => item.bone).sort(), [boneOf("LeftHand"), boneOf("RightHand")].sort());
  });

  QUnit.test("unequip takes the weapon away, and everything with it", (assert) => {
    const materials = scene.materials.length;
    loadout.equip("main", "sword");
    loadout.unequip("main");
    assert.strictEqual(rig.items.length, 0);
    assert.strictEqual(scene.materials.length, materials);
    loadout.unequip("main");
  });

  QUnit.test("a left-handed character holds its main weapon in the left hand, with the grip mirrored", (assert) => {
    loadout.setHandedness("left");
    loadout.equip("main", "sword");
    const item = rig.get(loadout.slots.main.id);
    assert.strictEqual(item.bone, boneOf("LeftHand"));
    assert.deepEqual(item.offset, gripFor(findWeapon("sword"), "left"));
  });

  QUnit.test("changing hands moves what is held to the other hands, mirrored, and keeps the weapons", (assert) => {
    loadout.equip("main", "sword");
    loadout.equip("off", "shield");
    loadout.setHandedness("left");
    assert.strictEqual(loadout.weaponIn("main").id, "sword");
    assert.strictEqual(loadout.weaponIn("off").id, "shield");
    assert.strictEqual(rig.get(loadout.slots.main.id).bone, boneOf("LeftHand"));
    assert.strictEqual(rig.get(loadout.slots.off.id).bone, boneOf("RightHand"));
    assert.strictEqual(rig.items.length, 2);
  });

  QUnit.test("an unknown handedness changes nothing", (assert) => {
    loadout.setHandedness("ambidextrous");
    loadout.setHandedness("toString");
    assert.strictEqual(loadout.handedness, "right");
  });

  // The hands of the model are mirror images of each other to within a few degrees, and not exactly: a weapon 80 cm long magnifies that to a few centimetres.
  const SLACK = 0.07;

  QUnit.test("the mirrored grip puts the weapon in the mirror image of where it is in the right hand: the tip of the sword is reflected across the middle, to within the model's own lopsidedness", (assert) => {
    loadout.equip("main", "sword");
    const right = tipOf("main");
    loadout.setHandedness("left");
    const left = tipOf("main");
    assert.ok(BABYLON.Vector3.Distance(left, new BABYLON.Vector3(-right.x, right.y, right.z)) < SLACK, `${left.asArray()} vs ${[-right.x, right.y, right.z]}`);
  });

  QUnit.test("without the mirroring, the same grip is further from the mirror image: that is why it is mirrored", (assert) => {
    loadout.equip("main", "sword");
    const right = tipOf("main");
    const mirror = new BABYLON.Vector3(-right.x, right.y, right.z);
    loadout.setHandedness("left");
    const good = BABYLON.Vector3.Distance(tipOf("main"), mirror);
    rig.setOffset(loadout.slots.main.id, makeOffset(findWeapon("sword").grip));
    const bad = BABYLON.Vector3.Distance(tipOf("main"), mirror);
    assert.ok(bad > good * 1.5, `mirrored ${good.toFixed(3)} m off, not mirrored ${bad.toFixed(3)} m off`);
  });

  QUnit.test("of all the sixty-four ways of reversing the signs of a grip, the one that mirrorOffset uses is the best: this is how it was found", (assert) => {
    const grip = { position: { x: -0.025, y: 0.075, z: 0.01 }, rotation: { x: -135, y: 20, z: 30 }, scale: 1 };
    const probe = [[0, 0, 0], [0, 0.8, 0], [0.1, 0, 0], [0, 0, 0.1]];
    const placed = () => {
      const item = rig.get(loadout.slots.main.id);
      item.prop.computeWorldMatrix(true);
      return probe.map((point) => BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(...point), item.prop.getWorldMatrix()));
    };
    loadout.equip("main", "sword");
    rig.setOffset(loadout.slots.main.id, grip);
    const wanted = placed().map((point) => new BABYLON.Vector3(-point.x, point.y, point.z));
    loadout.setHandedness("left");
    loadout.unequip("main");
    loadout.equip("main", "sword");
    const errors = [];
    for (const px of [1, -1]) for (const py of [1, -1]) for (const pz of [1, -1]) for (const rx of [1, -1]) for (const ry of [1, -1]) for (const rz of [1, -1]) {
      rig.setOffset(loadout.slots.main.id, {
        position: { x: grip.position.x * px, y: grip.position.y * py, z: grip.position.z * pz },
        rotation: { x: grip.rotation.x * rx, y: grip.rotation.y * ry, z: grip.rotation.z * rz },
      });
      const error = placed().reduce((sum, point, i) => sum + BABYLON.Vector3.Distance(point, wanted[i]), 0);
      errors.push({ signs: [px, py, pz, rx, ry, rz].join(","), error });
    }
    errors.sort((a, b) => a.error - b.error);
    assert.strictEqual(errors.length, 64);
    assert.strictEqual(errors[0].signs, "-1,1,1,1,-1,-1", `the best was ${errors[0].signs}`);
    assert.ok(errors[1].error > errors[0].error * 1.1, "and by a clear margin over the next best");
  });

  QUnit.test("the weapons' marks are hidden until they are asked for, and a weapon equipped later follows the choice", (assert) => {
    loadout.equip("main", "spear");
    const markers = () => rig.get(loadout.slots.main.id).prop.gripMarkers;
    assert.true(markers().every((marker) => !marker.isEnabled()));
    loadout.showMarkers(true);
    assert.true(markers().every((marker) => marker.isEnabled()));
    loadout.equip("main", "axe");
    assert.true(markers().every((marker) => marker.isEnabled()));
    loadout.showMarkers(false);
    assert.true(markers().every((marker) => !marker.isEnabled()));
  });

  QUnit.test("the marks say which hand: the main hand's is blue and the off hand's is orange, whatever the weapons are", (assert) => {
    const colorOf = (slot, i = 0) => rig.get(loadout.slots[slot].id).prop.gripMarkers[i].material.emissiveColor.asArray();
    loadout.equip("main", "sword");
    loadout.equip("off", "shield");
    assert.deepEqual(colorOf("main"), MARKER_COLORS.main.asArray());
    assert.deepEqual(colorOf("off"), MARKER_COLORS.off.asArray());
  });

  QUnit.test("two weapons of the same kind still have marks of different colours, one for each hand", (assert) => {
    const colorOf = (slot) => rig.get(loadout.slots[slot].id).prop.gripMarkers[0].material.emissiveColor.asArray();
    loadout.equip("main", "sword");
    loadout.equip("off", "sword");
    assert.notDeepEqual(colorOf("main"), colorOf("off"));
  });

  QUnit.test("with a spear, the main hand's mark is blue and the off hand's, where the second grip is, is orange", (assert) => {
    loadout.equip("main", "spear");
    const marks = rig.get(loadout.slots.main.id).prop.gripMarkers;
    assert.deepEqual(marks[0].material.emissiveColor.asArray(), MARKER_COLORS.main.asArray());
    assert.deepEqual(marks[1].material.emissiveColor.asArray(), MARKER_COLORS.off.asArray());
  });

  QUnit.test("changing hands keeps the colours by slot, because it is the hand that is coloured and not the weapon", (assert) => {
    loadout.equip("main", "sword");
    loadout.equip("off", "shield");
    loadout.setHandedness("left");
    const colorOf = (slot) => rig.get(loadout.slots[slot].id).prop.gripMarkers[0].material.emissiveColor.asArray();
    assert.deepEqual(colorOf("main"), MARKER_COLORS.main.asArray());
    assert.deepEqual(colorOf("off"), MARKER_COLORS.off.asArray());
  });

  QUnit.test("the off hand's distance from the second grip of a two-handed weapon is a number, and a long one with the arms at the sides", (assert) => {
    loadout.equip("main", "spear");
    const gap = loadout.offHandGap();
    assert.ok(gap > 0.3, `${gap}`);
    const item = rig.get(loadout.slots.main.id);
    const target = BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(0, 0.5, 0), item.prop.getWorldMatrix());
    const hand = container.skeletons[0].bones[boneOf("LeftHand")].getTransformNode().getAbsolutePosition();
    assert.ok(near(gap, BABYLON.Vector3.Distance(target, hand), 1e-6));
  });

  QUnit.test("there is no gap to speak of when the weapon is held in one hand, or there is nothing held", (assert) => {
    assert.strictEqual(loadout.offHandGap(), null);
    loadout.equip("main", "sword");
    assert.strictEqual(loadout.offHandGap(), null);
  });

  QUnit.test("the character faces along +z, found from its hips", (assert) => {
    const forward = loadout.forward();
    assert.ok(near(forward.x, 0, 0.1) && near(forward.z, 1, 0.01), `${forward.x}, ${forward.z}`);
    assert.ok(near(Math.hypot(forward.x, forward.z), 1, 1e-9));
  });

  QUnit.test("a weapon that cannot be thrown is not let go of", (assert) => {
    loadout.equip("main", "sword");
    assert.strictEqual(loadout.release("main"), null);
    assert.strictEqual(loadout.weaponIn("main").id, "sword");
  });

  QUnit.test("nothing in the hand gives nothing to throw", (assert) => {
    assert.strictEqual(loadout.release("main"), null);
    assert.strictEqual(loadout.release("off"), null);
  });

  QUnit.test("a rock that is let go of leaves the hand where it is, free of its parents, with a throw's velocity forward", (assert) => {
    loadout.equip("main", "rock");
    const item = rig.get(loadout.slots.main.id);
    item.prop.computeWorldMatrix(true);
    const before = item.prop.getAbsolutePosition().clone();
    const released = loadout.release("main");
    released.node.computeWorldMatrix(true);
    assert.strictEqual(released.node.parent, null);
    assert.ok(BABYLON.Vector3.Distance(released.node.getAbsolutePosition(), before) < 1e-6, "it did not jump");
    assert.strictEqual(loadout.weaponIn("main"), null);
    assert.strictEqual(rig.items.length, 0);
    assert.ok(released.velocity.z > 5 && released.velocity.y > 0);
    disposeProp(released.node);
  });

  QUnit.test("describe says what is in each hand", (assert) => {
    loadout.equip("main", "axe");
    assert.deepEqual(loadout.describe(), [
      { slot: "main", side: "right", weaponId: "axe", label: "Axe", stance: "oneHand" },
      { slot: "off", side: "left", weaponId: null, label: null, stance: null },
    ]);
  });

  QUnit.test("a model with no hand bone cannot hold anything, and says so", (assert) => {
    const bare = new Loadout(rig, boneTree(fakeSkeleton([["root", null], ["tail", 0]])));
    const result = bare.equip("main", "sword");
    assert.false(result.ok);
    assert.ok(result.reason.includes("no hand bone"));
  });
});
