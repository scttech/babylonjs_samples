QUnit.module("maskIndices", () => {
  // Two triangles that share an edge (points 1 and 2), and a third, apart from them.
  const indices = Uint32Array.from([0, 1, 2, 2, 1, 3, 4, 5, 6]);

  QUnit.test("with nothing hidden, every triangle stays", (assert) => {
    const { indices: masked, removed } = maskIndices(indices, new Uint8Array(7));
    assert.deepEqual(Array.from(masked), Array.from(indices));
    assert.strictEqual(removed, 0);
  });

  QUnit.test("a triangle whose three points are all hidden goes: it becomes three times the same point, which has no area", (assert) => {
    const hidden = Uint8Array.from([0, 0, 0, 0, 1, 1, 1]);
    const { indices: masked, removed } = maskIndices(indices, hidden);
    assert.deepEqual(Array.from(masked), [0, 1, 2, 2, 1, 3, 4, 4, 4]);
    assert.strictEqual(removed, 1);
  });

  QUnit.test("a triangle with even one point that is not hidden stays, so that nothing is left with a hole along its edge", (assert) => {
    const hidden = Uint8Array.from([1, 1, 1, 0, 0, 0, 0]); // the first triangle is all hidden, the second has one point (3) that is not
    const { indices: masked, removed } = maskIndices(indices, hidden);
    assert.deepEqual(Array.from(masked.slice(3, 6)), [2, 1, 3]);
    assert.strictEqual(removed, 1);
  });

  QUnit.test("the list is as long as it was, and the list that was given is not changed", (assert) => {
    const copy = Array.from(indices);
    const { indices: masked } = maskIndices(indices, Uint8Array.from([1, 1, 1, 1, 1, 1, 1]));
    assert.strictEqual(masked.length, indices.length);
    assert.deepEqual(Array.from(indices), copy);
  });
});

QUnit.module("BodyMask, on the real fire bender", (hooks) => {
  let engine, scene, container, body, mask, skin;
  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    body = container.meshes.find((mesh) => mesh.skeleton && mesh.getTotalVertices() > 100);
    skin = readSkin(body);
    mask = new BodyMask(body);
  });
  hooks.afterEach(() => {
    mask.dispose();
    scene.dispose();
    engine.dispose();
  });

  const tree = () => boneTree(container.skeletons[0]);
  const forearm = () => vertexGroup(skin, [findBone(tree(), "RightForeArm")], 0.5);
  const triangles = () => Array.from(body.getIndices());

  QUnit.test("begins with nothing hidden, and the body's triangles as they were", (assert) => {
    assert.strictEqual(mask.hiddenTriangles, 0);
    assert.strictEqual(mask.coveredCount(), 0);
    assert.deepEqual(triangles(), Array.from(mask.original));
  });

  QUnit.test("covering points hides the triangles that are all made of them, and the list is as long as before", (assert) => {
    const before = triangles().length;
    mask.cover("bracer", forearm());
    assert.ok(mask.hiddenTriangles > 100, `${mask.hiddenTriangles}`);
    assert.strictEqual(triangles().length, before);
    assert.strictEqual(mask.coveredCount(), forearm().length);
  });

  QUnit.test("the body keeps all its points, and the weights of them: only the list of triangles changes", (assert) => {
    const points = body.getTotalVertices();
    const weights = Array.from(body.getVerticesData(BABYLON.VertexBuffer.MatricesWeightsKind));
    mask.cover("bracer", forearm());
    assert.strictEqual(body.getTotalVertices(), points);
    assert.deepEqual(Array.from(body.getVerticesData(BABYLON.VertexBuffer.MatricesWeightsKind)), weights);
  });

  QUnit.test("the sub-meshes of the body, which carry its materials, are as they were", (assert) => {
    const before = body.subMeshes.map((sub) => [sub.indexStart, sub.indexCount, sub.materialIndex]);
    mask.cover("bracer", forearm());
    assert.deepEqual(body.subMeshes.map((sub) => [sub.indexStart, sub.indexCount, sub.materialIndex]), before);
  });

  QUnit.test("uncovering shows them again", (assert) => {
    mask.cover("bracer", forearm());
    mask.uncover("bracer");
    assert.strictEqual(mask.hiddenTriangles, 0);
    assert.deepEqual(triangles(), Array.from(mask.original));
  });

  QUnit.test("two things can cover the same points: they stay hidden until both are gone", (assert) => {
    mask.cover("one", forearm());
    mask.cover("two", forearm());
    const both = mask.hiddenTriangles;
    mask.uncover("one");
    assert.strictEqual(mask.hiddenTriangles, both);
    mask.uncover("two");
    assert.strictEqual(mask.hiddenTriangles, 0);
  });

  QUnit.test("uncovering what was never covered does nothing", (assert) => {
    mask.uncover("nothing");
    assert.strictEqual(mask.hiddenTriangles, 0);
  });

  QUnit.test("switching the hiding off shows the whole body but keeps what is covered, and on hides it again", (assert) => {
    mask.cover("bracer", forearm());
    const hidden = mask.hiddenTriangles;
    mask.setEnabled(false);
    assert.strictEqual(mask.hiddenTriangles, 0);
    assert.deepEqual(triangles(), Array.from(mask.original));
    mask.setEnabled(true);
    assert.strictEqual(mask.hiddenTriangles, hidden);
  });

  QUnit.test("a hidden triangle is not drawn: it has no area, because its three points are one", (assert) => {
    mask.cover("bracer", forearm());
    const list = triangles();
    let flat = 0;
    for (let t = 0; t < list.length; t += 3) if (list[t] === list[t + 1] && list[t] === list[t + 2]) flat++;
    assert.strictEqual(flat, mask.hiddenTriangles);
  });

  QUnit.test("disposing gives the body its own triangles back", (assert) => {
    mask.cover("bracer", forearm());
    mask.dispose();
    assert.deepEqual(triangles(), Array.from(mask.original));
    assert.strictEqual(mask.hiddenTriangles, 0);
  });
});
