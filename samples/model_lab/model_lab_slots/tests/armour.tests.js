QUnit.module("the body of the fire bender, as a skin", (hooks) => {
  let engine, scene, container, body, skin, tree;
  hooks.before(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    body = container.meshes.find((mesh) => mesh.skeleton && mesh.getTotalVertices() > 100);
    skin = readSkin(body);
    tree = boneTree(container.skeletons[0]);
  });
  hooks.after(() => {
    scene.dispose();
    engine.dispose();
  });

  QUnit.test("a body that can be read has no problems, and a plain box says what is wrong with it", (assert) => {
    assert.deepEqual(skinProblems(body), []);
    const box = BABYLON.MeshBuilder.CreateBox("box", { size: 1 }, scene);
    const problems = skinProblems(box);
    assert.ok(problems.some((p) => p.includes("no skeleton")) && problems.some((p) => p.includes("no bone weights")));
    box.dispose();
  });

  QUnit.test("every point has four influences, and the weights of a point add up to 1", (assert) => {
    assert.strictEqual(skin.count, 16428);
    assert.strictEqual(skin.indices.length, skin.count * SKIN_INFLUENCES);
    for (let v = 0; v < skin.count; v++) {
      const sum = skin.weights[v * 4] + skin.weights[v * 4 + 1] + skin.weights[v * 4 + 2] + skin.weights[v * 4 + 3];
      if (Math.abs(sum - 1) > 1e-3) return assert.ok(false, `point ${v} adds up to ${sum}`);
    }
    assert.ok(true, "all of them");
  });

  QUnit.test("every bone that is named is one of the skeleton's twenty-four", (assert) => {
    assert.ok(Math.max(...skin.indices) <= 23 && Math.min(...skin.indices) >= 0);
  });

  QUnit.test("the points are in metres, from the floor to the top of the head, though the bones are in centimetres: the inverse bind matrices carry the hundred", (assert) => {
    let low = Infinity;
    let high = -Infinity;
    for (let v = 0; v < skin.count; v++) {
      low = Math.min(low, skin.positions[v * 3 + 1]);
      high = Math.max(high, skin.positions[v * 3 + 1]);
    }
    assert.ok(Math.abs(low) < 0.01 && Math.abs(high - 1.8) < 0.01, `${low} to ${high}`);
    const hips = container.skeletons[0].bones[findBone(tree, "Hips")];
    const hipsHeight = Math.abs(hips.getAbsoluteInverseBindMatrix().getTranslation().y);
    assert.ok(hipsHeight > 100 && hipsHeight < 110, `the inverse bind matrix puts the hips at ${hipsHeight}: centimetres`);
  });

  QUnit.test("the right hand's points are on the negative x side: the body's points are in the same mirror as everything else in the model", (assert) => {
    const group = vertexGroup(skin, [findBone(tree, "RightHand")], 0.5);
    const meanX = group.reduce((sum, v) => sum + skin.positions[v * 3], 0) / group.length;
    assert.ok(meanX < -0.3, `${meanX}`);
  });

  QUnit.test("the points that the head bone mostly moves are the head: they are all above the shoulders", (assert) => {
    const group = vertexGroup(skin, [findBone(tree, "Head")], 0.6);
    assert.ok(group.length > 800 && group.length < 3000, `${group.length}`);
    for (const v of group) if (skin.positions[v * 3 + 1] < 1.4) return assert.ok(false, `point ${v} is at ${skin.positions[v * 3 + 1]}`);
    assert.ok(true);
  });

  QUnit.test("the weight of the forearm bone is all of it in the middle of the forearm and nothing on the other side of the body", (assert) => {
    const weights = weightOnBone(skin, findBone(tree, "RightForeArm"));
    assert.ok(Math.max(...weights) > 0.99);
    let farSide = 0;
    for (let v = 0; v < skin.count; v++) if (skin.positions[v * 3] > 0.1) farSide += weights[v];
    assert.ok(farSide < 1e-6, `${farSide}`);
  });

  QUnit.test("the points of a hand fit a box that is about as long as a hand, with its long axis pointing down the arm", (assert) => {
    const group = vertexGroup(skin, [findBone(tree, "RightHand")], 0.5);
    const frame = frameOf(skin.positions, group, "pca");
    assert.ok(frame.half[0] > 0.06 && frame.half[0] < 0.14, `half-length ${frame.half[0]}`);
    assert.ok(frame.half[0] > frame.half[1] && frame.half[1] >= frame.half[2]);
  });
});

