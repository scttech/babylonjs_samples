QUnit.module("SocketRig, on the real fire bender", (hooks) => {
  let engine, scene, container, tree, rig, hand, joints;
  const near = (a, b, tolerance = 1e-3) => Math.abs(a - b) < tolerance;
  const tipOf = (item, length = 1) => BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(0, length, 0), item.holder.getWorldMatrix());
  const originOf = (item) => item.holder.getAbsolutePosition();

  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    tree = boneTree(container.skeletons[0]);
    rig = new SocketRig(scene, container.skeletons[0], tree);
    hand = findBone(tree, "RightHand");
    joints = jointPositions(container.skeletons[0]);
    scene.render();
  });
  hooks.afterEach(() => {
    rig.dispose();
    scene.dispose();
    engine.dispose();
  });

  QUnit.test("the lab's bones are in a mirror, and a hundredth of the size: this is what describeSpace finds, and why a socket has to correct both", (assert) => {
    const space = rig.inspect(hand);
    assert.ok(near(Math.abs(space.scale.x), 0.01, 1e-6) && near(Math.abs(space.scale.y), 0.01, 1e-6) && near(Math.abs(space.scale.z), 0.01, 1e-6));
    assert.true(space.mirrored);
    assert.true(space.determinant < 0);
    assert.ok(space.socket.x > 99 && space.socket.y > 99 && space.socket.z < -99);
  });

  QUnit.test("inspect says nothing of a bone that is not there", (assert) => {
    assert.strictEqual(rig.inspect(99), null);
  });

  QUnit.test("where the mirror comes from: climbing from a bone to the top, the loader's own root has a negative z scale, and the scene is left-handed", (assert) => {
    const names = [];
    let node = container.skeletons[0].bones[hand].getTransformNode();
    while (node) {
      names.push(node.name);
      if (!node.parent) break;
      node = node.parent;
    }
    assert.strictEqual(names[names.length - 1], "__root__");
    assert.strictEqual(node.scaling.z, -1);
    assert.strictEqual(node.scaling.x, 1);
    assert.false(scene.useRightHandedSystem);
  });

  QUnit.test("where the hundredth comes from: the character's own root is scaled to 0.01, and the bones themselves are not scaled at all", (assert) => {
    const bone = container.skeletons[0].bones[hand].getTransformNode();
    assert.deepEqual(bone.scaling.asArray(), [1, 1, 1]);
    const character = scene.getTransformNodeByName("target_character");
    assert.ok(near(character.scaling.x, 0.01, 1e-9));
  });

  QUnit.test("a prop put straight on a bone, with no socket, would be mirrored: its world matrix turns the world inside out", (assert) => {
    const node = container.skeletons[0].bones[hand].getTransformNode();
    const loose = BABYLON.MeshBuilder.CreateBox("loose", { size: 0.1 }, scene);
    loose.parent = node;
    loose.computeWorldMatrix(true);
    assert.true(loose.getWorldMatrix().determinant() < 0);
    loose.dispose();
  });

  QUnit.test("a prop put straight on a bone, with no socket, would be a centimetre long", (assert) => {
    const node = container.skeletons[0].bones[hand].getTransformNode();
    const tip = BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(0, 1, 0), node.getWorldMatrix());
    assert.ok(near(BABYLON.Vector3.Distance(tip, node.getAbsolutePosition()), 0.01, 1e-4));
  });

  QUnit.test("with a socket it is a metre long, as it was made", (assert) => {
    const item = rig.get(rig.attach(hand, "stick"));
    assert.ok(near(BABYLON.Vector3.Distance(tipOf(item), originOf(item)), 1, 1e-4));
  });

  QUnit.test("the socket is not mirrored, and not scaled: its world matrix has a positive determinant and a size of 1", (assert) => {
    const item = rig.get(rig.attach(hand, "stick"));
    assert.true(item.socket.getWorldMatrix().determinant() > 0);
    assert.true(item.holder.getWorldMatrix().determinant() > 0);
    assert.ok(near(Math.abs(item.socket.absoluteScaling.x), 1, 1e-4) && near(Math.abs(item.socket.absoluteScaling.z), 1, 1e-4));
  });

  QUnit.test("a prop is held at the bone's joint", (assert) => {
    const item = rig.get(rig.attach(hand, "cube"));
    assert.ok(BABYLON.Vector3.Distance(originOf(item), joints[hand]) < 1e-3);
  });

  QUnit.test("the socket's y axis is the bone's own y axis, which in these hands points along the fingers", (assert) => {
    const item = rig.get(rig.attach(hand, "stick"));
    const along = tipOf(item).subtract(originOf(item)).normalize();
    const node = container.skeletons[0].bones[hand].getTransformNode();
    const boneY = BABYLON.Vector3.TransformNormal(BABYLON.Axis.Y, node.getWorldMatrix()).normalize();
    assert.ok(BABYLON.Vector3.Distance(along, boneY) < 1e-3, `${along.asArray()} vs ${boneY.asArray()}`);
    assert.ok(along.y < -0.5, "the hand hangs down, so the fingers point down");
  });

  QUnit.test("the prop is not mirrored: the plate's knob stays on the same side of it as it was made", (assert) => {
    const item = rig.get(rig.attach(hand, "plate"));
    const knob = item.prop.getChildMeshes().find((mesh) => mesh.name === "prop-plate-knob");
    knob.computeWorldMatrix(true);
    const plate = item.prop.getChildMeshes().find((mesh) => mesh.name === "prop-plate-box");
    const toKnob = knob.getAbsolutePosition().subtract(plate.getAbsolutePosition());
    const towardsMinusZ = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(0, 0, -1), item.holder.getWorldMatrix()).normalize();
    assert.ok(BABYLON.Vector3.Dot(toKnob.normalize(), towardsMinusZ) > 0.99);
  });

  QUnit.test("the prop goes with the hand through a clip", (assert) => {
    const item = rig.get(rig.attach(hand, "cube"));
    const rest = originOf(item).clone();
    const player = new ClipPlayer(container.animationGroups);
    player.play("Punch_Combo");
    player.seek(1);
    scene.render();
    const joint = jointPositions(container.skeletons[0])[hand];
    assert.ok(BABYLON.Vector3.Distance(originOf(item), joint) < 1e-3, "still at the joint");
    assert.ok(BABYLON.Vector3.Distance(originOf(item), rest) > 0.05, "and the joint has moved");
    player.dispose();
  });

  QUnit.test("moving a prop is in metres, along the socket's axes, whatever the bone is scaled to", (assert) => {
    const id = rig.attach(hand, "cube");
    const item = rig.get(id);
    rig.setOffset(id, { position: { y: 0.2 } });
    assert.ok(near(BABYLON.Vector3.Distance(originOf(item), item.socket.getAbsolutePosition()), 0.2, 1e-4));
  });

  QUnit.test("turning a prop by 90 degrees turns the way it points by a right angle", (assert) => {
    const id = rig.attach(hand, "stick");
    const item = rig.get(id);
    const before = tipOf(item).subtract(originOf(item)).normalize();
    rig.setOffset(id, { rotation: { z: 90 } });
    scene.render();
    const after = tipOf(item).subtract(originOf(item)).normalize();
    assert.ok(Math.abs(BABYLON.Vector3.Dot(before, after)) < 1e-3);
  });

  QUnit.test("scaling a prop by 2 makes the stick two metres long", (assert) => {
    const id = rig.attach(hand, "stick");
    rig.setOffset(id, { scale: 2 });
    const item = rig.get(id);
    assert.ok(near(BABYLON.Vector3.Distance(tipOf(item), originOf(item)), 2, 1e-4));
  });

  QUnit.test("an offset is held between its limits, and can be put back", (assert) => {
    const id = rig.attach(hand, "cube");
    rig.setOffset(id, { position: { x: 9 } });
    assert.strictEqual(rig.get(id).offset.position.x, OFFSET_LIMITS.position.max);
    rig.resetOffset(id);
    assert.true(isRestingOffset(rig.get(id).offset));
    assert.strictEqual(rig.get(id).holder.position.x, 0);
  });

  QUnit.test("setProp swaps what is in the socket, keeps the offset, and throws the old prop and its materials away", (assert) => {
    const id = rig.attach(hand, "stick");
    rig.setOffset(id, { position: { x: 0.1 } });
    const materials = scene.materials.length;
    assert.true(rig.setProp(id, "cube"));
    assert.strictEqual(rig.get(id).propId, "cube");
    assert.strictEqual(rig.get(id).offset.position.x, 0.1);
    assert.strictEqual(scene.getMeshByName("prop-stick-shaft"), null);
    assert.ok(scene.getMeshByName("prop-cube-box"));
    assert.strictEqual(scene.materials.length, materials);
    assert.false(rig.setProp(id, "sword"));
    assert.strictEqual(rig.get(id).propId, "cube");
  });

  QUnit.test("remove takes the whole socket away, and leaves the scene as it was", (assert) => {
    const meshes = scene.meshes.length;
    const nodes = scene.transformNodes.length;
    const materials = scene.materials.length;
    const id = rig.attach(hand, "plate");
    rig.remove(id);
    assert.strictEqual(rig.items.length, 0);
    assert.strictEqual(scene.meshes.length, meshes);
    assert.strictEqual(scene.transformNodes.length, nodes);
    assert.strictEqual(scene.materials.length, materials);
  });

  QUnit.test("several props can be on a model at once, on different bones, each its own", (assert) => {
    const a = rig.attach(hand, "stick");
    const b = rig.attach(findBone(tree, "Head"), "cube");
    const c = rig.attach(findBone(tree, "Spine2"), "plate");
    assert.strictEqual(new Set([a, b, c]).size, 3);
    rig.remove(b);
    assert.deepEqual(rig.items.map((item) => item.propId), ["stick", "plate"]);
  });

  QUnit.test("there is a limit to how many, and the next one is refused", (assert) => {
    for (let i = 0; i < SOCKET_LIMITS.attachments.max; i++) assert.notStrictEqual(rig.attach(hand, "cube"), null);
    assert.strictEqual(rig.attach(hand, "cube"), null);
  });

  QUnit.test("a prop that is not in the table, or a bone that is not there, is refused", (assert) => {
    assert.strictEqual(rig.attach(hand, "sword"), null);
    assert.strictEqual(rig.attach(99, "cube"), null);
    assert.strictEqual(rig.items.length, 0);
  });

  QUnit.test("the axes are hidden until they are asked for, and a socket made later follows the choice", (assert) => {
    const first = rig.get(rig.attach(hand, "cube"));
    assert.false(first.axes.isEnabled());
    rig.setAxes(true);
    assert.true(first.axes.isEnabled());
    const second = rig.get(rig.attach(findBone(tree, "Head"), "cube"));
    assert.true(second.axes.isEnabled());
    rig.setAxes(false);
    assert.false(second.axes.isEnabled());
  });

  QUnit.test("the axes are drawn over the model, and cannot be picked", (assert) => {
    const item = rig.get(rig.attach(hand, "cube"));
    assert.strictEqual(item.axes.renderingGroupId, SKELETON_GROUP);
    assert.false(item.axes.isPickable);
  });

  QUnit.test("when the model is thrown away first, the rig can still be disposed", (assert) => {
    rig.attach(hand, "stick");
    removeModel(container);
    rig.dispose();
    assert.strictEqual(rig.items.length, 0);
  });
});
