# Tutorial: Model Lab, Weapons -- Swap What You Hold

<img src="../assets/images/model_lab_logo_small.webp" alt="GLB Model Lab" width="360">

The [Sockets tutorial](../model_lab_sockets/TUTORIAL.md) put a stick in a hand. This tutorial turns that into **weapons**: a sword, an axe, a spear, a shield and a rock, each held the way it should be held, swapped with a menu, and, for the rock, thrown. The new idea is that **a weapon is not only a shape. It also says how it is held**: where the hand goes on it, which way it points out of the fist, whether it needs one hand or two. Games keep that with the weapon, in a table, and this tutorial builds the table, the code that reads it, and the rules (a spear takes both hands, a shield goes on the off arm).

You write the code; this document tells you what to write, and why. Two questions that came up while this series was being built are answered in their own sections below: **what do games do about a hand that does not close?** (these characters have open hands) and **how do you hold a weapon in the left hand?** (it is not as simple as copying the right).

By the end you'll have a page where you can:

- **Equip a weapon in the main hand or the off hand** from menus that offer only what fits: a sword, an axe, a spear and a rock in the main hand; a sword, an axe, a shield and a rock in the off hand. A weapon that does not fit is refused with a sentence that says why
- **Swap** one for another, and **change which hand is the main one**: a left-handed character holds its sword in the left hand, with the grip **mirrored**
- **Hold a spear in two hands**: it takes both (the off hand is emptied), and the panel says **how far the off hand is from the spear's second grip**, which is how you can see what an animation or IK would have to close
- **See where the hands go**: a switch marks where each hand goes on a weapon: **blue for the main hand, orange for the off hand** (so with a spear, the orange mark is where the off hand should be)
- **Throw a rock** (or an axe, or a spear): it leaves the hand where it is, flies in an arc and lands
- Unit tests for all of it: **439 passing tests**, 98 of them new, and two of them are the evidence for how the left-hand grip is mirrored

**What you'll learn:** how to keep *how a thing is held* as data with the thing, how a grip for the left hand is the right-hand grip reflected (and how that was worked out, by trying every way of reversing signs and measuring), how to make the same rig of sockets take a different library of things, how to take a thing out of a socket without it jumping, a little physics (gravity, velocity, an arc, a floor), and what games do about hands that do not close.

**Before you start:** do the [Sockets tutorial](../model_lab_sockets/TUTORIAL.md) first (or have its finished sample): this one builds on it, and changes three small things in its code.

## Words you'll meet

| Word | What it means |
|------|---------------|
| **Weapon** | Here, anything held in a hand with a shape and a way of being held: a sword, a shield and a rock are all "weapons" to the code. |
| **Grip** | Where a weapon is held and how it is turned in the hand: an **offset** (see the Sockets tutorial) that is part of the weapon's data. |
| **Stance** | How many hands a weapon takes and where it can go: *one hand*, *two hands*, *shield arm* or *carried*. |
| **Slot** | A place on the character that holds one thing: here, the **main hand** and the **off hand**. |
| **Main hand** and **off hand** | The main hand is the one the character favours (the right, for a right-handed character); the off hand is the other. A character's *handedness* says which is which. |
| **Second grip** (**off grip**) | A second place on a two-handed weapon where the other hand goes: further along the spear's shaft. |
| **Mirror a grip** | To turn a grip for the right hand into the one for the left, so that the weapon sits in the mirror-image place. |
| **IK** (**inverse kinematics**) | Working *backwards* from where a hand should be to how the arm must bend to put it there. It is how a hand reaches a handlebar, or a second grip, when no animation was made for it. Babylon.js has a controller for it. This tutorial only *measures* the gap that IK would close. |
| **Velocity** | How fast a thing moves *and in which direction*: a number for each axis. |
| **Gravity** | A pull that changes a thing's velocity downwards, a little more every moment. |
| **Projectile** | A thing that has been let go of and is flying. |
| **Library** | A source of things that a rig can put in sockets: anything that can say whether it has a thing and make it. The props of the last tutorial are one library; the weapons are another. |
| **Detach** | To take a thing out of a socket **without moving it**: it stays exactly where it was in the world, and is no longer a child of the bone. |

## The open hand: what games do, and what this lab does

The characters in this lab have **open hands**. A held weapon follows the hand perfectly (the Sockets tutorial proved it) and still does not look *held*. That is not a bug in the socket: it is the model. When the skeleton was drawn in the Skeleton tutorial, the right hand showed **"Children: none (an end)"**: all 24 bones stop at the wrist. There are **no finger bones**, so there is nothing to curl. The hand's shape is baked into the mesh, open, and a socket cannot change a mesh.

Here is what games usually do about it, and what applies to these models:

| Technique | What it is | Needs | In this lab |
|---|---|---|---|
| **Grip poses on finger bones** | Each kind of weapon has a pose that curls the fingers, played on top of the body's animation as a *layer* on the hand and finger bones. This is what bigger games do. | Finger bones | Not possible with these models. It is planned for a **later, advanced tutorial** (*Hands, grips and mounts*), with models that **have finger bones**, which can be rigged in Blender or found already rigged |
| **Swap the hand** | Keep a fist (or a gripping hand) as a separate part and show it instead of the open one. The usual version is a **glove or gauntlet** armour piece that is already a fist. | A hand that is a separate part, or armour that covers it | **Tutorials 7 and 8** (skinned armour and slots): a *hands slot* with a fist-shaped glove |
| **Hide the gap** | Put the handle where it covers the palm and where the fingers would be, and make handles chunky. Many stylized and mobile games do only this. | Careful grip offsets | **This tutorial**: every handle is thick (a test checks it), and the grips put it through the palm |
| **Grip data on the weapon** | Where each hand goes on the weapon, and which stance it needs, kept with the weapon. | Nothing special | **This tutorial** |
| **A stance for animations** | A set of clips for each stance (a two-handed idle, walk and run), chosen by the weapon in the hand. | The clips | The **stance** field is there for it; the lab's characters have no two-handed clips of their own |
| **IK for the off hand** | Reach the second hand to the second grip. | An IK controller | Measured here (the *gap*), done in a later tutorial if wanted |
| **An animation event to let go** | A throw clip fires an event at the frame where the hand opens, and the code lets go of the rock. | Events in clips | **Tutorial 10** does events; here a button lets go |

Your three examples, in these terms: a **one-handed sword** is a grip that puts the handle through the palm and a one-handed stance; a **two-handed spear** is a grip for the main hand, a second grip for the off hand, and (in a real game) a two-handed animation set or IK for the off hand; a **rock to throw** is carried in the palm and **detached** at the moment of the throw.

## Mirroring a grip: how it was found

A grip is an offset *from the right hand's socket*. The left hand's socket is not the right hand's with a different name: **its axes are the right hand's, mirrored**. So the same offset puts the weapon in the wrong place, and a left-hand grip has to be worked out. Here is how it was done, so that you do not have to take the formula on trust.

**Look at the axes.** The directions of each hand's own x, y and z axes at the rest pose (the socket's own axes are the same, as the Sockets tutorial showed) were printed, in world coordinates:

| | x axis | y axis | z axis |
|---|---|---|---|
| **Right hand** | 0.84, 0.38, -0.40 | 0.48, -0.85, 0.20 | 0.26, 0.36, 0.89 |
| **Left hand** | 0.84, -0.33, 0.43 | -0.45, -0.87, 0.20 | -0.31, 0.36, 0.88 |

Mirror the right hand's axes across the middle of the body (reverse the first number of each) and compare. The left hand's **y** is the mirror of the right's (-0.48 against -0.45, with the rest the same), and so is its **z**. Its **x** is not the mirror but the *opposite* of it: the mirror of the right's x would be -0.84, 0.38, -0.40, and the left's is 0.84, -0.33, 0.43, which is that with every sign reversed. (A mirror of a right-handed frame is a left-handed one, so to keep the left hand's frame right-handed too, one axis has to be reversed: it is x.)

**Work out what that does to an offset.** A position `(a, b, c)` in the right hand's frame is, after the mirror, in the left hand's frame at `(-a, b, c)`: only the x is reversed. A turn is harder to think about, and here the answer comes from a rule: a turn about an axis that *lies in* the mirror (y and z) goes the other way round, and a turn about the axis that is *across* it (x) goes the same way. So a mirrored offset is: position `(-x, y, z)`, rotation `(rx, -ry, -rz)`, same size. That is `mirrorOffset` in Step 1.

**Then check, by trying everything.** There are 2 x 2 x 2 ways of reversing the signs of a position and 2 x 2 x 2 for a rotation: **64**. A test (in Step 5) tries **all of them** on a grip with a turn about every axis, measures how far four points of the sword land from where the mirror image of the right-hand sword has them, and sorts the results. The best of the 64 is the formula above, with a clear margin over the next. It is the evidence that the reasoning was right, and it would catch a later change that broke it.

**The error that remains is the model's.** Even the best mirror is not exact: with a sword in each hand, the tip of the left one is **5 cm** from the exact mirror point of the right one's (3 cm for a rock, 5 cm for a spear). The two hands of this model are mirror images only to within a few degrees, and a sword 80 cm long magnifies that. Without the mirroring it is **10 cm** off. So the tests allow 7 cm and require the mirrored grip to be at least 1.5 times closer than the plain one. That is what a test of something that is nearly symmetric should look like: **say how nearly, and measure it.**

**How the grips themselves were tuned.** With no turn, a weapon points down the fingers: at the floor. A rotation of -90 degrees about x turns it to point **forward** (measured: along 0.26, 0.36, 0.89 in the world, which is forward and a little up); -135 tilts it up to about 45 degrees above forward, which is how a sword is held with the arm at the side. The handle then lies across the palm, where the fingers would wrap round it. The numbers for the position (a little out from the back of the hand, a little way down the palm) were found by putting the weapon in the hand and looking at it, from the front and the side, which is what you should do for your own models.

## Where you're starting

This folder is a copy of the finished Sockets sample, plus placeholders for the new files:

```
model_lab_weapons/
├── index.html, tests.html   (already list the new files)
├── css/
│   ├── weapons.css         (placeholder -- Step 7)
│   └── everything else, from the Sockets sample
├── js/
│   ├── weapons.js          (placeholder -- Step 1)
│   ├── weaponmodels.js     (placeholder -- Step 2)
│   ├── projectiles.js      (placeholder -- Step 4)
│   ├── loadout.js          (placeholder -- Step 5)
│   ├── weaponpanel.js      (placeholder -- Step 6)
│   ├── attach.js, props.js (changes -- Step 3)
│   ├── main.js             (changes -- Step 7)
│   └── everything else, from the Sockets sample
└── tests/
    ├── weapons.tests.js, weaponmodels.tests.js, library.tests.js, projectiles.tests.js, loadout.tests.js, weaponpanel.tests.js   (placeholders -- Steps 1 to 6)
    └── everything else, from the Sockets sample
```

Open `tests.html` before you change anything, through the web server (`npx serve` in the repo root). You should see **341 passing tests**.

## Step 1: What a weapon is (`weapons.js`)

No scene in this file: it is the table of weapons and the sums on it.

- **`STANCES`**: the ways of holding something, each with how many hands it takes and which slots it can be in. *Two hands* fits the main hand only (and takes the off hand too); *shield arm* fits the off hand only; *one hand* and *carried* fit either.
- **`HANDEDNESS`**: which hand is "main" and which is "off" for a right-handed and a left-handed character, by the ids of the sockets' places (`rightHand`, `leftHand`) from the last tutorial.
- **`WEAPONS`**: five weapons, each with a stance, whether it can be thrown, a **grip** (an offset for the right hand) and, for the spear, an **off grip** (a point on the weapon, 0.5 m along it, where the other hand goes). The comment above the table says how the grips were worked out.
- **`fitsSlot`** and **`findWeapon`** (a lookup by id in the array, so a word like `toString` is not a weapon), and the pair that matters most:
- **`mirrorOffset`** and **`gripFor`**: the mirror from the section above, and "the grip to use in a hand of this side".

Create `js/weapons.js`:

```js
// What a weapon is, as data. A weapon is more than its shape: it also says *how it is held*. That is its **grip**: where the hand goes on it, which way it
// points out of the fist, and whether it needs one hand or two. Games keep all of that with the weapon, in a table, so that "equip the spear" is one
// lookup and not a pile of special cases. This file is that table and the sums on it, with no scene in it. See ../tests/weapons.tests.js.

// The ways of holding something, in a table. Each says how many hands it takes, and which slots (the main hand, the off hand) it can be in.
// *Main* is the hand the character favours, and *off* is the other one.
const STANCES = {
  oneHand: { label: "One hand", hands: 1, slots: ["main", "off"] },
  twoHand: { label: "Two hands", hands: 2, slots: ["main"] },
  shield: { label: "Shield arm", hands: 1, slots: ["off"] },
  carry: { label: "Carried", hands: 1, slots: ["main", "off"] },
};

// The slots, and which hand each is in for a right-handed and a left-handed character.
const SLOTS = ["main", "off"];
const HANDEDNESS = {
  right: { label: "Right-handed", main: "rightHand", off: "leftHand", side: { main: "right", off: "left" } },
  left: { label: "Left-handed", main: "leftHand", off: "rightHand", side: { main: "left", off: "right" } },
};

// A grip is an offset (see sockets.js) for the **right** hand: the weapon's own origin is the middle of the part you hold, so the grip is where that
// middle goes in the hand, and how the weapon is turned from the way the hand points. In these hands the socket's y axis runs along the fingers, so
// a weapon with no turn points down the fingers, at the floor. A rotation about x of -90 degrees turns it to point forward (measured: along
// 0.26, 0.36, 0.89 in the world, which is forward and a little up), and -135 degrees tilts it up to about 45 degrees above forward, which is how a
// weapon is held with the arm at the side. The turns of the other weapons were found the same way: by trying them and looking.
//
// `offGrip` (two-handed weapons) is a second place to hold it: a point, in the weapon's own coordinates, where the other hand goes.
// `throwable` says whether it can be let go of and thrown.
const WEAPONS = [
  {
    id: "sword",
    label: "Sword",
    stance: "oneHand",
    throwable: false,
    grip: { position: { x: -0.025, y: 0.075, z: 0 }, rotation: { x: -135, y: 0, z: 0 }, scale: 1 },
    offGrip: null,
  },
  {
    id: "axe",
    label: "Axe",
    stance: "oneHand",
    throwable: true,
    grip: { position: { x: -0.025, y: 0.075, z: 0 }, rotation: { x: -135, y: 0, z: 0 }, scale: 1 },
    offGrip: null,
  },
  {
    id: "spear",
    label: "Spear",
    stance: "twoHand",
    throwable: true,
    grip: { position: { x: -0.025, y: 0.075, z: 0 }, rotation: { x: -150, y: 0, z: 0 }, scale: 1 },
    offGrip: { x: 0, y: 0.5, z: 0 },
  },
  {
    id: "shield",
    label: "Shield",
    stance: "shield",
    throwable: false,
    grip: { position: { x: -0.03, y: -0.02, z: 0 }, rotation: { x: 0, y: 90, z: 0 }, scale: 1 },
    offGrip: null,
  },
  {
    id: "rock",
    label: "Rock",
    stance: "carry",
    throwable: true,
    grip: { position: { x: -0.04, y: 0.08, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: 1 },
    offGrip: null,
  },
];

// The weapon with an id, or null.
function findWeapon(id) {
  return WEAPONS.find((weapon) => weapon.id === id) || null;
}

// Whether a weapon can go in a slot.
function fitsSlot(weapon, slot) {
  return !!weapon && Object.hasOwn(STANCES, weapon.stance) && STANCES[weapon.stance].slots.includes(slot);
}

// A grip as it must be for the **left** hand. The left hand's axes are the right hand's, mirrored, so the same offset would put the weapon in the wrong
// place: it has to be mirrored too. The axes of the hands are mirror images with the x axis reversed (the right hand's x comes out of the back of the
// hand, and so does the left's, which is not the mirror of the right's but its opposite), so a position mirrors as (-x, y, z). A turn about an axis
// that lies in the mirror (y and z) goes the other way round, and a turn about the axis that is across it (x) is the same: (rx, -ry, -rz). The size is
// the same.
function mirrorOffset(offset) {
  return {
    position: { x: -offset.position.x, y: offset.position.y, z: offset.position.z },
    rotation: { x: offset.rotation.x, y: -offset.rotation.y, z: -offset.rotation.z },
    scale: offset.scale,
  };
}

// The offset that holds a weapon in a hand of a side ("right" or "left").
function gripFor(weapon, side) {
  const offset = makeOffset(weapon.grip);
  return side === "left" ? mirrorOffset(offset) : offset;
}

// The mirror of a point in the weapon's own coordinates is the same point, because a weapon is not mirrored when it goes in the left hand: its
// *grip* is. (The off-grip point is a place on the weapon.) This is only here so that it is said.
function offGripPoint(weapon) {
  return weapon.offGrip ? { ...weapon.offGrip } : null;
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { STANCES, SLOTS, HANDEDNESS, WEAPONS, findWeapon, fitsSlot, mirrorOffset, gripFor, offGripPoint };
} else {
  Object.assign(window, { STANCES, SLOTS, HANDEDNESS, WEAPONS, findWeapon, fitsSlot, mirrorOffset, gripFor, offGripPoint });
}
```

Then `tests/weapons.tests.js`. Notice how much of it is *checking the table*: every weapon has a stance that exists, a grip that is within the limits of an offset (a grip that clamps to something else is not the grip that was written), and a second grip exactly when it needs two hands. A table that is tested is a table you can add a row to without fear.

```js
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
```

Open `tests.html`: **356 passing tests**, 15 of them new.

## Step 2: The shapes (`weaponmodels.js`)

Each weapon is built in code from simple parts, at its real size in metres, with its origin at **the middle of the part that is held** (that is the point that goes in the hand, and the grips in Step 1 are measured from it) and the weapon pointing along +y. A sword is 1 m from pommel to tip; a spear is 2.2 m; a shield is 42 cm across; a rock is 11 cm. The tests check every one of those sizes.

**The handles are chunky on purpose**, and a test checks it (nothing under 3.4 cm). The open hand cannot curl round a thin handle, so a thick one that fills the palm and covers where the fingers would be is the cheapest way to make the hand look as though it is holding something. This is the "hide the gap" technique from the section above.

Each weapon also gets small **grip markers** (spheres) that are hidden until asked for. A marker says where a hand goes on the weapon, and its **colour says which hand**: blue for the main hand, orange for the off hand (they are in a table, `MARKER_COLORS`). A weapon is built with its held mark blue; `markSlot` makes it orange when the weapon is put in the off hand, and a two-handed weapon's second mark is orange from the start, because that is where the off hand should be. They are what the *Show where the hands go* switch shows, and they make grips much easier to tune.

`WEAPON_LIBRARY` is the last thing in the file: an object that can say whether it has a weapon and make it. That is all a rig needs from a library, and Step 3 teaches the rig to use one.

Create `js/weaponmodels.js`:

```js
// The shapes of the weapons, made in code from simple parts. Each is made at its real size in **metres**, with its origin at **the middle of the part that is
// held**, because that is the point that goes in the hand (see the grips in weapons.js), and with the weapon pointing along +y. The handles are **chunky**
// on purpose: these hands are open (the characters have no finger bones to close them), so a thick handle that passes through the palm and covers
// where the fingers would be is the cheapest way to make a hand look as though it holds something. See ../tests/weaponmodels.tests.js.

// A coloured cylinder along +y from `bottom` to `top`.
function rod(scene, name, bottom, top, diameter, color) {
  const mesh = BABYLON.MeshBuilder.CreateCylinder(name, { height: top - bottom, diameter, tessellation: 14 }, scene);
  mesh.position.y = (bottom + top) / 2;
  mesh.material = propMaterial(scene, `${name}-material`, color);
  return mesh;
}

// A coloured box, centred at (x, y, z).
function slab(scene, name, size, at, color) {
  const mesh = BABYLON.MeshBuilder.CreateBox(name, { width: size.x, height: size.y, depth: size.z }, scene);
  mesh.position.set(at.x, at.y, at.z);
  mesh.material = propMaterial(scene, `${name}-material`, color);
  return mesh;
}

// A coloured ball, centred at (x, y, z).
function ball(scene, name, diameter, at, color) {
  const mesh = BABYLON.MeshBuilder.CreateSphere(name, { diameter }, scene);
  mesh.position.set(at.x, at.y, at.z);
  mesh.material = propMaterial(scene, `${name}-material`, color);
  return mesh;
}

const STEEL = new BABYLON.Color3(0.75, 0.78, 0.82);
const WOOD = new BABYLON.Color3(0.45, 0.28, 0.14);
const LEATHER = new BABYLON.Color3(0.3, 0.18, 0.1);
const GOLD = new BABYLON.Color3(0.85, 0.65, 0.2);

// What it takes to build each weapon: a function that makes its meshes. The table is keyed by the ids of weapons.js.
const WEAPON_BUILDERS = {
  sword(scene) {
    return [
      rod(scene, "weapon-sword-handle", -0.07, 0.07, 0.04, LEATHER),
      ball(scene, "weapon-sword-pommel", 0.06, { x: 0, y: -0.08, z: 0 }, GOLD),
      slab(scene, "weapon-sword-guard", { x: 0.16, y: 0.02, z: 0.04 }, { x: 0, y: 0.08, z: 0 }, GOLD),
      slab(scene, "weapon-sword-blade", { x: 0.05, y: 0.8, z: 0.012 }, { x: 0, y: 0.49, z: 0 }, STEEL),
    ];
  },
  axe(scene) {
    return [
      rod(scene, "weapon-axe-shaft", -0.15, 0.5, 0.04, WOOD),
      slab(scene, "weapon-axe-head", { x: 0.2, y: 0.17, z: 0.03 }, { x: 0.1, y: 0.42, z: 0 }, STEEL),
      slab(scene, "weapon-axe-back", { x: 0.05, y: 0.09, z: 0.04 }, { x: -0.04, y: 0.42, z: 0 }, STEEL),
    ];
  },
  spear(scene) {
    const head = BABYLON.MeshBuilder.CreateCylinder("weapon-spear-head", { height: 0.3, diameterTop: 0, diameterBottom: 0.08, tessellation: 14 }, scene);
    head.position.y = 1.45;
    head.material = propMaterial(scene, "weapon-spear-head-material", STEEL);
    return [rod(scene, "weapon-spear-shaft", -0.6, 1.3, 0.04, WOOD), head];
  },
  shield(scene) {
    const face = BABYLON.MeshBuilder.CreateCylinder("weapon-shield-face", { height: 0.04, diameter: 0.42, tessellation: 24 }, scene);
    face.rotation.x = Math.PI / 2; // a disc that faces along z
    face.position.set(0, 0, 0.04);
    face.material = propMaterial(scene, "weapon-shield-face-material", new BABYLON.Color3(0.55, 0.2, 0.18));
    const boss = BABYLON.MeshBuilder.CreateSphere("weapon-shield-boss", { diameter: 0.14 }, scene);
    boss.position.set(0, 0, 0.08);
    boss.material = propMaterial(scene, "weapon-shield-boss-material", GOLD);
    return [face, boss, rod(scene, "weapon-shield-grip", -0.07, 0.07, 0.035, LEATHER)];
  },
  rock(scene) {
    const rock = BABYLON.MeshBuilder.CreateIcoSphere("weapon-rock-stone", { radius: 0.055, subdivisions: 1, flat: true }, scene);
    rock.material = propMaterial(scene, "weapon-rock-material", new BABYLON.Color3(0.42, 0.4, 0.37));
    return [rock];
  },
};

// The colours of the marks, by hand: blue for the main hand and orange for the off hand. A mark says where a hand goes on a weapon, and the colour says which hand.
const MARKER_COLORS = { main: new BABYLON.Color3(0.3, 0.6, 1), off: new BABYLON.Color3(1, 0.55, 0.15) };

// A small coloured ball, to mark a place on a weapon where a hand goes.
function gripMarker(scene, name, at, color) {
  const marker = BABYLON.MeshBuilder.CreateSphere(name, { diameter: 0.05 }, scene);
  marker.position.set(at.x, at.y, at.z);
  const material = new BABYLON.StandardMaterial(`${name}-material`, scene);
  material.emissiveColor = color;
  material.disableLighting = true;
  marker.material = material;
  marker.renderingGroupId = SKELETON_GROUP;
  return marker;
}

// Makes a weapon and gives back its node, with the meshes under it, and markers for its grip points (hidden until they are asked for), or null for an id that is
// not a weapon. The node is named for the weapon, and `gripMarkers` on it lists the markers.
function buildWeapon(id, scene) {
  const weapon = findWeapon(id);
  const build = Object.hasOwn(WEAPON_BUILDERS, id) ? WEAPON_BUILDERS[id] : null;
  if (!weapon || !build) return null;
  const root = new BABYLON.TransformNode(`weapon-${id}`, scene);
  for (const mesh of build(scene)) mesh.parent = root;
  const markers = [gripMarker(scene, `weapon-${id}-grip-marker`, { x: 0, y: 0, z: 0 }, MARKER_COLORS.main.clone())];
  const off = offGripPoint(weapon);
  if (off) markers.push(gripMarker(scene, `weapon-${id}-off-marker`, off, MARKER_COLORS.off.clone()));
  markers.forEach((marker) => {
    marker.parent = root;
    marker.setEnabled(false);
  });
  root.getChildMeshes().forEach((mesh) => (mesh.isPickable = false));
  root.gripMarkers = markers;
  return root;
}

// Colours the mark of where a weapon is held for the hand that holds it. A weapon is built with its held mark blue, as for the main hand; in the off hand it is
// orange. (The second mark of a two-handed weapon is orange already, because that is where the off hand should go.) A slot that is not a hand changes nothing.
function markSlot(weapon, slot) {
  if (Object.hasOwn(MARKER_COLORS, slot)) weapon.gripMarkers[0].material.emissiveColor = MARKER_COLORS[slot].clone();
}

// The weapons as a library that a SocketRig can build from (see attach.js): it has the same two things that the library of props has.
const WEAPON_LIBRARY = { has: (id) => findWeapon(id) !== null && Object.hasOwn(WEAPON_BUILDERS, id), build: buildWeapon };

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { rod, slab, ball, WEAPON_BUILDERS, MARKER_COLORS, gripMarker, buildWeapon, markSlot, WEAPON_LIBRARY };
} else {
  Object.assign(window, { rod, slab, ball, WEAPON_BUILDERS, MARKER_COLORS, gripMarker, buildWeapon, markSlot, WEAPON_LIBRARY });
}
```

Then `tests/weaponmodels.tests.js`:

```js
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
```

Open `tests.html`: **371 passing tests**, 15 of them new.

## Step 3: Teach the rig about libraries (`attach.js`, `props.js`)

The rig of the last tutorial builds its props from the table of props, and nothing else. A weapon is not in that table. There are three ways to get a weapon into a socket: put the weapons in the table of props (and have names collide), copy the rig (and have two of it to keep right), or **let the rig be given what it builds from**. The third is the small change. It is also a habit worth having: **a class that is told where its things come from can be used for things that did not exist when it was written.**

Three small changes to `js/attach.js`, and one to `js/props.js`. (Line numbers are for the files as you have them now.)

**1. `props.js`: say what a library is.** Find the comment `// Plain <script> include` (line 76), just above the export block. *Before* it, add:

```js
// The props as a library that a SocketRig can build from (see attach.js): it can say whether it has a thing, and make it. Anything that has these two can
// be put in a socket, which is how the weapons of the next tutorial use the same sockets.
const PROP_LIBRARY = { has: (id) => findProp(id) !== null, build: buildProp };

```

and add `PROP_LIBRARY` to both lists of names at the bottom (the `module.exports` line and the `Object.assign(window, ...)` line, now lines 84 and 86):

```js
  module.exports = { propMaterial, PROPS, findProp, buildProp, PROP_LIBRARY };
```

```js
  Object.assign(window, { propMaterial, PROPS, findProp, buildProp, PROP_LIBRARY });
```

**2. `attach.js`: the rig takes a library.** Find the constructor of `SocketRig` and its comment (lines 48 to 50):

```js
  // `skeleton` and `tree` are the model's (see bones.js).
  constructor(scene, skeleton, tree) {
    this.scene = scene;
```

Replace them with (the library defaults to the props, so nothing that already used the rig changes):

```js
  // `skeleton` and `tree` are the model's (see bones.js). `library` is where the things to put in sockets come from: anything with `has(id)` and `build(id, scene)`.
  constructor(scene, skeleton, tree, library = PROP_LIBRARY) {
    this.scene = scene;
    this.library = library;
```

**3. `attach.js`: use it.** Three lines ask the table of props directly. In `attach` (line 75, now 76) change

```js
    if (!node || !findProp(propId)) return null;
```

to

```js
    if (!node || !this.library.has(propId)) return null;
```

a little lower in `attach` (line 83, now 84) change

```js
    const prop = buildProp(propId, this.scene);
```

to

```js
    const prop = this.library.build(propId, this.scene);
```

and in `setProp` (line 119, now 120) change

```js
    const prop = item && findProp(propId) ? buildProp(propId, this.scene) : null;
```

to

```js
    const prop = item && this.library.has(propId) ? this.library.build(propId, this.scene) : null;
```

**4. `attach.js`: a new method, to let go.** A thrown thing has to leave its socket **without jumping**. Babylon.js's `setParent(null)` does exactly that (it works out where the thing is in the world and keeps it there), but `remove` throws the prop away along with the socket, so this needs a method of its own. Find the `remove(id) {` method (line 128, now 129) and add this **above** it, inside the class:

```js
  // Takes the prop out of its socket, **keeping where it is in the world**, and gives it back (so that it can be thrown), and takes the empty socket away.
  // An empty node is left in the socket for `remove` to throw away, because it throws away the prop that is in there.
  detach(id) {
    const item = this.get(id);
    if (!item) return null;
    const prop = item.prop;
    prop.setParent(null);
    item.prop = new BABYLON.TransformNode("detached", this.scene);
    this.remove(id);
    return prop;
  }

```