QUnit.module("ARMOUR_PIECES", (hooks) => {
  let engine, scene, container, tree;
  hooks.before(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    tree = boneTree(container.skeletons[0]);
  });
  hooks.after(() => {
    scene.dispose();
    engine.dispose();
  });

  QUnit.test("each piece has an id, a label, bones, a shape that exists, an axis mode, a weight and a gap, and no two ids match", (assert) => {
    const ids = ARMOUR_PIECES.map((piece) => piece.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    for (const piece of ARMOUR_PIECES) {
      assert.ok(piece.label.length > 0 && piece.bones.length > 0, piece.id);
      assert.true(Object.hasOwn(ARMOUR_SHAPES, piece.shape), piece.id);
      assert.true(piece.axis === "pca" || piece.axis === "y", piece.id);
      assert.ok(piece.minWeight > 0 && piece.minWeight <= 1 && piece.margin > 0, piece.id);
      assert.strictEqual(piece.color.length, 3, piece.id);
    }
  });

  QUnit.test("the lab's characters have the bones for every piece", (assert) => {
    for (const piece of ARMOUR_PIECES) assert.ok(pieceBones(tree, piece) !== null, piece.id);
  });

  QUnit.test("a model with other names for its bones cannot wear a piece, and is told so by there being no bones", (assert) => {
    const other = boneTree(fakeSkeleton([["root", null], ["hand.R", 0]]));
    for (const piece of ARMOUR_PIECES) assert.strictEqual(pieceBones(other, piece), null, piece.id);
  });

  QUnit.test("findPiece finds one by id, and nothing for any other word", (assert) => {
    assert.strictEqual(findPiece("helmet").label, "Helmet");
    assert.strictEqual(findPiece("toString"), null);
    assert.strictEqual(findPiece("crown"), null);
  });
});

