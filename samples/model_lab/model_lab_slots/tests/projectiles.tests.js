QUnit.module("THROW", () => {
  QUnit.test("every number of throwing is a number that makes sense", (assert) => {
    for (const [name, value] of Object.entries(THROW)) assert.ok(Number.isFinite(value) && value >= 0, name);
    assert.ok(THROW.gravity > 0 && THROW.lifetime > 0);
  });
});

QUnit.module("ballistic", () => {
  QUnit.test("at the moment of letting go, a thing is where it was", (assert) => {
    assert.deepEqual(ballistic({ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 6 }, 0), { x: 1, y: 2, z: 3 });
  });

  QUnit.test("with nothing but gravity, a thing drops by half g t squared", (assert) => {
    assert.deepEqual(ballistic({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 1, 10), { x: 0, y: -5, z: 0 });
    assert.deepEqual(ballistic({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 2, 10), { x: 0, y: -20, z: 0 });
  });

  QUnit.test("the sideways motion is a steady speed", (assert) => {
    const at = ballistic({ x: 0, y: 5, z: 0 }, { x: 2, y: 0, z: -3 }, 2, 10);
    assert.strictEqual(at.x, 4);
    assert.strictEqual(at.z, -6);
  });

  QUnit.test("stepping a body along in small steps comes to the same place as the closed form", (assert) => {
    const body = { position: { x: 0, y: 10, z: 0 }, velocity: { x: 3, y: 4, z: 1 }, age: 0, resting: false };
    for (let i = 0; i < 500; i++) stepBody(body, 0.001);
    const exact = ballistic({ x: 0, y: 10, z: 0 }, { x: 3, y: 4, z: 1 }, 0.5);
    assert.ok(Math.abs(body.position.x - exact.x) < 0.01 && Math.abs(body.position.y - exact.y) < 0.02 && Math.abs(body.position.z - exact.z) < 0.01);
  });
});

QUnit.module("throwVelocity and stepBody", () => {
  QUnit.test("a throw goes forward at the speed, and up by the lift", (assert) => {
    assert.deepEqual(throwVelocity({ x: 0, z: 1 }), { x: 0, y: THROW.lift, z: THROW.speed });
    assert.deepEqual(throwVelocity({ x: -1, z: 0 }), { x: -THROW.speed, y: THROW.lift, z: 0 });
  });

  QUnit.test("gravity pulls the velocity down, and the velocity moves the thing", (assert) => {
    const body = { position: { x: 0, y: 5, z: 0 }, velocity: { x: 1, y: 0, z: 0 }, age: 0, resting: false };
    stepBody(body, 0.1);
    assert.ok(body.velocity.y < 0);
    assert.ok(body.position.x > 0 && body.position.y < 5);
    assert.ok(Math.abs(body.age - 0.1) < 1e-12);
  });

  QUnit.test("the floor stops a thing: it rests on it, still", (assert) => {
    const body = { position: { x: 0, y: 0.1, z: 0 }, velocity: { x: 2, y: -5, z: 1 }, age: 0, resting: false };
    stepBody(body, 0.1);
    assert.true(body.resting);
    assert.strictEqual(body.position.y, THROW.floor);
    assert.deepEqual(body.velocity, { x: 0, y: 0, z: 0 });
  });

  QUnit.test("a thing that is resting stays where it is, and only gets older", (assert) => {
    const body = { position: { x: 1, y: THROW.floor, z: 2 }, velocity: { x: 0, y: 0, z: 0 }, age: 1, resting: true };
    stepBody(body, 0.5);
    assert.deepEqual(body.position, { x: 1, y: THROW.floor, z: 2 });
    assert.strictEqual(body.age, 1.5);
  });

  QUnit.test("a thrown thing always comes down, whatever the throw", (assert) => {
    for (const lift of [0, 2.5, 8]) {
      const body = { position: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: lift, z: 3 }, age: 0, resting: false };
      for (let i = 0; i < 1000 && !body.resting; i++) stepBody(body, 0.01);
      assert.true(body.resting, `lift ${lift}`);
    }
  });
});

QUnit.module("Projectiles", (hooks) => {
  let engine, scene, projectiles;
  hooks.beforeEach(() => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    projectiles = new Projectiles(scene);
  });
  hooks.afterEach(() => {
    scene.dispose();
    engine.dispose();
  });

  const thrown = () => {
    const node = buildProp("cube", scene);
    node.position.set(0, 1, 0);
    return node;
  };

  QUnit.test("a launched thing moves along its velocity, and falls", (assert) => {
    const node = thrown();
    projectiles.launch(node, { x: 0, y: 0, z: 4 });
    projectiles.update(0.1);
    assert.ok(node.position.z > 0.3);
    assert.ok(node.position.y < 1);
  });

  QUnit.test("it spins in the air, and stops spinning on the floor", (assert) => {
    const node = thrown();
    projectiles.launch(node, { x: 0, y: 0, z: 1 });
    projectiles.update(0.05);
    const turned = node.rotationQuaternion.clone();
    assert.false(turned.equals(BABYLON.Quaternion.Identity()));
    for (let i = 0; i < 100; i++) projectiles.update(0.02);
    const landed = node.rotationQuaternion.clone();
    projectiles.update(0.02);
    assert.true(node.rotationQuaternion.equals(landed));
  });

  QUnit.test("it comes to rest on the floor", (assert) => {
    const node = thrown();
    projectiles.launch(node, { x: 0, y: 0, z: 2 });
    for (let i = 0; i < 100; i++) projectiles.update(0.02);
    assert.strictEqual(node.position.y, THROW.floor);
  });

  QUnit.test("a thing that has lain there long enough is thrown away, with its materials", (assert) => {
    const before = scene.materials.length;
    const node = thrown();
    assert.strictEqual(scene.materials.length, before + 1, "the cube made one material");
    projectiles.launch(node, { x: 0, y: 0, z: 2 });
    assert.strictEqual(projectiles.items.length, 1);
    for (let i = 0; i < 300 && projectiles.items.length > 0; i++) projectiles.update(0.05);
    assert.strictEqual(projectiles.items.length, 0);
    assert.true(node.isDisposed());
    assert.strictEqual(scene.materials.length, before, "and it was thrown away with the thing");
  });

  QUnit.test("clear throws everything away", (assert) => {
    const a = thrown();
    const b = thrown();
    projectiles.launch(a, { x: 0, y: 0, z: 1 });
    projectiles.launch(b, { x: 0, y: 0, z: 1 });
    projectiles.clear();
    assert.strictEqual(projectiles.items.length, 0);
    assert.true(a.isDisposed() && b.isDisposed());
  });
});
