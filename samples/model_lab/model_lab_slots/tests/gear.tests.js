QUnit.module("GEAR", (hooks) => {
  let engine, scene;
  hooks.beforeEach(() => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
  });
  hooks.afterEach(() => {
    scene.dispose();
    engine.dispose();
  });

  QUnit.test("each piece of gear has an id, a label, a slot that exists, a socket that is a preset, and a shape to build", (assert) => {
    const ids = new Set();
    for (const gear of GEAR) {
      assert.ok(gear.id && gear.label, gear.id);
      assert.false(ids.has(gear.id), `${gear.id} is twice`);
      ids.add(gear.id);
      assert.ok(SOCKET_PRESETS.some((preset) => preset.id === gear.socket), `${gear.id}: socket ${gear.socket}`);
      assert.strictEqual(typeof GEAR_BUILDERS[gear.id], "function", gear.id);
    }
  });

  QUnit.test("every shape that can be built is in the table", (assert) => {
    assert.deepEqual(Object.keys(GEAR_BUILDERS).sort(), GEAR.map((gear) => gear.id).sort());
  });

  QUnit.test("each offset is one that a socket takes: between the limits of an offset", (assert) => {
    for (const gear of GEAR) assert.deepEqual(makeOffset(gear.offset), makeOffset(makeOffset(gear.offset)), gear.id);
    for (const gear of GEAR) assert.ok(Math.abs(gear.offset.position.z) <= OFFSET_LIMITS.position.max, gear.id);
  });

  QUnit.test("findGear finds one by id, and nothing for any other word, including the names every object has", (assert) => {
    assert.strictEqual(findGear("backpack").id, "backpack");
    for (const word of ["nothing", "", "constructor", "toString", "__proto__"]) assert.strictEqual(findGear(word), null, word);
  });

  QUnit.test("each is built from meshes, at a size that a person could carry, that the pointer cannot pick", (assert) => {
    for (const gear of GEAR) {
      const node = buildGear(gear.id, scene);
      const meshes = node.getChildMeshes();
      assert.ok(meshes.length >= 2, gear.id);
      assert.true(meshes.every((mesh) => !mesh.isPickable), gear.id);
      const { min, max } = node.getHierarchyBoundingVectors(true);
      const size = max.subtract(min);
      assert.ok(size.x > 0.05 && size.y > 0.2 && Math.max(size.x, size.y, size.z) < 0.7, `${gear.id}: ${size.x.toFixed(2)} x ${size.y.toFixed(2)} x ${size.z.toFixed(2)} m`);
    }
  });

  QUnit.test("an id that is not gear builds nothing", (assert) => {
    for (const word of ["nothing", "constructor", "__proto__"]) assert.strictEqual(buildGear(word, scene), null, word);
  });

  QUnit.test("the library says what it has and builds it: it can be put in a SocketRig like the props and the weapons", (assert) => {
    assert.true(GEAR_LIBRARY.has("quiver"));
    assert.false(GEAR_LIBRARY.has("sword"));
    assert.false(GEAR_LIBRARY.has("toString"));
    assert.strictEqual(GEAR_LIBRARY.build("quiver", scene).name, "gear-quiver");
  });
});