QUnit.module("ArmourSet, on the real fire bender", (hooks) => {
  let engine, scene, container, body, tree, set, player;
  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    body = container.meshes.find((mesh) => mesh.skeleton && mesh.getTotalVertices() > 100);
    tree = boneTree(container.skeletons[0]);
    set = new ArmourSet(scene, body, tree);
    player = new ClipPlayer(container.animationGroups);
    scene.render();
  });
  hooks.afterEach(() => {
    set.dispose();
    player.dispose();
    scene.dispose();
    engine.dispose();
  });

  QUnit.test("every piece is available to this model", (assert) => {
    assert.strictEqual(set.available().length, ARMOUR_PIECES.length);
  });

  QUnit.test("a piece is a skinned mesh that shares the body's skeleton, with four influences and weights that add up to 1", (assert) => {
    assert.ok(set.put("helmet"));
    const mesh = set.worn.get("helmet").mesh;
    const kind = BABYLON.VertexBuffer;
    assert.strictEqual(mesh.skeleton, body.skeleton);
    assert.strictEqual(mesh.numBoneInfluencers, 4);
    const weights = mesh.getVerticesData(kind.MatricesWeightsKind);
    const indices = mesh.getVerticesData(kind.MatricesIndicesKind);
    assert.strictEqual(weights.length, mesh.getTotalVertices() * 4);
    for (let v = 0; v < mesh.getTotalVertices(); v++) {
      assert.ok(Math.abs(weights[v * 4] + weights[v * 4 + 1] + weights[v * 4 + 2] + weights[v * 4 + 3] - 1) < 1e-3, `point ${v}`);
      if (v > 5) break;
    }
    assert.ok(Math.max(...indices) <= 23);
  });

  QUnit.test("a piece stands where the body stands: the same parent and the same size, so that the same bone matrices put it in the same space", (assert) => {
    set.put("chest");
    const mesh = set.worn.get("chest").mesh;
    assert.strictEqual(mesh.parent, body.parent);
    assert.deepEqual(mesh.scaling.asArray(), body.scaling.asArray());
    assert.true(mesh.alwaysSelectAsActiveMesh);
    assert.false(mesh.isPickable);
  });

  QUnit.test("every piece can be put on, and each fits its region: the middle of the body's region is inside the piece's box", (assert) => {
    for (const piece of ARMOUR_PIECES) {
      const stats = set.put(piece.id);
      assert.ok(stats, piece.id);
      const group = vertexGroup(set.skin, pieceBones(tree, piece), piece.minWeight);
      const centre = [0, 1, 2].map((a) => group.reduce((sum, v) => sum + set.skin.positions[v * 3 + a], 0) / group.length);
      const box = set.worn.get(piece.id).mesh.getBoundingInfo().boundingBox;
      const inside = [0, 1, 2].every((a) => centre[a] >= box.minimum.asArray()[a] && centre[a] <= box.maximum.asArray()[a]);
      assert.true(inside, `${piece.id}`);
    }
  });

  QUnit.test("the fit is measured: how far, on average and at worst, the new points were from the body points whose weights they copied", (assert) => {
    const stats = set.put("gloveRight");
    assert.ok(stats.points > 100 && stats.triangles > 100 && stats.bodyPoints > 300);
    assert.ok(stats.meanDistance > 0 && stats.meanDistance < 0.06, `${stats.meanDistance}`);
    assert.ok(stats.maxDistance >= stats.meanDistance && stats.maxDistance < 0.12, `${stats.maxDistance}`);
  });

  QUnit.test("a piece that is already on is not made again", (assert) => {
    const first = set.put("helmet");
    const mesh = set.worn.get("helmet").mesh;
    assert.strictEqual(set.put("helmet"), first);
    assert.strictEqual(set.worn.get("helmet").mesh, mesh);
  });

  QUnit.test("a piece that is not in the table cannot be put on", (assert) => {
    assert.strictEqual(set.put("crown"), null);
    assert.strictEqual(set.put("toString"), null);
    assert.strictEqual(set.worn.size, 0);
  });

  QUnit.test("taking a piece off throws it and its material away, and the scene is as it was", (assert) => {
    const meshes = scene.meshes.length;
    const materials = scene.materials.length;
    set.put("bracerLeft");
    assert.true(set.isWorn("bracerLeft"));
    set.take("bracerLeft");
    assert.false(set.isWorn("bracerLeft"));
    assert.strictEqual(scene.meshes.length, meshes);
    assert.strictEqual(scene.materials.length, materials);
    set.take("bracerLeft");
  });

  QUnit.test("a thicker piece stands further from the body: it is bigger, in proportion", (assert) => {
    set.put("gloveRight");
    const widthOf = () => set.worn.get("gloveRight").mesh.getBoundingInfo().boundingBox.extendSize.x;
    const thin = widthOf();
    set.setThickness(3);
    assert.true(set.isWorn("gloveRight"), "and it is still on");
    assert.ok(widthOf() > thin);
    set.setThickness(0.5);
    assert.ok(widthOf() < thin);
  });

  QUnit.test("the thickness is held between its limits", (assert) => {
    set.setThickness(99);
    assert.strictEqual(set.thickness, ARMOUR_LIMITS.thickness.max);
    set.setThickness(NaN);
    assert.strictEqual(set.thickness, ARMOUR_LIMITS.thickness.start);
  });

  QUnit.test("take all off empties the set, and the scene is as it was", (assert) => {
    const meshes = scene.meshes.length;
    ARMOUR_PIECES.forEach((piece) => set.put(piece.id));
    set.takeAll();
    assert.strictEqual(set.worn.size, 0);
    assert.strictEqual(scene.meshes.length, meshes);
  });

  // The proof that it bends: skin the body and a glove by the skeleton, on the computer's own processor (Babylon.js does it on the graphics card, where a test cannot see it),
  // at two moments of a clip. The hand has moved a long way between them. The glove must have moved with it. (The numbers that come out are in centimetres, the bones' own units.)
  QUnit.test("the armour bends with the body: when the hand moves a long way in a punch, the glove goes with it", (assert) => {
    set.put("gloveRight");
    const glove = set.worn.get("gloveRight").mesh;
    const group = vertexGroup(set.skin, [findBone(tree, "RightHand")], 0.5);
    const skinned = () => {
      scene.render();
      // A clone shares its points with the mesh that it was made from, and skinning changes the points: so each copy is given points of its own first, or the skinning would
      // be done to the real body, again and again.
      const copyBody = body.clone("cpu-body");
      const copyGlove = glove.clone("cpu-glove");
      copyBody.makeGeometryUnique();
      copyGlove.makeGeometryUnique();
      copyBody.applySkeleton(copyBody.skeleton);
      copyGlove.applySkeleton(copyGlove.skeleton);
      const kind = BABYLON.VertexBuffer;
      const bodyPositions = copyBody.getVerticesData(kind.PositionKind);
      const glovePositions = copyGlove.getVerticesData(kind.PositionKind);
      const centroid = (positions, list) => [0, 1, 2].map((a) => list.reduce((sum, v) => sum + positions[v * 3 + a], 0) / list.length);
      const result = { hand: centroid(bodyPositions, group), glove: centroid(glovePositions, Array.from({ length: glovePositions.length / 3 }, (_, i) => i)) };
      copyBody.dispose();
      copyGlove.dispose();
      return result;
    };
    player.play("Punch_Combo");
    player.seek(0.1);
    const rest = skinned();
    player.seek(0.9);
    const punch = skinned();
    const move = (a, b) => a.map((value, i) => b[i] - value);
    const handMove = move(rest.hand, punch.hand);
    const gloveMove = move(rest.glove, punch.glove);
    const length = (v) => Math.hypot(...v);
    assert.ok(length(handMove) > 15, `the hand moved ${length(handMove).toFixed(1)} cm`);
    assert.ok(length(handMove.map((value, i) => value - gloveMove[i])) < 5, `the glove moved ${length(gloveMove).toFixed(1)} cm, and the hand ${length(handMove).toFixed(1)} cm`);
  });
});

