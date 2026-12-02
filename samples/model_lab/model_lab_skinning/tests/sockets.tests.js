QUnit.module("the limits of sockets", () => {
  QUnit.test("each limit has a start that is between its ends", (assert) => {
    for (const [name, limit] of Object.entries(OFFSET_LIMITS)) {
      assert.ok(limit.min < limit.max, name);
      assert.ok(limit.min <= limit.start && limit.start <= limit.max, name);
      assert.ok(limit.step > 0, name);
    }
  });

  QUnit.test("a prop cannot be shrunk to nothing, and there is a limit on how many can be on a model", (assert) => {
    assert.ok(OFFSET_LIMITS.scale.min > 0);
    assert.ok(SOCKET_LIMITS.attachments.max > 0);
  });
});

QUnit.module("the places that sockets are usually wanted", () => {
  const names = (list) => boneTree(fakeSkeleton(list.map((name, index) => [name, index === 0 ? null : 0])));

  QUnit.test("each has an id, a label, and the Mixamo name of a bone first, and no two share an id", (assert) => {
    const ids = SOCKET_PRESETS.map((preset) => preset.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    for (const preset of SOCKET_PRESETS) {
      assert.ok(preset.label.length > 0, preset.id);
      assert.ok(preset.bones.length > 1, preset.id);
    }
  });

  QUnit.test("are found by the names that Mixamo gives", (assert) => {
    const tree = names(["mixamorig:Hips", "mixamorig:RightHand", "mixamorig:LeftHand", "mixamorig:Head", "mixamorig:Spine2"]);
    assert.deepEqual(SOCKET_PRESETS.map((preset) => tree.nodes[resolvePreset(tree, preset)].short), ["RightHand", "LeftHand", "Head", "Spine2", "Hips"]);
  });

  QUnit.test("are found by the names that Blender rigs use, too", (assert) => {
    const tree = names(["root", "pelvis", "hand.R", "hand.L"]);
    assert.strictEqual(tree.nodes[resolvePreset(tree, SOCKET_PRESETS[0])].short, "hand.R");
    assert.strictEqual(tree.nodes[resolvePreset(tree, SOCKET_PRESETS[4])].short, "pelvis");
  });

  QUnit.test("a place that the model has no bone for is -1, and is left out of the available ones", (assert) => {
    const tree = names(["root", "pelvis", "tail"]);
    assert.strictEqual(resolvePreset(tree, SOCKET_PRESETS[0]), -1);
    assert.deepEqual(availablePresets(tree).map((found) => found.preset.id), ["hips"]);
  });
});

QUnit.module("makeOffset and changeOffset", () => {
  QUnit.test("an offset of nothing is where the socket is, as it is, at its own size", (assert) => {
    assert.deepEqual(makeOffset(), { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: 1 });
    assert.true(isRestingOffset(makeOffset()));
  });

  QUnit.test("holds every number between its limits", (assert) => {
    const offset = makeOffset({ position: { x: 5, y: -5 }, rotation: { z: 270 }, scale: 0 });
    assert.strictEqual(offset.position.x, OFFSET_LIMITS.position.max);
    assert.strictEqual(offset.position.y, OFFSET_LIMITS.position.min);
    assert.strictEqual(offset.rotation.z, OFFSET_LIMITS.rotation.max);
    assert.strictEqual(offset.scale, OFFSET_LIMITS.scale.min);
  });

  QUnit.test("a number that is not a number is the start", (assert) => {
    const offset = makeOffset({ position: { x: NaN }, scale: NaN });
    assert.strictEqual(offset.position.x, 0);
    assert.strictEqual(offset.scale, 1);
  });

  QUnit.test("changeOffset changes only what it is told, and leaves the offset it was given as it was", (assert) => {
    const before = makeOffset({ position: { x: 0.1 } });
    const after = changeOffset(before, { position: { y: 0.2 }, scale: 2 });
    assert.deepEqual(after.position, { x: 0.1, y: 0.2, z: 0 });
    assert.strictEqual(after.scale, 2);
    assert.deepEqual(before.position, { x: 0.1, y: 0, z: 0 });
    assert.strictEqual(before.scale, 1);
  });

  QUnit.test("changeOffset holds what it changes between the limits too", (assert) => {
    assert.strictEqual(changeOffset(makeOffset(), { rotation: { x: 999 } }).rotation.x, OFFSET_LIMITS.rotation.max);
  });

  QUnit.test("an offset that has been changed is not a resting offset", (assert) => {
    assert.false(isRestingOffset(changeOffset(makeOffset(), { position: { x: 0.01 } })));
  });
});

QUnit.module("compensation", () => {
  QUnit.test("a bone that is scaled to a hundredth needs a socket a hundred times bigger", (assert) => {
    const scale = compensation({ x: 0.01, y: 0.01, z: 0.01 }, false);
    assert.ok(Math.abs(scale.x - 100) < 1e-9 && Math.abs(scale.y - 100) < 1e-9 && Math.abs(scale.z - 100) < 1e-9);
  });

  QUnit.test("a bone that is not scaled needs no change", (assert) => {
    assert.deepEqual(compensation({ x: 1, y: 1, z: 1 }, false), { x: 1, y: 1, z: 1 });
  });

  QUnit.test("a bone in a mirror needs a socket that flips one axis (z) back, and no other", (assert) => {
    const scale = compensation({ x: 0.01, y: 0.01, z: 0.01 }, true);
    assert.ok(scale.x > 0 && scale.y > 0 && scale.z < 0);
    assert.ok(Math.abs(Math.abs(scale.z) - 100) < 1e-9);
  });

  QUnit.test("a world scale that a decomposition wrote with a minus sign still gives the size, and the mirror is said by the flag and not the sign", (assert) => {
    const scale = compensation({ x: 0.01, y: -0.01, z: 0.01 }, true);
    assert.ok(scale.x > 0 && scale.y > 0 && scale.z < 0);
  });

  QUnit.test("a scale of nothing does not divide by nothing", (assert) => {
    const scale = compensation({ x: 0, y: 0, z: 0 }, false);
    assert.ok(Number.isFinite(scale.x) && Number.isFinite(scale.y) && Number.isFinite(scale.z));
  });
});

QUnit.module("degrees", () => {
  QUnit.test("turns degrees into radians", (assert) => {
    assert.strictEqual(degrees(180), Math.PI);
    assert.strictEqual(degrees(0), 0);
    assert.ok(Math.abs(degrees(90) - Math.PI / 2) < 1e-12);
  });
});