Now `tests/library.tests.js`. It checks the library of props, that a rig given the weapons uses weapons and not props, that a rig given **nothing** still uses props as it did (so the change broke nothing), and that `detach` keeps the prop exactly where it was, un-mirrored, with no socket left behind:

```js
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
```

Open `tests.html`: **378 passing tests**, 7 of them new. (The tests of the Sockets tutorial must still all pass: that is how you know the change broke nothing.)

## Step 4: Let go (`projectiles.js`)

A thrown weapon is a small piece of physics. It has a **position** and a **velocity**; **gravity** changes the velocity downwards, a little more each moment; the velocity moves the position; and the **floor** stops it. That is all of it:

```
velocity.y  -=  gravity * dt
position    +=  velocity * dt
if the thing is at the floor, it stops
```

Two functions say it twice, on purpose. `stepBody` does it a small step at a time (what the page does, every frame). `ballistic` is the **closed form**: where the thing is `t` seconds after it was let go, in one sum: `p + v t + (1/2) g t squared`. A test steps a body along in 500 small steps and checks that it comes to the same place as the closed form. Two ways to get the same answer is a good test of both.

The numbers of throwing (how fast, how high, gravity, where the floor is, how fast it spins, how long it is left lying there) are in a table, `THROW`. `Projectiles` is the class that holds what is flying in a scene: `launch` takes a node (one that has no parent: that is what `detach` gives back) and a velocity, `update` moves everything on and spins what is in the air, and a thing that has lain on the floor long enough is thrown away **with its materials**.

Create `js/projectiles.js`:

```js
// Things that have been let go of. A thrown weapon is a small piece of physics: it has a position and a velocity, gravity pulls the velocity down every moment,
// and the position moves by the velocity until the thing reaches the floor. This file is that, with the sums apart from the scene so that they can be tested.
// See ../tests/projectiles.tests.js.

// The numbers of throwing, in one table: how fast and how high a throw is (metres per second), gravity, where the floor is, how fast a thing spins, and how
// long it is left lying there.
const THROW = { speed: 6, lift: 2.5, gravity: 9.81, floor: 0.03, spin: 8, lifetime: 4 };

// Where a thing is `t` seconds after it was let go, if only gravity acts on it: p + v t + (1/2) g t^2. This is the closed form: the same answer that
// stepping the thing along in small steps comes close to.
function ballistic(position, velocity, t, gravity = THROW.gravity) {
  return { x: position.x + velocity.x * t, y: position.y + velocity.y * t - 0.5 * gravity * t * t, z: position.z + velocity.z * t };
}

// The velocity of a throw: forward at `speed`, and up by `lift`. `forward` is the way the character faces (a unit vector in the ground plane).
function throwVelocity(forward) {
  return { x: forward.x * THROW.speed, y: THROW.lift, z: forward.z * THROW.speed };
}

// Moves a flying thing on by `dt` seconds: gravity changes its velocity, the velocity moves it, and the floor stops it. `body` is { position, velocity, age,
// resting } (plain numbers), and is changed in place. A thing that has stopped stays where it is and only gets older.
function stepBody(body, dt) {
  body.age += dt;
  if (body.resting) return body;
  body.velocity.y -= THROW.gravity * dt;
  body.position.x += body.velocity.x * dt;
  body.position.y += body.velocity.y * dt;
  body.position.z += body.velocity.z * dt;
  if (body.position.y <= THROW.floor) {
    body.position.y = THROW.floor;
    body.velocity = { x: 0, y: 0, z: 0 };
    body.resting = true;
  }
  return body;
}

// The things that are flying, in a scene.
class Projectiles {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
  }

  // Lets go of a node with a velocity (metres per second, a plain { x, y, z }). The node must have no parent (see SocketRig.detach), so that its own position is
  // its place in the world.
  launch(node, velocity) {
    const position = { x: node.position.x, y: node.position.y, z: node.position.z };
    this.items.push({ node, body: { position, velocity: { ...velocity }, age: 0, resting: false } });
  }

  // Moves everything on by `dt` seconds. A flying thing spins about its x axis as it goes; a thing that has been lying there long enough is thrown away.
  update(dt) {
    for (const item of this.items) {
      const wasResting = item.body.resting;
      stepBody(item.body, dt);
      const { position } = item.body;
      item.node.position.set(position.x, position.y, position.z);
      if (!wasResting && !item.body.resting) {
        const spin = BABYLON.Quaternion.RotationAxis(BABYLON.Axis.X, THROW.spin * dt);
        item.node.rotationQuaternion = spin.multiply(item.node.rotationQuaternion || BABYLON.Quaternion.Identity());
      }
    }
    const kept = [];
    for (const item of this.items) {
      if (item.body.age > THROW.lifetime) disposeProp(item.node);
      else kept.push(item);
    }
    this.items = kept;
  }

  // Throws everything away.
  clear() {
    this.items.forEach((item) => disposeProp(item.node));
    this.items = [];
  }
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { THROW, ballistic, throwVelocity, stepBody, Projectiles };
} else {
  Object.assign(window, { THROW, ballistic, throwVelocity, stepBody, Projectiles });
}
```

Then `tests/projectiles.tests.js`:

```js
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
```

Open `tests.html`: **393 passing tests**, 15 of them new.

## Step 5: What the character holds (`loadout.js`)

A **loadout** is what a character is holding: two slots, the main hand and the off hand. `equip(slot, weaponId)` does everything that "equip the sword" means:

1. **Check the rules** (`refusal`): the weapon must exist, must fit the slot, the off hand is refused while the main hand has a two-handed weapon in it, and the model must have a hand bone. It answers `{ ok, reason }`, where `reason` is a sentence for the panel.
2. **Work out the hand**: for a right-handed character the main hand is the right; `handBone` finds its bone by name (with the presets of the last tutorial, so a Blender-named rig works).
3. **Take what was there away**, and, for a two-handed weapon, the off hand's too.
4. **Attach** it with the rig, and put it in the **grip** for that side (`gripFor`: mirrored for the left hand).

