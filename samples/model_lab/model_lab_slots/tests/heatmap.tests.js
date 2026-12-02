QUnit.module("HeatMap, on the real fire bender", (hooks) => {
  let engine, scene, container, body, tree, skin, heat;
  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    body = container.meshes.find((mesh) => mesh.skeleton && mesh.getTotalVertices() > 100);
    tree = boneTree(container.skeletons[0]);
    skin = readSkin(body);
    heat = new HeatMap(scene, body, skin);
  });
  hooks.afterEach(() => {
    heat.dispose();
    scene.dispose();
    engine.dispose();
  });

  const colors = () => body.getVerticesData(BABYLON.VertexBuffer.ColorKind);
  const forearm = () => findBone(tree, "RightForeArm");

  QUnit.test("begins hidden, and the body is as it was", (assert) => {
    assert.false(heat.visible);
    assert.false(body.isVerticesDataPresent(BABYLON.VertexBuffer.ColorKind));
  });

  QUnit.test("showing a bone paints every point of the body, four numbers each", (assert) => {
    heat.show(forearm());
    assert.true(heat.visible);
    assert.strictEqual(colors().length, body.getTotalVertices() * 4);
    assert.true(body.useVertexColors);
  });

  QUnit.test("a point that the bone moves wholly is the red of a full weight, and a point that it does not move at all is the blue of none", (assert) => {
    const weights = weightOnBone(skin, forearm());
    const full = weights.findIndex((w) => w > 0.999);
    const none = weights.findIndex((w) => w === 0);
    heat.show(forearm());
    const paint = colors();
    assert.ok(near3(Array.from(paint.slice(full * 4, full * 4 + 3)), heatColor(1), 1e-5));
    assert.ok(near3(Array.from(paint.slice(none * 4, none * 4 + 3)), heatColor(0), 1e-5));
  });

  QUnit.test("the colour fades across a joint: there are points of every weight between none and all, and so colours of every kind", (assert) => {
    const weights = weightOnBone(skin, forearm());
    for (const [low, high] of [[0.05, 0.3], [0.3, 0.7], [0.7, 0.95]]) assert.ok(weights.some((w) => w > low && w < high), `${low} to ${high}`);
  });

  QUnit.test("changing the bone changes the colours, and the body is painted by one material only", (assert) => {
    heat.show(forearm());
    const first = Float32Array.from(colors());
    const material = body.material;
    heat.show(findBone(tree, "Head"));
    assert.notDeepEqual(Array.from(colors()), Array.from(first));
    assert.strictEqual(body.material, material);
    assert.strictEqual(heat.bone, findBone(tree, "Head"));
  });

  QUnit.test("hiding puts the body's own material back, and turns the colours off", (assert) => {
    const own = body.material;
    heat.show(forearm());
    assert.notStrictEqual(body.material, own);
    heat.hide();
    assert.strictEqual(body.material, own);
    assert.false(body.useVertexColors);
    assert.false(heat.visible);
    assert.strictEqual(heat.bone, -1);
  });

  QUnit.test("showing twice does not lose the body's own material: the first one is the one that comes back", (assert) => {
    const own = body.material;
    heat.show(forearm());
    heat.show(findBone(tree, "Head"));
    heat.hide();
    assert.strictEqual(body.material, own);
  });

  QUnit.test("hiding what is not showing does nothing", (assert) => {
    const own = body.material;
    heat.hide();
    assert.strictEqual(body.material, own);
  });

  QUnit.test("dispose puts the body back and throws the heat material away", (assert) => {
    const own = body.material;
    const materials = scene.materials.length;
    heat.show(forearm());
    assert.strictEqual(scene.materials.length, materials + 1);
    heat.dispose();
    assert.strictEqual(body.material, own);
    assert.strictEqual(scene.materials.length, materials);
  });
});
