QUnit.module("PROPS", (hooks) => {
  let engine, scene;
  hooks.beforeEach(() => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
  });
  hooks.afterEach(() => {
    scene.dispose();
    engine.dispose();
  });

  const boundsOf = (root) => {
    const box = root.getHierarchyBoundingVectors(true);
    return { min: box.min, max: box.max, size: box.max.subtract(box.min) };
  };

  QUnit.test("each has an id and a label, and no two share an id", (assert) => {
    const ids = PROPS.map((prop) => prop.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    for (const prop of PROPS) assert.ok(prop.label.length > 0 && typeof prop.build === "function", prop.id);
  });

  QUnit.test("findProp finds one by its id, and nothing for any other word", (assert) => {
    assert.strictEqual(findProp("stick").id, "stick");
    assert.strictEqual(findProp("sword"), null);
    assert.strictEqual(findProp("toString"), null);
  });

  QUnit.test("buildProp gives a node with shapes under it, that have a material and cannot be picked", (assert) => {
    for (const prop of PROPS) {
      const root = buildProp(prop.id, scene);
      assert.strictEqual(root.name, `prop-${prop.id}`);
      const meshes = root.getChildMeshes();
      assert.ok(meshes.length > 0, prop.id);
      for (const mesh of meshes) {
        assert.ok(mesh.material, `${prop.id} ${mesh.name}`);
        assert.false(mesh.isPickable, `${prop.id} ${mesh.name}`);
      }
    }
  });

  QUnit.test("buildProp gives null for a prop that is not in the table", (assert) => {
    assert.strictEqual(buildProp("sword", scene), null);
  });

  QUnit.test("the stick is a metre long, held by its end: it begins at the origin and goes up along +y", (assert) => {
    const { min, max, size } = boundsOf(buildProp("stick", scene));
    assert.ok(Math.abs(size.y - 1) < 1e-6);
    assert.ok(Math.abs(min.y) < 1e-6 && Math.abs(max.y - 1) < 1e-6);
    assert.ok(size.x < 0.1 && size.z < 0.1);
  });

  QUnit.test("the pointer is 30 cm long, from the origin up along +y", (assert) => {
    const { min, size } = boundsOf(buildProp("pointer", scene));
    assert.ok(Math.abs(size.y - 0.3) < 1e-6);
    assert.ok(Math.abs(min.y) < 1e-6);
  });

  QUnit.test("the cube is 10 cm, around its middle", (assert) => {
    const { min, max, size } = boundsOf(buildProp("cube", scene));
    assert.ok(Math.abs(size.x - 0.1) < 1e-6 && Math.abs(size.y - 0.1) < 1e-6 && Math.abs(size.z - 0.1) < 1e-6);
    assert.ok(Math.abs(min.x + max.x) < 1e-6);
  });

  QUnit.test("the plate is 30 by 40 cm, and has a knob on one face that shows which way round it is", (assert) => {
    const root = buildProp("plate", scene);
    assert.ok(Math.abs(boundsOf(root).size.x - 0.3) < 1e-6);
    const knob = root.getChildMeshes().find((mesh) => mesh.name === "prop-plate-knob");
    assert.ok(knob.position.z < 0 || knob.getAbsolutePosition().z < 0);
  });

  QUnit.test("each prop makes its own materials, so that one can be thrown away without hurting another", (assert) => {
    const a = buildProp("cube", scene).getChildMeshes()[0].material;
    const b = buildProp("cube", scene).getChildMeshes()[0].material;
    assert.notStrictEqual(a, b);
  });
});