`setHandedness` changes which hand is main and puts everything back in the other hands, with the grips mirrored. `offHandGap` is the measure promised above: the distance from the off hand's joint to the weapon's second grip, in the world. With the arms at the side and a spear in the right hand, it is **0.88 m**: that is how far an animation or IK would have to move the hand. `release` lets go of a throwable weapon: it **detaches** it (so it stays exactly where it was), finds which way the character faces (the hips' z axis, flattened: here +z), and gives back the node with a throw's velocity.

Create `js/loadout.js`:

```js
// What a character is holding. A loadout has two **slots**, the main hand and the off hand, and a weapon goes in a slot: the loadout works out which hand that is
// (for a right-handed character the main hand is the right, and for a left-handed one it is the left), which bone, which grip (mirrored for the left hand), and puts
// it in a socket on that bone with the rig of the last tutorial. It also knows the rules: a two-handed weapon takes both hands, a shield can only be on the off
// arm. It has no buttons in it. See ../tests/loadout.tests.js.

class Loadout {
  // `rig` is a SocketRig made with the library of weapons (WEAPON_LIBRARY), and `tree` is the model's bones.
  constructor(rig, tree) {
    this.rig = rig;
    this.tree = tree;
    this.handedness = "right";
    this.slots = { main: null, off: null }; // each is null, or { weaponId, id } (id is the attachment's)
    this.markers = false;
  }

  // Which hand ("right" or "left") a slot is in, for the character's handedness.
  sideOf(slot) {
    return HANDEDNESS[this.handedness].side[slot];
  }

  // The index of the bone of the hand that a slot is in, or -1 if the model has no such bone.
  handBone(slot) {
    const preset = SOCKET_PRESETS.find((candidate) => candidate.id === HANDEDNESS[this.handedness][slot]);
    return preset ? resolvePreset(this.tree, preset) : -1;
  }

  // The weapon in a slot, or null.
  weaponIn(slot) {
    return this.slots[slot] ? findWeapon(this.slots[slot].weaponId) : null;
  }

  // Why a weapon cannot go in a slot right now, as a sentence, or null if it can.
  refusal(slot, weaponId) {
    const weapon = findWeapon(weaponId);
    if (!weapon) return "There is no such weapon.";
    if (!fitsSlot(weapon, slot)) return `${weapon.label} cannot be held in the ${slot} hand: it is a ${STANCES[weapon.stance].label.toLowerCase()} weapon.`;
    if (slot === "off") {
      const main = this.weaponIn("main");
      if (main && STANCES[main.stance].hands === 2) return `Both hands are on the ${main.label.toLowerCase()}: put it down first.`;
    }
    if (this.handBone(slot) < 0) return "This model has no hand bone to hold it with.";
    return null;
  }

  // Puts a weapon in a slot, in place of what was there. Answers { ok, reason }. A two-handed weapon in the main hand empties the off hand.
  equip(slot, weaponId) {
    const reason = this.refusal(slot, weaponId);
    if (reason) return { ok: false, reason };
    const weapon = findWeapon(weaponId);
    this.unequip(slot);
    if (STANCES[weapon.stance].hands === 2) this.unequip("off");
    const id = this.rig.attach(this.handBone(slot), weaponId);
    if (id === null) return { ok: false, reason: "The weapon could not be attached." };
    this.rig.setOffset(id, gripFor(weapon, this.sideOf(slot)));
    markSlot(this.rig.get(id).prop, slot);
    this.slots[slot] = { weaponId, id };
    this.showMarkers(this.markers);
    return { ok: true, reason: null };
  }

  // Takes what is in a slot away.
  unequip(slot) {
    const held = this.slots[slot];
    if (!held) return;
    this.rig.remove(held.id);
    this.slots[slot] = null;
  }

  // Changes which hand is the main one. What is held goes to the other hand, with its grip mirrored; whatever no longer fits is put down.
  setHandedness(handedness) {
    if (!Object.hasOwn(HANDEDNESS, handedness) || handedness === this.handedness) return;
    const before = { main: this.slots.main && this.slots.main.weaponId, off: this.slots.off && this.slots.off.weaponId };
    this.unequip("main");
    this.unequip("off");
    this.handedness = handedness;
    if (before.main) this.equip("main", before.main);
    if (before.off) this.equip("off", before.off);
  }

  // Shows or hides the marks on the weapons: where each hand goes, blue for the main hand and orange for the off hand (which, for a two-handed weapon, is where the
  // off hand should be).
  showMarkers(visible) {
    this.markers = !!visible;
    for (const slot of SLOTS) {
      const held = this.slots[slot];
      const item = held ? this.rig.get(held.id) : null;
      if (item) item.prop.gripMarkers.forEach((marker) => marker.setEnabled(this.markers));
    }
  }

  // How far the off hand is from the second grip of a two-handed weapon in the main hand, in metres, or null when there is nothing to reach for. A
  // two-handed weapon is held at one place by the hand that it is attached to, and the other hand has to be *at* the second place: this says how far it is
  // from it. With the arms at the side it is a long way. To close the gap takes an animation made for holding the weapon in two hands, or **inverse
  // kinematics** (moving the hand to a target and bending the arm to suit), which is why games have both.
  offHandGap() {
    const main = this.weaponIn("main");
    const held = this.slots.main;
    if (!main || !held || !main.offGrip) return null;
    const item = this.rig.get(held.id);
    const bone = this.handBone("off");
    const node = bone >= 0 ? this.rig.skeleton.bones[bone].getTransformNode() : null;
    if (!item || !node) return null;
    item.prop.computeWorldMatrix(true);
    const target = BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(main.offGrip.x, main.offGrip.y, main.offGrip.z), item.prop.getWorldMatrix());
    node.computeWorldMatrix(true);
    return BABYLON.Vector3.Distance(target, node.getAbsolutePosition());
  }

  // The way the character faces, as a unit vector along the ground: the hips' own z axis, flattened. A model with no hips faces along z.
  forward() {
    const hips = resolvePreset(this.tree, SOCKET_PRESETS.find((preset) => preset.id === "hips"));
    const node = hips >= 0 ? this.rig.skeleton.bones[hips].getTransformNode() : null;
    if (!node) return { x: 0, z: 1 };
    node.computeWorldMatrix(true);
    const z = BABYLON.Vector3.TransformNormal(BABYLON.Axis.Z, node.getWorldMatrix());
    const length = Math.hypot(z.x, z.z);
    return length > 1e-6 ? { x: z.x / length, z: z.z / length } : { x: 0, z: 1 };
  }

  // Lets go of what is in a slot, to be thrown: it is taken out of its socket, keeping where it is in the world, and the node is given back with a velocity
  // for a throw (or null if there is nothing to throw, or it cannot be thrown). The slot is empty after it.
  release(slot) {
    const held = this.slots[slot];
    const weapon = this.weaponIn(slot);
    if (!held || !weapon || !weapon.throwable) return null;
    const node = this.rig.detach(held.id);
    this.slots[slot] = null;
    return { node, velocity: throwVelocity(this.forward()) };
  }

  // What is held, as data, for the panel.
  describe() {
    return SLOTS.map((slot) => {
      const weapon = this.weaponIn(slot);
      return { slot, side: this.sideOf(slot), weaponId: weapon ? weapon.id : null, label: weapon ? weapon.label : null, stance: weapon ? weapon.stance : null };
    });
  }

  dispose() {
    this.unequip("main");
    this.unequip("off");
    this.rig.dispose();
  }
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { Loadout };
} else {
  Object.assign(window, { Loadout });
}
```

Then `tests/loadout.tests.js`. The important ones are near the middle: *the mirrored grip puts the weapon in the mirror image*, *without the mirroring it is further from it*, and the **sixty-four** test from the section above:

```js
QUnit.module("Loadout, on the real fire bender", (hooks) => {
  let engine, scene, container, tree, rig, loadout;
  const near = (a, b, tolerance = 1e-3) => Math.abs(a - b) < tolerance;
  const boneOf = (name) => findBone(tree, name);
  const tipOf = (slot, y = 0.8) => {
    const item = rig.get(loadout.slots[slot].id);
    item.prop.computeWorldMatrix(true);
    return BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(0, y, 0), item.prop.getWorldMatrix());
  };

  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    tree = boneTree(container.skeletons[0]);
    rig = new SocketRig(scene, container.skeletons[0], tree, WEAPON_LIBRARY);
    loadout = new Loadout(rig, tree);
    scene.render();
  });
  hooks.afterEach(() => {
    loadout.dispose();
    scene.dispose();
    engine.dispose();
  });

  QUnit.test("begins right-handed with nothing held", (assert) => {
    assert.strictEqual(loadout.handedness, "right");
    assert.strictEqual(loadout.weaponIn("main"), null);
    assert.strictEqual(loadout.weaponIn("off"), null);
  });

  QUnit.test("the main hand of a right-handed character is the right, and the off hand the left", (assert) => {
    assert.strictEqual(loadout.handBone("main"), boneOf("RightHand"));
    assert.strictEqual(loadout.handBone("off"), boneOf("LeftHand"));
    assert.strictEqual(loadout.sideOf("main"), "right");
  });

  QUnit.test("equipping a weapon puts it on the right bone, held as its grip says", (assert) => {
    assert.true(loadout.equip("main", "sword").ok);
    const item = rig.get(loadout.slots.main.id);
    assert.strictEqual(item.bone, boneOf("RightHand"));
    assert.deepEqual(item.offset, makeOffset(findWeapon("sword").grip));
    assert.strictEqual(loadout.weaponIn("main").id, "sword");
  });

  QUnit.test("equipping another weapon in the same slot swaps it", (assert) => {
    loadout.equip("main", "sword");
    loadout.equip("main", "axe");
    assert.strictEqual(rig.items.length, 1);
    assert.strictEqual(loadout.weaponIn("main").id, "axe");
    assert.strictEqual(scene.getMeshByName("weapon-sword-blade"), null, "the sword is gone from the scene");
  });

  QUnit.test("a weapon is refused for a slot it does not fit, with a sentence that says why", (assert) => {
    const result = loadout.equip("main", "shield");
    assert.false(result.ok);
    assert.ok(result.reason.includes("Shield") && result.reason.includes("main"), result.reason);
    assert.strictEqual(rig.items.length, 0);
    assert.false(loadout.equip("off", "spear").ok);
  });

  QUnit.test("a weapon that is not in the table is refused", (assert) => {
    assert.false(loadout.equip("main", "lightsaber").ok);
    assert.false(loadout.equip("main", "toString").ok);
  });

  QUnit.test("a two-handed weapon takes both hands: the off hand is emptied", (assert) => {
    loadout.equip("off", "shield");
    loadout.equip("main", "spear");
    assert.strictEqual(loadout.weaponIn("off"), null);
    assert.strictEqual(rig.items.length, 1);
  });

  QUnit.test("while a two-handed weapon is held, the off hand is refused", (assert) => {
    loadout.equip("main", "spear");
    const result = loadout.equip("off", "sword");
    assert.false(result.ok);
    assert.ok(result.reason.includes("Both hands"), result.reason);
  });

  QUnit.test("two weapons can be held at once, one in each hand", (assert) => {
    loadout.equip("main", "sword");
    loadout.equip("off", "shield");
    assert.strictEqual(rig.items.length, 2);
    assert.deepEqual(rig.items.map((item) => item.bone).sort(), [boneOf("LeftHand"), boneOf("RightHand")].sort());
  });

  QUnit.test("unequip takes the weapon away, and everything with it", (assert) => {
    const materials = scene.materials.length;
    loadout.equip("main", "sword");
    loadout.unequip("main");
    assert.strictEqual(rig.items.length, 0);
    assert.strictEqual(scene.materials.length, materials);
    loadout.unequip("main");
  });

  QUnit.test("a left-handed character holds its main weapon in the left hand, with the grip mirrored", (assert) => {
    loadout.setHandedness("left");
    loadout.equip("main", "sword");
    const item = rig.get(loadout.slots.main.id);
    assert.strictEqual(item.bone, boneOf("LeftHand"));
    assert.deepEqual(item.offset, gripFor(findWeapon("sword"), "left"));
  });

  QUnit.test("changing hands moves what is held to the other hands, mirrored, and keeps the weapons", (assert) => {
    loadout.equip("main", "sword");
    loadout.equip("off", "shield");
    loadout.setHandedness("left");
    assert.strictEqual(loadout.weaponIn("main").id, "sword");
    assert.strictEqual(loadout.weaponIn("off").id, "shield");
    assert.strictEqual(rig.get(loadout.slots.main.id).bone, boneOf("LeftHand"));
    assert.strictEqual(rig.get(loadout.slots.off.id).bone, boneOf("RightHand"));
    assert.strictEqual(rig.items.length, 2);
  });

  QUnit.test("an unknown handedness changes nothing", (assert) => {
    loadout.setHandedness("ambidextrous");
    loadout.setHandedness("toString");
    assert.strictEqual(loadout.handedness, "right");
  });

  // The hands of the model are mirror images of each other to within a few degrees, and not exactly: a weapon 80 cm long magnifies that to a few centimetres.
  const SLACK = 0.07;

  QUnit.test("the mirrored grip puts the weapon in the mirror image of where it is in the right hand: the tip of the sword is reflected across the middle, to within the model's own lopsidedness", (assert) => {
    loadout.equip("main", "sword");
    const right = tipOf("main");
    loadout.setHandedness("left");
    const left = tipOf("main");
    assert.ok(BABYLON.Vector3.Distance(left, new BABYLON.Vector3(-right.x, right.y, right.z)) < SLACK, `${left.asArray()} vs ${[-right.x, right.y, right.z]}`);
  });

  QUnit.test("without the mirroring, the same grip is further from the mirror image: that is why it is mirrored", (assert) => {
    loadout.equip("main", "sword");
    const right = tipOf("main");
    const mirror = new BABYLON.Vector3(-right.x, right.y, right.z);
    loadout.setHandedness("left");
    const good = BABYLON.Vector3.Distance(tipOf("main"), mirror);
    rig.setOffset(loadout.slots.main.id, makeOffset(findWeapon("sword").grip));
    const bad = BABYLON.Vector3.Distance(tipOf("main"), mirror);
    assert.ok(bad > good * 1.5, `mirrored ${good.toFixed(3)} m off, not mirrored ${bad.toFixed(3)} m off`);
  });

  QUnit.test("of all the sixty-four ways of reversing the signs of a grip, the one that mirrorOffset uses is the best: this is how it was found", (assert) => {
    const grip = { position: { x: -0.025, y: 0.075, z: 0.01 }, rotation: { x: -135, y: 20, z: 30 }, scale: 1 };
    const probe = [[0, 0, 0], [0, 0.8, 0], [0.1, 0, 0], [0, 0, 0.1]];
    const placed = () => {
      const item = rig.get(loadout.slots.main.id);
      item.prop.computeWorldMatrix(true);
      return probe.map((point) => BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(...point), item.prop.getWorldMatrix()));
    };
    loadout.equip("main", "sword");
    rig.setOffset(loadout.slots.main.id, grip);
    const wanted = placed().map((point) => new BABYLON.Vector3(-point.x, point.y, point.z));
    loadout.setHandedness("left");
    loadout.unequip("main");
    loadout.equip("main", "sword");
    const errors = [];
    for (const px of [1, -1]) for (const py of [1, -1]) for (const pz of [1, -1]) for (const rx of [1, -1]) for (const ry of [1, -1]) for (const rz of [1, -1]) {
      rig.setOffset(loadout.slots.main.id, {
        position: { x: grip.position.x * px, y: grip.position.y * py, z: grip.position.z * pz },
        rotation: { x: grip.rotation.x * rx, y: grip.rotation.y * ry, z: grip.rotation.z * rz },
      });
      const error = placed().reduce((sum, point, i) => sum + BABYLON.Vector3.Distance(point, wanted[i]), 0);
      errors.push({ signs: [px, py, pz, rx, ry, rz].join(","), error });
    }
    errors.sort((a, b) => a.error - b.error);
    assert.strictEqual(errors.length, 64);
    assert.strictEqual(errors[0].signs, "-1,1,1,1,-1,-1", `the best was ${errors[0].signs}`);
    assert.ok(errors[1].error > errors[0].error * 1.1, "and by a clear margin over the next best");
  });

  QUnit.test("the weapons' marks are hidden until they are asked for, and a weapon equipped later follows the choice", (assert) => {
    loadout.equip("main", "spear");
    const markers = () => rig.get(loadout.slots.main.id).prop.gripMarkers;
    assert.true(markers().every((marker) => !marker.isEnabled()));
    loadout.showMarkers(true);
    assert.true(markers().every((marker) => marker.isEnabled()));
    loadout.equip("main", "axe");
    assert.true(markers().every((marker) => marker.isEnabled()));
    loadout.showMarkers(false);
    assert.true(markers().every((marker) => !marker.isEnabled()));
  });

  QUnit.test("the marks say which hand: the main hand's is blue and the off hand's is orange, whatever the weapons are", (assert) => {
    const colorOf = (slot, i = 0) => rig.get(loadout.slots[slot].id).prop.gripMarkers[i].material.emissiveColor.asArray();
    loadout.equip("main", "sword");
    loadout.equip("off", "shield");
    assert.deepEqual(colorOf("main"), MARKER_COLORS.main.asArray());
    assert.deepEqual(colorOf("off"), MARKER_COLORS.off.asArray());
  });

  QUnit.test("two weapons of the same kind still have marks of different colours, one for each hand", (assert) => {
    const colorOf = (slot) => rig.get(loadout.slots[slot].id).prop.gripMarkers[0].material.emissiveColor.asArray();
    loadout.equip("main", "sword");
    loadout.equip("off", "sword");
    assert.notDeepEqual(colorOf("main"), colorOf("off"));
  });

  QUnit.test("with a spear, the main hand's mark is blue and the off hand's, where the second grip is, is orange", (assert) => {
    loadout.equip("main", "spear");
    const marks = rig.get(loadout.slots.main.id).prop.gripMarkers;
    assert.deepEqual(marks[0].material.emissiveColor.asArray(), MARKER_COLORS.main.asArray());
    assert.deepEqual(marks[1].material.emissiveColor.asArray(), MARKER_COLORS.off.asArray());
  });

  QUnit.test("changing hands keeps the colours by slot, because it is the hand that is coloured and not the weapon", (assert) => {
    loadout.equip("main", "sword");
    loadout.equip("off", "shield");
    loadout.setHandedness("left");
    const colorOf = (slot) => rig.get(loadout.slots[slot].id).prop.gripMarkers[0].material.emissiveColor.asArray();
    assert.deepEqual(colorOf("main"), MARKER_COLORS.main.asArray());
    assert.deepEqual(colorOf("off"), MARKER_COLORS.off.asArray());
  });

  QUnit.test("the off hand's distance from the second grip of a two-handed weapon is a number, and a long one with the arms at the sides", (assert) => {
    loadout.equip("main", "spear");
    const gap = loadout.offHandGap();
    assert.ok(gap > 0.3, `${gap}`);
    const item = rig.get(loadout.slots.main.id);
    const target = BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(0, 0.5, 0), item.prop.getWorldMatrix());
    const hand = container.skeletons[0].bones[boneOf("LeftHand")].getTransformNode().getAbsolutePosition();
    assert.ok(near(gap, BABYLON.Vector3.Distance(target, hand), 1e-6));
  });

  QUnit.test("there is no gap to speak of when the weapon is held in one hand, or there is nothing held", (assert) => {
    assert.strictEqual(loadout.offHandGap(), null);
    loadout.equip("main", "sword");
    assert.strictEqual(loadout.offHandGap(), null);
  });

  QUnit.test("the character faces along +z, found from its hips", (assert) => {
    const forward = loadout.forward();
    assert.ok(near(forward.x, 0, 0.1) && near(forward.z, 1, 0.01), `${forward.x}, ${forward.z}`);
    assert.ok(near(Math.hypot(forward.x, forward.z), 1, 1e-9));
  });

  QUnit.test("a weapon that cannot be thrown is not let go of", (assert) => {
    loadout.equip("main", "sword");
    assert.strictEqual(loadout.release("main"), null);
    assert.strictEqual(loadout.weaponIn("main").id, "sword");
  });

  QUnit.test("nothing in the hand gives nothing to throw", (assert) => {
    assert.strictEqual(loadout.release("main"), null);
    assert.strictEqual(loadout.release("off"), null);
  });

  QUnit.test("a rock that is let go of leaves the hand where it is, free of its parents, with a throw's velocity forward", (assert) => {
    loadout.equip("main", "rock");
    const item = rig.get(loadout.slots.main.id);
    item.prop.computeWorldMatrix(true);
    const before = item.prop.getAbsolutePosition().clone();
    const released = loadout.release("main");
    released.node.computeWorldMatrix(true);
    assert.strictEqual(released.node.parent, null);
    assert.ok(BABYLON.Vector3.Distance(released.node.getAbsolutePosition(), before) < 1e-6, "it did not jump");
    assert.strictEqual(loadout.weaponIn("main"), null);
    assert.strictEqual(rig.items.length, 0);
    assert.ok(released.velocity.z > 5 && released.velocity.y > 0);
    disposeProp(released.node);
  });

  QUnit.test("describe says what is in each hand", (assert) => {
    loadout.equip("main", "axe");
    assert.deepEqual(loadout.describe(), [
      { slot: "main", side: "right", weaponId: "axe", label: "Axe", stance: "oneHand" },
      { slot: "off", side: "left", weaponId: null, label: null, stance: null },
    ]);
  });

  QUnit.test("a model with no hand bone cannot hold anything, and says so", (assert) => {
    const bare = new Loadout(rig, boneTree(fakeSkeleton([["root", null], ["tail", 0]])));
    const result = bare.equip("main", "sword");
    assert.false(result.ok);
    assert.ok(result.reason.includes("no hand bone"));
  });
});
```

Open `tests.html`: **422 passing tests**, 29 of them new.

## Step 6: The controls (`weaponpanel.js`)

The panel has: a menu for which hand is the main one; a row for each slot with a menu that offers **only the weapons that fit** (the main hand has no shield; the off hand has no spear) and a *Throw* button that can be pressed only when the weapon in it can be thrown; a line that says how what is held is held (*Spear: two hands*); the **gap** line for a two-handed weapon; the switch for the grip marks; *Put everything down*; and a place for the sentence when something is refused. When a weapon is refused the menu **goes back to what is really held**, so the screen never says something that is not so.

The words (`stanceText`, `gapText`) are small functions, tested without a page.

Create `js/weaponpanel.js`:

```js
// The weapons' controls on the page: which hand is the main one, what is in the main hand and the off hand (menus that offer only what fits), how the weapon is held
// and how far the second hand is from its second grip, a switch for the marks that show where the hands go, and buttons to throw what can be thrown.
// Like the rest of the panel it puts text on the page with textContent only. See ../tests/weaponpanel.tests.js.

// The words of the readouts, as small functions so that they can be tested without a page.
function stanceText(weapon) {
  return weapon ? `${weapon.label}: ${STANCES[weapon.stance].label.toLowerCase()}` : "Nothing held";
}

function gapText(gap, weapon) {
  if (gap === null || !weapon) return null;
  return `The off hand is ${gap.toFixed(2)} m from the ${weapon.label.toLowerCase()}'s second grip. Closing that gap takes an animation for holding it in two hands, or IK.`;
}

