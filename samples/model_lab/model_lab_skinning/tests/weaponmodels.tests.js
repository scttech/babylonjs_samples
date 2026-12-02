QUnit.module("the shapes of the weapons", (hooks) => {
  let engine, scene;
  hooks.beforeEach(() => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
  });
  hooks.afterEach(() => {
    scene.dispose();
    engine.dispose();
  });

  const bodyOf = (root) => root.getChildMeshes().filter((mesh) => !mesh.name.includes("marker"));
  const boundsOf = (root) => {
    const meshes = bodyOf(root);
    root.computeWorldMatrix(true);
    const min = new BABYLON.Vector3(Infinity, Infinity, Infinity);
    const max = new BABYLON.Vector3(-Infinity, -Infinity, -Infinity);
    for (const mesh of meshes) {
      mesh.computeWorldMatrix(true);
      const box = mesh.getBoundingInfo().boundingBox;
      min.minimizeInPlace(box.minimumWorld);
      max.maximizeInPlace(box.maximumWorld);
    }
    return { min, max, size: max.subtract(min) };
  };

  QUnit.test("there is a builder for every weapon in the table, and for nothing else", (assert) => {
    assert.deepEqual(Object.keys(WEAPON_BUILDERS).sort(), WEAPONS.map((weapon) => weapon.id).sort());
  });

  QUnit.test("each weapon is a node with meshes under it that have a material and cannot be picked", (assert) => {
    for (const weapon of WEAPONS) {
      const root = buildWeapon(weapon.id, scene);
      assert.strictEqual(root.name, `weapon-${weapon.id}`);
      assert.ok(bodyOf(root).length > 0, weapon.id);
      for (const mesh of root.getChildMeshes()) {
        assert.ok(mesh.material, `${weapon.id} ${mesh.name}`);
        assert.false(mesh.isPickable, `${weapon.id} ${mesh.name}`);
      }
    }
  });

  QUnit.test("each has a mark for where it is held, and the two-handed one a second for the other hand, hidden until they are asked for", (assert) => {
    for (const weapon of WEAPONS) {
      const root = buildWeapon(weapon.id, scene);
      assert.strictEqual(root.gripMarkers.length, weapon.offGrip ? 2 : 1, weapon.id);
      for (const marker of root.gripMarkers) {
        assert.false(marker.isEnabled(), `${weapon.id} ${marker.name}`);
        assert.strictEqual(marker.renderingGroupId, SKELETON_GROUP);
      }
    }
  });

  QUnit.test("the marks are coloured by hand: blue for the main hand, which holds the weapon, and orange for the off hand, which is where the second grip is", (assert) => {
    assert.notDeepEqual(MARKER_COLORS.main.asArray(), MARKER_COLORS.off.asArray());
    const root = buildWeapon("spear", scene);
    assert.deepEqual(root.gripMarkers[0].material.emissiveColor.asArray(), MARKER_COLORS.main.asArray());
    assert.deepEqual(root.gripMarkers[1].material.emissiveColor.asArray(), MARKER_COLORS.off.asArray());
  });

  QUnit.test("markSlot colours the held mark for the hand that holds the weapon, and leaves a slot that is not a hand alone", (assert) => {
    const root = buildWeapon("sword", scene);
    markSlot(root, "off");
    assert.deepEqual(root.gripMarkers[0].material.emissiveColor.asArray(), MARKER_COLORS.off.asArray());
    markSlot(root, "main");
    assert.deepEqual(root.gripMarkers[0].material.emissiveColor.asArray(), MARKER_COLORS.main.asArray());
    markSlot(root, "toString");
    markSlot(root, "back");
    assert.deepEqual(root.gripMarkers[0].material.emissiveColor.asArray(), MARKER_COLORS.main.asArray());
  });

  QUnit.test("each weapon has its own colour objects, so that colouring one does not colour another", (assert) => {
    const a = buildWeapon("sword", scene);
    const b = buildWeapon("sword", scene);
    markSlot(a, "off");
    assert.deepEqual(b.gripMarkers[0].material.emissiveColor.asArray(), MARKER_COLORS.main.asArray());
  });

  QUnit.test("the second mark is where the weapon's table says the second hand goes", (assert) => {
    const root = buildWeapon("spear", scene);
    const off = findWeapon("spear").offGrip;
    assert.ok(Math.abs(root.gripMarkers[1].position.y - off.y) < 1e-9);
  });

  QUnit.test("a sword is a metre long, from its pommel to its tip, with its origin in the middle of the handle", (assert) => {
    const { min, max, size } = boundsOf(buildWeapon("sword", scene));
    assert.ok(Math.abs(size.y - 1) < 0.02, `${size.y}`);
    assert.ok(min.y < -0.09 && min.y > -0.13, `pommel at ${min.y}`);
    assert.ok(max.y > 0.85 && max.y < 0.92, `tip at ${max.y}`);
  });

  QUnit.test("a spear is about two metres long, held a little up from its butt", (assert) => {
    const { min, max, size } = boundsOf(buildWeapon("spear", scene));
    assert.ok(size.y > 2.1 && size.y < 2.3, `${size.y}`);
    assert.ok(min.y < -0.55 && max.y > 1.5);
  });

  QUnit.test("a shield is about forty centimetres across, and thin", (assert) => {
    const { size } = boundsOf(buildWeapon("shield", scene));
    assert.ok(size.x > 0.4 && size.x < 0.45, `${size.x}`);
    assert.ok(size.z < 0.2, `${size.z}`);
  });

  QUnit.test("a rock is about ten centimetres", (assert) => {
    const { size } = boundsOf(buildWeapon("rock", scene));
    assert.ok(size.x > 0.08 && size.x < 0.13 && size.y > 0.08 && size.y < 0.13, `${size.asArray()}`);
  });

  QUnit.test("the handles are chunky: these hands are open, and a thick handle fills the palm", (assert) => {
    const handles = { sword: "weapon-sword-handle", axe: "weapon-axe-shaft", spear: "weapon-spear-shaft", shield: "weapon-shield-grip" };
    for (const [id, name] of Object.entries(handles)) {
      const mesh = bodyOf(buildWeapon(id, scene)).find((candidate) => candidate.name === name);
      const box = mesh.getBoundingInfo().boundingBox;
      const width = Math.min(box.maximum.x - box.minimum.x, box.maximum.z - box.minimum.z);
      assert.ok(width >= 0.034, `${id}: ${width}`);
    }
  });

  QUnit.test("each weapon makes its own materials, so that one can be thrown away without hurting another", (assert) => {
    const a = buildWeapon("sword", scene).getChildMeshes()[0].material;
    const b = buildWeapon("sword", scene).getChildMeshes()[0].material;
    assert.notStrictEqual(a, b);
  });

  QUnit.test("an id that is not a weapon, or is not a builder, gives nothing", (assert) => {
    assert.strictEqual(buildWeapon("lightsaber", scene), null);
    assert.strictEqual(buildWeapon("toString", scene), null);
  });

  QUnit.test("the library of weapons says what it has, and makes it", (assert) => {
    assert.true(WEAPON_LIBRARY.has("axe"));
    assert.false(WEAPON_LIBRARY.has("stick"), "the props of the last tutorial are not weapons");
    assert.false(WEAPON_LIBRARY.has("toString"));
    assert.strictEqual(WEAPON_LIBRARY.build("axe", scene).name, "weapon-axe");
  });
});
