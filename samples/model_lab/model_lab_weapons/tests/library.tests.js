QUnit.module("SocketRig, with a library of things to put in sockets", (hooks) => {
  let engine, scene, container, tree, rig;
  const hand = () => findBone(tree, "RightHand");

  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    tree = boneTree(container.skeletons[0]);
    rig = new SocketRig(scene, container.skeletons[0], tree, WEAPON_LIBRARY);
    scene.render();
  });
  hooks.afterEach(() => {
    rig.dispose();
    scene.dispose();
    engine.dispose();
  });

  QUnit.test("the library of props has the same two things that any library has", (assert) => {
    assert.true(PROP_LIBRARY.has("stick"));
    assert.false(PROP_LIBRARY.has("sword"));
    assert.false(PROP_LIBRARY.has("toString"));
    assert.strictEqual(PROP_LIBRARY.build("cube", scene).name, "prop-cube");
  });

  QUnit.test("a rig given a library of weapons puts weapons in sockets, and not the props of the last tutorial", (assert) => {
    assert.notStrictEqual(rig.attach(hand(), "sword"), null);
    assert.strictEqual(rig.attach(hand(), "stick"), null);
  });

  QUnit.test("a rig given no library still uses the props, as it did", (assert) => {
    const props = new SocketRig(scene, container.skeletons[0], tree);
    assert.notStrictEqual(props.attach(hand(), "stick"), null);
    assert.strictEqual(props.attach(hand(), "sword"), null);
    props.dispose();
  });

  QUnit.test("setProp swaps for something from the library, and refuses what is not in it", (assert) => {
    const id = rig.attach(hand(), "sword");
    assert.true(rig.setProp(id, "axe"));
    assert.strictEqual(rig.get(id).propId, "axe");
    assert.false(rig.setProp(id, "stick"));
    assert.strictEqual(rig.get(id).propId, "axe");
  });

  QUnit.test("detach takes a prop out of its socket and keeps it exactly where it is in the world", (assert) => {
    const id = rig.attach(hand(), "rock");
    const item = rig.get(id);
    item.prop.computeWorldMatrix(true);
    const before = item.prop.getAbsolutePosition().clone();
    const prop = rig.detach(id);
    prop.computeWorldMatrix(true);
    assert.strictEqual(prop.parent, null);
    assert.ok(BABYLON.Vector3.Distance(prop.getAbsolutePosition(), before) < 1e-6, "it did not jump");
    assert.true(prop.getWorldMatrix().determinant() > 0, "and is not mirrored");
    assert.strictEqual(rig.items.length, 0);
    assert.false(prop.isDisposed());
    disposeProp(prop);
  });

  QUnit.test("detach leaves no socket behind, and nothing else of the scene changes", (assert) => {
    const nodes = scene.transformNodes.length;
    const id = rig.attach(hand(), "rock");
    const prop = rig.detach(id);
    disposeProp(prop);
    assert.strictEqual(scene.transformNodes.length, nodes);
  });

  QUnit.test("detach of an attachment that is not there gives nothing", (assert) => {
    assert.strictEqual(rig.detach(99), null);
  });
});