QUnit.module("what a piece covers", () => {
  // Points in a line along the shape's y axis and across it, for a shape at the origin with axes x, y, z and a reach of 1 along each.
  const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const size = [1, 1, 1];
  const positions = Float32Array.from([
    0, 0, 0, // 0: the middle
    0.9, 0, 0, // 1: near the edge, across
    0, 0.9, 0, // 2: near the end, along
    0.8, 0.8, 0, // 3: in the corner of the box: outside a ball, inside a tube
    0, 1.5, 0, // 4: past the end
    0, -0.5, 0, // 5: below the middle, along
    0.5, 0.95, 0.5, // 6: near the end and off to the side: inside a tube, outside a ball
  ]);
  const all = [0, 1, 2, 3, 4, 5, 6];
  const covered = (shape) => Array.from(coveredPoints(positions, all, [0, 0, 0], axes, size, shape));

  QUnit.test("there is a rule for every shape that a piece can have", (assert) => {
    for (const piece of ARMOUR_PIECES) assert.strictEqual(typeof ARMOUR_COVERS[piece.shape], "function", piece.id);
    assert.deepEqual(Object.keys(ARMOUR_COVERS).sort(), Object.keys(ARMOUR_SHAPES).sort());
  });

  QUnit.test("an egg covers the points that are inside the ball: the ones in the corner of its box are left out", (assert) => {
    assert.deepEqual(covered("egg"), [0, 1, 2, 5]);
  });

  QUnit.test("a tube covers every point that is within its width and between its ends, corners included", (assert) => {
    assert.deepEqual(covered("tube"), [0, 1, 2, 3, 5, 6]);
  });

  QUnit.test("a dome covers only the top of the ball: it stops a tenth below the middle, which is where the face begins", (assert) => {
    const result = covered("dome");
    assert.deepEqual(result, [0, 1, 2]);
    assert.false(result.includes(5), "a point below the middle is under no cap");
  });

  QUnit.test("only the points of the region are looked at: a point that is inside the shape but is not in the list is left alone", (assert) => {
    assert.deepEqual(Array.from(coveredPoints(positions, [0, 3], [0, 0, 0], axes, size, "egg")), [0]);
  });

  QUnit.test("the shape's own size and turn count: a shape that is turned a quarter, and stretched, covers what it is over", (assert) => {
    const turned = [[0, 1, 0], [-1, 0, 0], [0, 0, 1]]; // its x axis is the world's y
    const stretched = [2, 0.5, 1]; // reaches 2 along the world's y, and half along x
    const result = Array.from(coveredPoints(positions, all, [0, 0, 0], turned, stretched, "egg"));
    assert.ok(result.includes(4), "a point at 1.5 up is inside, with a reach of 2 up");
    assert.false(result.includes(1), "a point at 0.9 across is outside, with a reach of 0.5 across");
  });
});

