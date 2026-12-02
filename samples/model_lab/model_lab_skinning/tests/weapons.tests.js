QUnit.module("STANCES, SLOTS and HANDEDNESS", () => {
  QUnit.test("each stance has a label, one or two hands, and slots that exist", (assert) => {
    for (const [id, stance] of Object.entries(STANCES)) {
      assert.ok(stance.label.length > 0, id);
      assert.ok(stance.hands === 1 || stance.hands === 2, id);
      for (const slot of stance.slots) assert.ok(SLOTS.includes(slot), `${id} ${slot}`);
    }
  });

  QUnit.test("a two-handed weapon is held in the main hand only, and a shield in the off hand only", (assert) => {
    assert.deepEqual(STANCES.twoHand.slots, ["main"]);
    assert.deepEqual(STANCES.shield.slots, ["off"]);
    assert.strictEqual(STANCES.twoHand.hands, 2);
  });

  QUnit.test("a right-handed character has its main hand on the right, and a left-handed one on the left", (assert) => {
    assert.strictEqual(HANDEDNESS.right.side.main, "right");
    assert.strictEqual(HANDEDNESS.right.side.off, "left");
    assert.strictEqual(HANDEDNESS.left.side.main, "left");
    assert.strictEqual(HANDEDNESS.left.side.off, "right");
  });

  QUnit.test("each hand is one of the places that sockets are usually wanted", (assert) => {
    const ids = SOCKET_PRESETS.map((preset) => preset.id);
    for (const info of Object.values(HANDEDNESS)) for (const slot of SLOTS) assert.ok(ids.includes(info[slot]), info[slot]);
  });
});

QUnit.module("WEAPONS", () => {
  QUnit.test("each has an id, a label, a stance that exists, and a grip that is within the limits of an offset", (assert) => {
    const ids = WEAPONS.map((weapon) => weapon.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    for (const weapon of WEAPONS) {
      assert.ok(weapon.label.length > 0, weapon.id);
      assert.ok(Object.hasOwn(STANCES, weapon.stance), weapon.id);
      assert.deepEqual(makeOffset(weapon.grip), weapon.grip, `${weapon.id}: a grip that is held to the limits is not the grip that was written`);
      assert.strictEqual(typeof weapon.throwable, "boolean", weapon.id);
    }
  });

  QUnit.test("only the weapons that are held in two hands have a second grip", (assert) => {
    for (const weapon of WEAPONS) assert.strictEqual(weapon.offGrip !== null, STANCES[weapon.stance].hands === 2, weapon.id);
  });

  QUnit.test("there is at least one weapon for each stance", (assert) => {
    for (const stance of Object.keys(STANCES)) assert.ok(WEAPONS.some((weapon) => weapon.stance === stance), stance);
  });

  QUnit.test("findWeapon finds one by its id, and nothing for any other word", (assert) => {
    assert.strictEqual(findWeapon("sword").label, "Sword");
    assert.strictEqual(findWeapon("lightsaber"), null);
    assert.strictEqual(findWeapon("toString"), null);
  });
});

QUnit.module("fitsSlot", () => {
  QUnit.test("says where each kind of weapon can be held", (assert) => {
    assert.true(fitsSlot(findWeapon("sword"), "main"));
    assert.true(fitsSlot(findWeapon("sword"), "off"));
    assert.true(fitsSlot(findWeapon("spear"), "main"));
    assert.false(fitsSlot(findWeapon("spear"), "off"));
    assert.false(fitsSlot(findWeapon("shield"), "main"));
    assert.true(fitsSlot(findWeapon("shield"), "off"));
  });

  QUnit.test("nothing fits anywhere, and a slot that does not exist is not a place", (assert) => {
    assert.false(fitsSlot(null, "main"));
    assert.false(fitsSlot(findWeapon("sword"), "back"));
  });
});

QUnit.module("mirrorOffset and gripFor", () => {
  const offset = makeOffset({ position: { x: 0.03, y: 0.07, z: -0.02 }, rotation: { x: -120, y: 30, z: 45 }, scale: 1.5 });

  QUnit.test("a mirrored offset has the x of its position reversed, and its turns about y and z reversed", (assert) => {
    const mirrored = mirrorOffset(offset);
    assert.deepEqual(mirrored.position, { x: -0.03, y: 0.07, z: -0.02 });
    assert.deepEqual(mirrored.rotation, { x: -120, y: -30, z: -45 });
    assert.strictEqual(mirrored.scale, 1.5);
  });

  QUnit.test("mirroring twice is the offset again, and the offset that was given is left as it was", (assert) => {
    assert.deepEqual(mirrorOffset(mirrorOffset(offset)), offset);
    assert.strictEqual(offset.position.x, 0.03);
  });

  QUnit.test("an offset of nothing mirrors to itself", (assert) => {
    assert.deepEqual(mirrorOffset(makeOffset()), makeOffset());
  });

  QUnit.test("the grip for the right hand is the weapon's own, and for the left hand it is mirrored", (assert) => {
    const sword = findWeapon("sword");
    assert.deepEqual(gripFor(sword, "right"), makeOffset(sword.grip));
    assert.deepEqual(gripFor(sword, "left"), mirrorOffset(makeOffset(sword.grip)));
  });

  QUnit.test("the second grip is a copy of a point on the weapon, and a one-handed weapon has none", (assert) => {
    const spear = findWeapon("spear");
    assert.deepEqual(offGripPoint(spear), spear.offGrip);
    assert.notStrictEqual(offGripPoint(spear), spear.offGrip);
    assert.strictEqual(offGripPoint(findWeapon("sword")), null);
  });
});