class WeaponPanel {
  constructor(container) {
    this.container = container;
    this.loadout = null;
    this.projectiles = null;
    this.menus = {};
    this.throwButtons = {};
  }

  // Builds the controls for a loadout (what a character holds) and the place where thrown things fly.
  show(loadout, projectiles) {
    this.loadout = loadout;
    this.projectiles = projectiles;
    this.menus = {};
    this.throwButtons = {};

    const hand = document.createElement("select");
    hand.setAttribute("aria-label", "Which hand is the main hand");
    Object.entries(HANDEDNESS).forEach(([id, info]) => hand.append(new Option(info.label, id)));
    hand.value = loadout.handedness;
    hand.addEventListener("change", () => {
      loadout.setHandedness(hand.value);
      this.sync();
    });

    const rows = el("div", null, "slots");
    for (const slot of SLOTS) {
      const row = el("div", null, "slot");
      const label = el("span", null, "slot-label");
      const menu = document.createElement("select");
      menu.setAttribute("aria-label", `Weapon in the ${slot} hand`);
      menu.append(new Option("(nothing)", ""));
      WEAPONS.filter((weapon) => fitsSlot(weapon, slot)).forEach((weapon) => menu.append(new Option(weapon.label, weapon.id)));
      menu.addEventListener("change", () => this.choose(slot, menu.value));
      const toss = makeButton("Throw", "small wide", () => this.throw(slot));
      row.append(label, menu, toss);
      rows.append(row);
      this.menus[slot] = { menu, label };
      this.throwButtons[slot] = toss;
    }

    this.stance = el("p", null, "message");
    this.gap = el("p", null, "message");
    this.note = el("p", null, "message error");
    const marks = el("label", null, "option");
    const marksBox = document.createElement("input");
    marksBox.type = "checkbox";
    marksBox.checked = loadout.markers;
    marksBox.addEventListener("change", () => loadout.showMarkers(marksBox.checked));
    marks.append(marksBox, el("span", "Show where the hands go (blue: main hand, orange: off hand)"));
    const clear = makeButton("Put everything down", "transport", () => {
      SLOTS.forEach((slot) => loadout.unequip(slot));
      this.note.textContent = "";
      this.sync();
    });

    const body = el("div", null, "player-controls");
    body.append(hand, rows, this.stance, this.gap, marks, clear, this.note);
    this.container.replaceChildren(makeSection("Weapons", null, body, true));
    this.sync();
  }