QUnit.module("what the pieces cover, on the real fire bender", (hooks) => {
  let engine, scene, container, body, tree, set;
  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    body = container.meshes.find((mesh) => mesh.skeleton && mesh.getTotalVertices() > 100);
    tree = boneTree(container.skeletons[0]);
    set = new ArmourSet(scene, body, tree);
  });
  hooks.afterEach(() => {
    set.dispose();
    scene.dispose();
    engine.dispose();
  });

  QUnit.test("every piece covers some points of its own region, and never one that its bones do not move", (assert) => {
    for (const piece of ARMOUR_PIECES) {
      set.put(piece.id);
      const covered = set.worn.get(piece.id).covered;
      const region = new Set(vertexGroup(set.skin, pieceBones(tree, piece), piece.minWeight));
      assert.ok(covered.length > 50, `${piece.id} covers ${covered.length}`);
      assert.ok(covered.every((point) => region.has(point)), piece.id);
    }
  });

  // Why only the region is looked at: the same shape, asked of every point of the body, also finds points that are not the chest.
  QUnit.test("the chest plate has arm points inside it, which are not covered, because only the region is looked at", (assert) => {
    const piece = findPiece("chest");
    const group = vertexGroup(set.skin, pieceBones(tree, piece), piece.minWeight);
    const frame = frameOf(set.skin.positions, group, piece.axis);
    const [along, across, depth] = frame.half;
    const size = [across + piece.margin, along + piece.margin / 2, depth + piece.margin];
    const axes = [frame.axes[1], frame.axes[0], frame.axes[2]];
    const everything = Array.from({ length: set.skin.count }, (_, i) => i);
    const fromBody = coveredPoints(set.skin.positions, everything, frame.center, axes, size, piece.shape);
    const fromRegion = coveredPoints(set.skin.positions, group, frame.center, axes, size, piece.shape);
    const region = new Set(group);
    const extra = Array.from(fromBody).filter((point) => !region.has(point));
    const arms = ["LeftArm", "RightArm", "LeftShoulder", "RightShoulder", "LeftForeArm", "RightForeArm"].map((name) => weightOnBone(set.skin, findBone(tree, name)));
    const armWeight = extra.reduce((sum, point) => sum + arms.reduce((total, weights) => total + weights[point], 0), 0) / extra.length;
    assert.ok(extra.length > 50 && fromBody.length > fromRegion.length, `${extra.length} more points inside, from the whole body`);
    assert.ok(armWeight > 0.4, `those points are moved by the arm bones, on average by ${armWeight.toFixed(2)}`);
  });

  QUnit.test("the helmet covers the top of the head and leaves the face: the lowest point it covers is well above the chin", (assert) => {
    set.put("helmet");
    const covered = set.worn.get("helmet").covered;
    const head = vertexGroup(set.skin, [findBone(tree, "Head")], 0.6);
    const height = (point) => set.skin.positions[point * 3 + 1];
    const lowestHead = Math.min(...head.map(height));
    const lowestCovered = Math.min(...Array.from(covered).map(height));
    assert.ok(covered.length < head.length * 0.8, `${covered.length} of ${head.length}`);
    assert.ok(lowestCovered - lowestHead > 0.08, `the helmet covers down to ${lowestCovered.toFixed(3)} m, and the head goes down to ${lowestHead.toFixed(3)} m`);
  });

  QUnit.test("putting a piece on hides the body points that it covers, and taking it off shows them", (assert) => {
    assert.strictEqual(set.mask.hiddenTriangles, 0);
    set.put("chest");
    const hidden = set.mask.hiddenTriangles;
    assert.ok(hidden > 100, `${hidden}`);
    set.take("chest");
    assert.strictEqual(set.mask.hiddenTriangles, 0);
  });

  QUnit.test("changing the thickness makes each piece again, and the body is still hidden under it", (assert) => {
    set.put("chest");
    const before = set.mask.hiddenTriangles;
    set.setThickness(2);
    assert.ok(set.mask.hiddenTriangles > before * 0.7, `${before} then ${set.mask.hiddenTriangles}`);
    assert.strictEqual(set.worn.size, 1);
  });

  QUnit.test("throwing the set away gives the body all its triangles back", (assert) => {
    const original = Array.from(body.getIndices());
    set.put("helmet");
    set.put("gloveRight");
    set.dispose();
    assert.deepEqual(Array.from(body.getIndices()), original);
  });
});