  // Puts the weapon from a menu in its slot, or says why it cannot be.
  choose(slot, weaponId) {
    const loadout = this.loadout;
    if (weaponId === "") loadout.unequip(slot);
    else {
      const result = loadout.equip(slot, weaponId);
      this.note.textContent = result.ok ? "" : result.reason;
    }
    this.sync();
  }

  // Throws what is in a slot: it leaves the hand and flies.
  throw(slot) {
    const released = this.loadout.release(slot);
    if (released) this.projectiles.launch(released.node, released.velocity);
    this.sync();
  }

  // Brings the menus and labels up to what the loadout holds (after any change).
  sync() {
    const loadout = this.loadout;
    for (const slot of SLOTS) {
      const held = loadout.weaponIn(slot);
      const { menu, label } = this.menus[slot];
      menu.value = held ? held.id : "";
      label.textContent = `${slot === "main" ? "Main" : "Off"} (${loadout.sideOf(slot)})`;
    }
    this.refresh();
  }

  // Called every frame: the gap, and which throw buttons can be pressed.
  refresh() {
    const loadout = this.loadout;
    if (!loadout || !this.stance) return;
    const main = loadout.weaponIn("main");
    const off = loadout.weaponIn("off");
    this.stance.textContent = [stanceText(main), off ? stanceText(off) : null].filter(Boolean).join(" | ");
    this.gap.textContent = gapText(loadout.offHandGap(), main) || "";
    for (const slot of SLOTS) {
      const weapon = loadout.weaponIn(slot);
      this.throwButtons[slot].disabled = !(weapon && weapon.throwable);
    }
  }

  // Empties the panel (no model, or a model with no skeleton).
  clear(text) {
    this.loadout = null;
    this.container.replaceChildren(el("p", text, "message"));
  }
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { stanceText, gapText, WeaponPanel };
} else {
  Object.assign(window, { stanceText, gapText, WeaponPanel });
}
```

Then `tests/weaponpanel.tests.js`:

```js
QUnit.module("the words of the weapon readouts", () => {
  QUnit.test("stanceText says what a weapon is and how it is held, and says so when nothing is held", (assert) => {
    assert.strictEqual(stanceText(findWeapon("spear")), "Spear: two hands");
    assert.strictEqual(stanceText(findWeapon("shield")), "Shield: shield arm");
    assert.strictEqual(stanceText(null), "Nothing held");
  });

  QUnit.test("gapText says how far the off hand is, and what it takes to close it", (assert) => {
    const text = gapText(0.456, findWeapon("spear"));
    assert.ok(text.includes("0.46 m") && text.includes("spear") && text.includes("IK"), text);
  });

  QUnit.test("gapText says nothing when there is no gap to speak of", (assert) => {
    assert.strictEqual(gapText(null, findWeapon("spear")), null);
    assert.strictEqual(gapText(0.4, null), null);
  });
});

QUnit.module("WeaponPanel", (hooks) => {
  let engine, scene, container, tree, loadout, projectiles, holder, panel;
  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    tree = boneTree(container.skeletons[0]);
    loadout = new Loadout(new SocketRig(scene, container.skeletons[0], tree, WEAPON_LIBRARY), tree);
    projectiles = new Projectiles(scene);
    holder = document.createElement("div");
    panel = new WeaponPanel(holder);
    panel.show(loadout, projectiles);
  });
  hooks.afterEach(() => {
    projectiles.clear();
    loadout.dispose();
    scene.dispose();
    engine.dispose();
  });

  const labels = (menu) => [...menu.options].map((option) => option.textContent);
  const buttonNamed = (text) => [...holder.querySelectorAll("button")].find((button) => button.textContent === text);

  QUnit.test("offers both hands, and each menu offers only the weapons that fit its slot", (assert) => {
    assert.strictEqual(holder.querySelector('select[aria-label="Which hand is the main hand"]').options.length, 2);
    assert.deepEqual(labels(panel.menus.main.menu), ["(nothing)", "Sword", "Axe", "Spear", "Rock"]);
    assert.deepEqual(labels(panel.menus.off.menu), ["(nothing)", "Sword", "Axe", "Shield", "Rock"]);
  });

  QUnit.test("each slot says which hand it is", (assert) => {
    assert.strictEqual(panel.menus.main.label.textContent, "Main (right)");
    assert.strictEqual(panel.menus.off.label.textContent, "Off (left)");
  });

  QUnit.test("choosing a weapon from a menu equips it, and the readout says how it is held", (assert) => {
    panel.menus.main.menu.value = "sword";
    panel.menus.main.menu.dispatchEvent(new Event("change"));
    assert.strictEqual(loadout.weaponIn("main").id, "sword");
    assert.strictEqual(panel.stance.textContent, "Sword: one hand");
  });

  QUnit.test("choosing (nothing) puts the weapon down", (assert) => {
    panel.choose("main", "axe");
    panel.menus.main.menu.value = "";
    panel.menus.main.menu.dispatchEvent(new Event("change"));
    assert.strictEqual(loadout.weaponIn("main"), null);
  });

  QUnit.test("a weapon that is refused says why, and the menu goes back to what is held", (assert) => {
    panel.choose("main", "spear");
    panel.menus.off.menu.value = "sword";
    panel.menus.off.menu.dispatchEvent(new Event("change"));
    assert.ok(panel.note.textContent.includes("Both hands"), panel.note.textContent);
    assert.strictEqual(panel.menus.off.menu.value, "");
    assert.strictEqual(loadout.weaponIn("off"), null);
  });

  QUnit.test("a weapon that is accepted clears the old message", (assert) => {
    panel.choose("main", "spear");
    panel.choose("off", "sword");
    panel.choose("main", "sword");
    assert.strictEqual(panel.note.textContent, "");
  });

  QUnit.test("changing which hand is the main one moves the weapons, and the labels follow", (assert) => {
    panel.choose("main", "sword");
    const hand = holder.querySelector('select[aria-label="Which hand is the main hand"]');
    hand.value = "left";
    hand.dispatchEvent(new Event("change"));
    assert.strictEqual(loadout.handedness, "left");
    assert.strictEqual(panel.menus.main.label.textContent, "Main (left)");
    assert.strictEqual(loadout.weaponIn("main").id, "sword");
  });

  QUnit.test("with a two-handed weapon, it says how far the off hand is from the second grip", (assert) => {
    panel.choose("main", "spear");
    assert.ok(panel.gap.textContent.includes("second grip"), panel.gap.textContent);
    panel.choose("main", "sword");
    assert.strictEqual(panel.gap.textContent, "");
  });

  QUnit.test("the throw button can be pressed only for a weapon that can be thrown", (assert) => {
    assert.true(panel.throwButtons.main.disabled);
    panel.choose("main", "sword");
    assert.true(panel.throwButtons.main.disabled);
    panel.choose("main", "rock");
    assert.false(panel.throwButtons.main.disabled);
  });

  QUnit.test("throwing lets go of the rock, which flies, and the hand is empty", (assert) => {
    panel.choose("main", "rock");
    panel.throwButtons.main.click();
    assert.strictEqual(loadout.weaponIn("main"), null);
    assert.strictEqual(projectiles.items.length, 1);
    assert.strictEqual(panel.menus.main.menu.value, "");
    assert.true(panel.throwButtons.main.disabled);
  });

  QUnit.test("the marks box says what the colours mean: one for each hand", (assert) => {
    const words = holder.querySelector('label.option span').textContent;
    assert.ok(words.includes("blue: main hand") && words.includes("orange: off hand"), words);
  });

  QUnit.test("the marks box shows where the hands go", (assert) => {
    panel.choose("main", "spear");
    const box = holder.querySelector('label.option input[type="checkbox"]');
    box.checked = true;
    box.dispatchEvent(new Event("change"));
    assert.true(loadout.markers);
  });

  QUnit.test("put everything down empties both hands", (assert) => {
    panel.choose("main", "sword");
    panel.choose("off", "shield");
    buttonNamed("Put everything down").click();
    assert.strictEqual(loadout.weaponIn("main"), null);
    assert.strictEqual(loadout.weaponIn("off"), null);
  });

  QUnit.test("clear says why there is nothing to hold with, and refresh then does nothing", (assert) => {
    panel.clear("No skeleton here.");
    assert.strictEqual(holder.textContent, "No skeleton here.");
    panel.refresh();
    assert.strictEqual(holder.textContent, "No skeleton here.");
  });
});
```

Open `tests.html`: **439 passing tests**, 17 of them new. That is all of them.

## Step 7: The page

Everything is ready, and `index.html` already has a place for the weapons (a `div` with the id `weapons`, under the sockets) and lists the new scripts. Two things are left: the styles, and seven small changes to `js/main.js`.

Create `css/weapons.css`:

```css
/* The weapons: which hand is the main one, the two slots, and the readouts of how it is held. */
#weapons {
  display: grid;
  gap: 8px;
}
#weapons select {
  min-width: 0;
  padding: 4px 6px;
  background: var(--bg);
  color: var(--ink);
  border: 1px solid var(--panel-edge);
  border-radius: 6px;
  font: 13px var(--font);
}
.slots {
  display: grid;
  gap: 6px;
}
.slot {
  display: grid;
  grid-template-columns: 78px 1fr 58px;
  gap: 6px;
  align-items: center;
}
.slot-label {
  color: var(--ink-dim);
  font-size: 12px;
}
button.small.wide {
  width: auto;
  padding: 4px 6px;
}
button.small:disabled {
  opacity: 0.4;
  cursor: default;
}
#weapons .message:empty {
  display: none;
}
#weapons .player-controls > * {
  min-width: 0;
}
```

Now `js/main.js`. The line numbers are for the file as you have it now; each change adds lines, so each of the later ones is further down by the time you get to it (look for the code, which is quoted).

**1. Make the panel, and a place for thrown things to fly.** Find the line that makes `socketPanel` (line 25). Add two lines after it:

```js
const weaponPanel = new WeaponPanel(document.getElementById("weapons"));
const projectiles = new Projectiles(scene);
```

**2. Keep the loadout.** Find `let rig = null;` (line 32, now 34) and add a line after it:

```js
let loadout = null;
```

**3. Let go of the old model's weapons.** In `openModel`, find the line that disposes of the old rig (line 46, now 49):

```js
    if (rig) rig.dispose();
```

and add two lines *before* it:

```js
    if (loadout) loadout.dispose();
    projectiles.clear();
```

**4. A loadout for each model.** Find `socketPanel.show(rig, tree);` (line 65, now 70) and add two lines after it. The loadout has a rig of its own, made with the library of weapons, so the sockets' props and the weapons do not get in each other's way:

```js
      loadout = new Loadout(new SocketRig(scene, container.skeletons[0], tree, WEAPON_LIBRARY), tree);
      weaponPanel.show(loadout, projectiles);
```

**5. A model with no skeleton holds nothing.** Find the line that says there is nothing to attach to (line 70, now 77):

```js
      socketPanel.clear("This model has no skeleton, so there is nothing to attach to.");
```

and add two lines after it:

```js
      loadout = null;
      weaponPanel.clear("This model has no skeleton, so it cannot hold anything.");
```

**6. Move what is flying.** Near the end, in the function that runs every frame, find `if (sequencer) sequencer.update(dt);` (line 131, now 140) and add a line after it:

```js
  projectiles.update(dt);
```

**7. Keep the panel up to date.** A little lower, find `sequencePanel.refresh();` (line 133, now 143) and add a line after it:

```js
  weaponPanel.refresh();
```

Open `index.html` through the web server. Scroll the panel down to **Weapons**. Try these:

1. **Choose Sword in the main hand.** A sword in the right hand, blade up and a little forward, with the pommel below the fist. Switch on *Show where the hands go*: the blue ball is where the main hand holds the sword, and the orange one, on the shield, is where the off hand holds it. Choose **Shield** in the off hand: it is on the left arm, boss outward.
2. **Play a clip** (Idle_11, or a sequence): the weapons stay in the hands.
3. **Change to Left-handed.** The sword moves to the left hand and the shield to the right, each mirrored. Compare with the right-handed picture: the sword is where the mirror image would put it, to within a few centimetres.
4. **Choose Spear in the main hand.** The shield goes (a spear takes both hands) and the panel says the off hand is about **0.88 m from the spear's second grip**. Turn on the marks: the orange ball is where the off hand (the left) *should* be, and the left hand is hanging at the side. This is the gap that a two-handed animation, or IK, closes.
5. **Try to put a Sword in the off hand with the spear in the main hand.** It is refused, with a sentence, and the menu goes back to *(nothing)*.
6. **Try to put the Shield in the main hand.** It is not in that menu at all: the menus offer only what fits.
7. **Choose Rock in the main hand**, and press **Throw**. The rock leaves the hand **from where it is**, with no jump, arcs forward and lands about four metres away, and goes after a few seconds. Do the same with the Axe.
8. **Equip a weapon, then open the air bender.** The weapon is gone from the old model and the panel is ready for the new one.

## Vehicles and mounts: the same idea, turned round

*This section is a sketch of the idea, and only that. A later, more advanced tutorial (**Hands, grips and mounts**, which needs models with more articulation than these) will build it properly, along with grip poses on finger bones. It is here so that you can see where the weapons of this tutorial are going.*

A reader's question while this was being built: *would a vehicle be similar? A character, several motorcycles that can be bought, the character posed sitting, and data on each motorcycle about where the character sits.* **Yes, it is the same pattern, with one important difference.**

**What is the same.** The *data is on the thing that is carried or used*. A weapon says where the hand goes; a motorcycle says **where the rider sits**, where the **hands** go (the handlebar grips), and where the **feet** go (the pegs). Those are *points on the motorcycle*, kept in a table, like the grips. Each motorcycle for sale is a row of that table (a model, a seat point, two grip points, two peg points, a size), so adding a motorcycle is adding a row, which is how the weapons here work, and how the towers of the Tower Defense series worked. Attaching is still parenting, offsets are still in metres, the two things that were found in the Sockets tutorial (the hundredth and the mirror) still apply to both models, and the same tools (the axes, the markers that show where things go, and the gap readout) are how you would tune it.

**What is different: the direction.** A weapon is a **child of the character's bone**. A rider is a **child of the vehicle**: the *vehicle* is the parent, with a seat point on it, and the **character's root is attached to the seat**, so that when the motorcycle moves, turns and leans, the rider goes with it. To sit the rider *at* the seat, the character is moved so that its **hips bone** lands on the seat point (work out how far the hips are from the character's root in the sitting pose, and offset the root by that). And while the rider is on it, the character's own movement is turned off: the vehicle moves it.

**What it needs that a weapon did not.**

- **A sitting pose.** The character has to *be* sitting, with its knees up and its back leaning forward. That is **a pose or a clip**, not a socket. The lab's characters have no sitting clip (their clips are walks, runs, strikes and idles), so it would come from a clip of your own (Mixamo has motorcycle and sitting animations) or a pose that you capture from a frame of one: the lab's player can already stop on any frame. Remember that these hands are open: a hand on a handlebar has the same look as a hand on a sword, and the same cures (a thick grip covers it; a glove can hide it).
- **Reaching the grips.** One sitting pose will not put the hands on the handlebars of *every* motorcycle: a cruiser's bars are high and wide, a sport bike's are low and forward. Games handle this in one of two ways: **a pose for each class of vehicle** (cruiser, sport, scooter), or **IK** (see the words above): a pose for roughly sitting, and then the hands are *reached* to the grip points and the feet to the pegs, whatever the bike. The *gap* readout of this tutorial is exactly the measurement that IK would work from.
- **Leaning and steering.** The rider leans with the bike: a lean clip, or a rotation of the upper body, blended in by how fast and how hard it is turning. That is **layering**, in the animation tools tutorial.
- **Getting on and off.** A clip with an event in it (the foot swings over at one frame), then the rider is parented to the seat. That is the same event as the throw's, in the same later tutorial.

So the lab's tools cover about half of it already (data on the thing, attaching by parenting, offsets, the mirror and scale correction, markers, a gap measure), and the other half (a pose, IK, layers and events) comes with the animation tools and the advanced tutorial on **hands, grips and mounts** that follows them.

## Troubleshooting

| Problem | Likely cause |
|---------|--------------|
| `PROP_LIBRARY is not defined` | `props.js` is missing the new constant, or `attach.js` loads before it. `index.html` lists `props.js` first, so check Step 3 |
| A weapon is a tiny dot, or mirrored | The socket is not correcting the scale and the mirror: that is the Sockets tutorial's `compensation`, and the weapons use the same sockets |
| The sword is in the hand but points the wrong way | The grip's rotation: it is turned about x by -135 degrees. Use the sockets panel's sliders to try other angles, with the axes on |
| The left-hand weapon is in the wrong place | `gripFor` is not mirroring for `"left"`. The test with sixty-four combinations will say which signs are wrong |
| A thrown rock jumps when it is let go | It was not detached with `setParent(null)`: check `detach` in `attach.js` |
| The rock never lands, or lands inside the floor | The numbers in `THROW`, or `stepBody` not stopping at `THROW.floor` |
| A second weapon is refused and nothing says why | The panel shows `result.reason` in the `.message.error` line: check `choose` |
| A test says `fakeSkeleton is not defined` | It is defined at the top of `tests/bones.tests.js`, which `tests.html` loads first |

## What you've built

A loadout: weapons that carry their own grips, held in either hand with the grip mirrored, with the rules of one hand, two hands and a shield, swapped from menus that offer only what fits, and a rock that can be thrown from the hand without a jump. And the evidence for the one non-obvious thing in it, the mirrored grip: the axes that were measured, the rule that came from them, and a test that tries all sixty-four ways and shows that the rule wins.

## Next

**Skinned parts**: a weapon is **rigid**: it follows one bone and keeps its shape. Armour is not. A breastplate, a helmet or a glove has to **bend with the body**, so it cannot hang from one bone: it is bound to *many* bones of the same skeleton, with a **weight** for each point of it that says how much each bone pulls on it. The next tutorial shows those weights (as a colour map, for the model's own body), builds an armour shell from simple shapes and fits it to the skeleton, and has it bend with every clip and sequence you have built. It is also where the open hands get their **glove**: a fist-shaped piece that covers them.

(After the series of tutorials on armour, slots, materials and animation tools comes an advanced one: **Hands, grips and mounts**, for models with finger bones and more articulation. See the series plan.)
