# Tutorial: Model Lab, Sockets -- Hold Something

<img src="../assets/images/model_lab_logo_small.webp" alt="GLB Model Lab" width="360">

A character that can hold a sword, carry a shield on its arm or wear a helmet is a character with **sockets**: places on its bones where things can be fixed. This tutorial builds them. You will pick a bone (the right hand, say) and a prop (a stick, a plate), press *Attach*, and the prop will be in the hand, and will **stay in the hand** through every clip and every sequence from the last two tutorials, with no code running to make it. Then you will move, turn and resize the prop with sliders, and see the three small facts that make it harder than it looks: the units, a mirror, and which way is which.

This tutorial is also where something you will want to understand, and not just copy, comes up: **the bones of a loaded model are inside a mirror**. A section of its own, below, shows how that was found, how you can see it for yourself, and why a socket has to undo it. You write the code; this document tells you what to write, and why.

By the end you'll have a page where you can:

- **Attach a prop to any bone**: choose a place from a short list of common ones (right hand, left hand, head, back, hips), found by name, or any bone of the skeleton, or click a joint on the model, and choose one of four props (a stick, a pointer, a cube, a plate)
- **Hold several things at once**, each on its own bone, swap the prop in a socket for another, and take them away
- **Adjust the offset**: seven sliders move a prop along the socket's axes (in metres), turn it (in degrees) and resize it
- **See the socket's directions**: a switch draws a red, green and blue line (x, y and z) at each socket, which is how you learn which way is which on a bone
- **See the space a bone is in**: a readout for the chosen bone says its world scale, whether it is mirrored, and the scale that the socket therefore needs
- Unit tests for all of it: **341 passing tests**, 70 of them new, and some of them are the *evidence* for what this tutorial says about the mirror

**What you'll learn:** what a socket is (and that it is three objects, one inside the next), why a prop on a bone follows it with no code, why a prop put straight on a bone is a hundred times too small, what a mirrored model is and how to tell, how to build a socket that undoes the scale and the mirror, which way a bone's axes point, and how to find the bones for "the right hand" in a model whose bones are not named in the Mixamo way.

**Before you start:** do the [Sequencer tutorial](../model_lab_sequencer/TUTORIAL.md) first (or have its finished sample): this one builds on it. (The [Skeleton tutorial](../model_lab_skeleton/TUTORIAL.md) matters most: it is where a bone's world scale first came up.)

## Words you'll meet

| Word | What it means |
|------|---------------|
| **Socket** | A place on a bone where something can be held. It is invisible: an object that is fixed to the bone and moves with it. Whatever is put inside it goes where the bone goes. |
| **Attach** | To fix one thing to another so that it follows it. In Babylon.js that is **parenting**: make the prop a *child* of the bone. A child moves, turns and scales with its parent. |
| **Prop** | A thing a character holds or wears: a sword, a shield, a hat. Here, one made of simple shapes in code. |
| **Offset** | How far a prop is from its socket: how far it is moved, how it is turned, how big it is. It is what you adjust to put a sword *in the fist* and not *at the wrist*. |
| **Local** and **world** | As in the Skeleton tutorial: *local* is measured from the parent, *world* from the middle of the scene. A socket's offsets are local to the socket. |
| **Scale** | A size, along each axis. A scale of 0.01 makes a thing a hundredth as big, and it applies to everything inside it, including children. |
| **Left-handed** and **right-handed** | The two ways to lay out three axes (x, y, z) at right angles to each other. They are mirror images of each other, and you can make each with your hands: see *Left-handed and right-handed, with your hands* below. **glTF files are right-handed. Babylon.js, by default, is left-handed.** |
| **Mirror** | A transform that turns a thing into its own mirror image: left becomes right. A model that is moved, turned and scaled is not mirrored; a model that has had *one axis flipped* is. |
| **Determinant** | One number that a transform has, for how much it changes volume. A transform that only moves, turns and scales has a *positive* determinant. A mirror has a *negative* one, and that is the plain test for whether something is mirrored. |
| **Axis** | One of the three lines (x, y, z) that a thing's directions are measured along. A bone has its own three, which are turned the way the bone is. |
| **Compensate** | To cancel one thing with its opposite: scale a socket by 100 to cancel a bone's 0.01. |

## The two surprises: a hundredth, and a mirror

You will build a socket in four short steps, but two facts decide how it has to be built. Neither is obvious, and a prop that ignores them is wrong in a way that is easy to miss. Here is how both were found, so that you can see them for yourself, and not take them on trust.

**The hundredth.** In the Skeleton tutorial a bone moved by 100 units moved a metre. The characters are made in centimetres, and the model has a node (`target_character`) scaled to 0.01 that turns them into metres. Everything inside that node is a hundredth the size. A prop that is a metre long, put straight on a bone, is a **centimetre** long: it is inside the 0.01. So the socket has to be a hundred times bigger than the bone's own scale to cancel it.

### Left-handed and right-handed, with your hands

The mirror below comes from two systems for laying out axes, so it helps to have felt them. Make an L with your thumb and first finger, and stick your middle finger out at a right angle to both, like a pretend gun with a third finger sticking out sideways. Call the thumb **x**, the first finger **y** and the middle finger **z**: three directions, each at a right angle to the other two. Now the part that matters: **which hand you use decides which system you have made.**

| | Use | Pose | Your palm | The middle finger (z) |
|---|---|---|---|---|
| **Right-handed** | your **right** hand | thumb to the right, first finger up | faces **you** | points **towards you**, out of the screen |
| **Left-handed** | your **left** hand | thumb to the right, first finger up | faces **away** from you | points **away** from you, into the screen |

A natural question is whether the palm faces you or away. In the right-handed system it faces you, and in the left-handed one it faces away, **but only in that pose, and only because you have changed hands**. (Try to make both with the *same* hand and you cannot: one hand always makes the same system, however you turn it.)

Look at the table again: **x is the same** (right) and **y is the same** (up). Only **z is reversed**. That is exactly what "mirror images" means: the two systems are the same except for one axis, and to turn a model from one into the other you flip that one axis. Hold that thought, because it is what the loader does:

- **Babylon.js is left-handed**: x to the right, y up, and **z into the screen**, away from the camera.
- **glTF is right-handed**: the same x and y, but **z comes out of the screen**, towards you.

**The mirror.** This is the one that was found by looking at numbers. A bone's *world scale* (its size as it ends up in the scene, with every parent's counted) was printed for the right hand:

```
RightHand: world scale  0.01, -0.01, 0.01
```

A scale of a hundredth should be three positive numbers. The **minus sign** on the second is a clue that something upstream has flipped an axis. To check, the world matrix of the hand's node was asked for its **determinant** (the one number that says whether a transform is a mirror), and it was **negative**. The determinant of the world matrix is the test; the minus sign in the scale is only how it shows. Then the *cause* was found by climbing from the bone up through its parents, one at a time, printing each one's scale:

```
mixamorig:RightHand      scale 1, 1, 1
  ...                    (every bone: scale 1, 1, 1)
mixamorig:Hips           scale 1, 1, 1
target_character         scale 0.01, 0.01, 0.01
__root__                 scale 1, 1, -1      turned half a turn about y
```

At the top is a node called `__root__` that the **loader adds**, with a scale of `1, 1, -1`: **z is flipped**. That is what a glTF loader does to a file: the file is right-handed and Babylon.js's scene is left-handed, so the loader puts everything under a root that flips z (and turns it half a turn about y, so that the model faces you instead of away), and the model comes out looking right. The mirror is *meant*: it is how a right-handed model is shown in a left-handed world.

**It is in every glTF model, whatever its size.** The cat model from the earlier tutorials (if you have it) is not scaled to a hundredth at all: its world scale reads `1, -1, 1`. It is mirrored just the same, because it was loaded the same way. The sockets panel in this tutorial shows these numbers for the bone you choose, for any model, so you can look for yourself.

**Why a prop must undo it.** Everything *inside* a mirror is mirrored, so a prop that is a child of a bone is a mirror image of itself: its left is its right, and the faces of its triangles turn inside out (so lighting and culling go wrong). The plate prop has a small knob on one face for exactly this reason: if the plate were mirrored, its knob would be on the wrong side. You cannot see it with a stick. You would see it with a sword that has a mark on one side, or text on a shield, or a prop that is not the same on both sides, and only after putting it in the other hand.

**The fix.** A mirror is undone by flipping the same kind of thing back, once. So a socket has a scale that does two jobs: a hundred times (undoing the 0.01) and a **minus on z** (undoing the loader's flip), when the bone's determinant says it is mirrored. The result is a socket whose world matrix has a positive determinant and a size of 1: **a socket is a plain, true-sized, un-mirrored place in the world, and whatever you put in it is as you made it**. The tests prove every part: the determinant before (negative) and after (positive), the length of the stick before (1 centimetre) and after (1 metre), and which side the plate's knob is on.

Which axis was flipped back was a choice: any single axis would undo the mirror. z was chosen because it is the axis that the loader flipped, and it keeps the bone's own x and y directions as they are, so a socket's **y axis is the bone's y axis**, which in these hands points along the fingers. The axes switch will show you.

## Where you're starting

This folder is a copy of the finished Sequencer sample, plus placeholders for the new files:

```
model_lab_sockets/
├── index.html, tests.html   (already list the new files)
├── css/
│   ├── sockets.css         (placeholder -- Step 5)
│   └── everything else, from the Sequencer sample
├── js/
│   ├── sockets.js          (placeholder -- Step 1)
│   ├── props.js            (placeholder -- Step 2)
│   ├── attach.js           (placeholder -- Step 3)
│   ├── socketpanel.js      (placeholder -- Step 4)
│   ├── main.js             (changes -- Step 5)
│   └── everything else, from the Sequencer sample
└── tests/
    ├── sockets.tests.js, props.tests.js, attach.tests.js, socketpanel.tests.js   (placeholders -- Steps 1 to 4)
    └── everything else, from the Sequencer sample
```

Open `tests.html` before you change anything, through the web server (`npx serve` in the repo root). You should see **271 passing tests**.

## Step 1: The numbers of sockets (`sockets.js`)

No scene in this file. It is the facts of sockets as data, so that they can be tested to their corners:

- **`OFFSET_LIMITS`** and **`SOCKET_LIMITS`**: how far a prop can be moved (half a metre either way), turned (a half turn either way) and scaled (a tenth to three times), and how many can be on a model (eight). They are tables, as always: the code, the sliders and the tests all read them.
- **`SOCKET_PRESETS`**: the places that sockets are usually wanted (right hand, left hand, head, back, hips), each with a **list of names** a bone in that place might have. Mixamo's name comes first (`RightHand`, `Spine2`), then the names that Blender rigs use (`hand.R`, `chest`, `pelvis`). `resolvePreset` finds the first that the model has, so that "the right hand" works on a model that was not made in Mixamo, and `availablePresets` leaves out the places a model has no bone for (the cat has paws, so no hands).
- **`makeOffset`** and **`changeOffset`**: an offset (position in metres, rotation in degrees, scale) with every number held between its limits, and a way to change some of it without touching the original.
- **`compensation`**: the sum from the section above. Given a bone's world scale, and whether it is mirrored, it gives the scale that a socket needs: `1 / size` on each axis, with a minus on z for a mirror. A scale of zero does not divide by zero.

Create `js/sockets.js`:

```js
// What a socket is. A **socket** is a place on a bone where something can be held: a sword in a hand, a shield on an arm, a helmet on a head. It is not a thing that
// you can see; it is an invisible object that is fixed to a bone and moves with it, and whatever is put inside it goes where the bone goes. This file is the
// numbers of sockets, with no scene in it: the places that sockets are usually wanted, how far an offset can go, and the sum that makes a prop the
// right size and the right way round on a bone. See ../tests/sockets.tests.js.

// The limits of sockets, in one table. (A model's own bones are measured in whatever units it was made in, but a socket's offsets are always in metres.)
const SOCKET_LIMITS = {
  attachments: { max: 8 }, // props on one model at once
  axesLength: 0.15, // how long the lines that show a socket's directions are, in metres
};

// How far a prop can be moved, turned and scaled from where its socket is.
const OFFSET_LIMITS = {
  position: { min: -0.5, max: 0.5, step: 0.01, start: 0 }, // metres, along each of the socket's axes
  rotation: { min: -180, max: 180, step: 1, start: 0 }, // degrees, about each axis
  scale: { min: 0.1, max: 3, step: 0.05, start: 1 }, // times its own size
};

// The places on a body that sockets are usually wanted. Each says what it is called, and the names that a bone in that place might have: the Mixamo name first, and
// then the names that other tools use, so that a model that was not made in Mixamo can still be found.
const SOCKET_PRESETS = [
  { id: "rightHand", label: "Right hand", bones: ["RightHand", "hand.R", "Hand_R", "hand_r", "R_Hand"] },
  { id: "leftHand", label: "Left hand", bones: ["LeftHand", "hand.L", "Hand_L", "hand_l", "L_Hand"] },
  { id: "head", label: "Head", bones: ["Head", "head", "Head_01"] },
  { id: "back", label: "Back", bones: ["Spine2", "spine.003", "Spine_03", "chest", "Chest"] },
  { id: "hips", label: "Hips (belt)", bones: ["Hips", "pelvis", "Pelvis", "hips"] },
];

// The index of the bone that a preset means in a tree of bones (see bones.js), or -1 when the model has none of its names.
function resolvePreset(tree, preset) {
  for (const name of preset.bones) {
    const index = findBone(tree, name);
    if (index >= 0) return index;
  }
  return -1;
}

// The presets that a model can use, as { preset, index }.
function availablePresets(tree) {
  return SOCKET_PRESETS.map((preset) => ({ preset, index: resolvePreset(tree, preset) })).filter((found) => found.index >= 0);
}

// An offset as the lab keeps it: where (metres), how it is turned (degrees) and how big (times). Anything missing is the start, and each number is held between
// its limits.
function makeOffset(partial = {}) {
  const axis = (group, source = {}) => ({
    x: clampTo(OFFSET_LIMITS[group], source.x ?? OFFSET_LIMITS[group].start),
    y: clampTo(OFFSET_LIMITS[group], source.y ?? OFFSET_LIMITS[group].start),
    z: clampTo(OFFSET_LIMITS[group], source.z ?? OFFSET_LIMITS[group].start),
  });
  return {
    position: axis("position", partial.position),
    rotation: axis("rotation", partial.rotation),
    scale: clampTo(OFFSET_LIMITS.scale, partial.scale ?? OFFSET_LIMITS.scale.start),
  };
}

// An offset with some of its numbers changed: `change` can have position, rotation (each with any of x, y, z) and scale.
function changeOffset(offset, change) {
  return makeOffset({
    position: { ...offset.position, ...(change.position || {}) },
    rotation: { ...offset.rotation, ...(change.rotation || {}) },
    scale: change.scale ?? offset.scale,
  });
}

// Whether an offset is no offset at all.
function isRestingOffset(offset) {
  const start = makeOffset();
  return JSON.stringify(offset) === JSON.stringify(start);
}

// The scale that a socket must have so that whatever is inside it is the size it says it is. A bone's own world scale is whatever its model was made in (the lab's characters
// are made in centimetres and scaled by 0.01 to metres, so a bone's world scale is 0.01, and a prop a metre long that was put straight on it would be a centimetre).
// So the socket has the opposite: a hundred times. And there is a second thing to put right. Models from glTF files are loaded into a world that is
// *mirrored* (the file's handedness is turned into Babylon.js's), and the bones are inside that mirror, so a prop put on one would be a mirror image of itself, with
// its triangles inside out. A bone whose world matrix has a negative determinant is in the mirror, and the socket flips one axis (z) to undo it, which keeps
// the bone's own x and y directions and flips z.
function compensation(worldScale, mirrored) {
  const part = (value) => 1 / (Math.abs(value) > 1e-9 ? Math.abs(value) : 1);
  return { x: part(worldScale.x), y: part(worldScale.y), z: (mirrored ? -1 : 1) * part(worldScale.z) };
}

// Degrees as radians.
function degrees(value) {
  return (value * Math.PI) / 180;
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { SOCKET_LIMITS, OFFSET_LIMITS, SOCKET_PRESETS, resolvePreset, availablePresets, makeOffset, changeOffset, isRestingOffset, compensation, degrees };
} else {
  Object.assign(window, { SOCKET_LIMITS, OFFSET_LIMITS, SOCKET_PRESETS, resolvePreset, availablePresets, makeOffset, changeOffset, isRestingOffset, compensation, degrees });
}
```

Then `tests/sockets.tests.js`. It uses `fakeSkeleton` from the Skeleton tutorial (defined at the top of `bones.tests.js`) to make skeletons that fit in your head:

```js
QUnit.module("the limits of sockets", () => {
  QUnit.test("each limit has a start that is between its ends", (assert) => {
    for (const [name, limit] of Object.entries(OFFSET_LIMITS)) {
      assert.ok(limit.min < limit.max, name);
      assert.ok(limit.min <= limit.start && limit.start <= limit.max, name);
      assert.ok(limit.step > 0, name);
    }
  });

  QUnit.test("a prop cannot be shrunk to nothing, and there is a limit on how many can be on a model", (assert) => {
    assert.ok(OFFSET_LIMITS.scale.min > 0);
    assert.ok(SOCKET_LIMITS.attachments.max > 0);
  });
});

QUnit.module("the places that sockets are usually wanted", () => {
  const names = (list) => boneTree(fakeSkeleton(list.map((name, index) => [name, index === 0 ? null : 0])));

  QUnit.test("each has an id, a label, and the Mixamo name of a bone first, and no two share an id", (assert) => {
    const ids = SOCKET_PRESETS.map((preset) => preset.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    for (const preset of SOCKET_PRESETS) {
      assert.ok(preset.label.length > 0, preset.id);
      assert.ok(preset.bones.length > 1, preset.id);
    }
  });

  QUnit.test("are found by the names that Mixamo gives", (assert) => {
    const tree = names(["mixamorig:Hips", "mixamorig:RightHand", "mixamorig:LeftHand", "mixamorig:Head", "mixamorig:Spine2"]);
    assert.deepEqual(SOCKET_PRESETS.map((preset) => tree.nodes[resolvePreset(tree, preset)].short), ["RightHand", "LeftHand", "Head", "Spine2", "Hips"]);
  });

  QUnit.test("are found by the names that Blender rigs use, too", (assert) => {
    const tree = names(["root", "pelvis", "hand.R", "hand.L"]);
    assert.strictEqual(tree.nodes[resolvePreset(tree, SOCKET_PRESETS[0])].short, "hand.R");
    assert.strictEqual(tree.nodes[resolvePreset(tree, SOCKET_PRESETS[4])].short, "pelvis");
  });

  QUnit.test("a place that the model has no bone for is -1, and is left out of the available ones", (assert) => {
    const tree = names(["root", "pelvis", "tail"]);
    assert.strictEqual(resolvePreset(tree, SOCKET_PRESETS[0]), -1);
    assert.deepEqual(availablePresets(tree).map((found) => found.preset.id), ["hips"]);
  });
});

QUnit.module("makeOffset and changeOffset", () => {
  QUnit.test("an offset of nothing is where the socket is, as it is, at its own size", (assert) => {
    assert.deepEqual(makeOffset(), { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: 1 });
    assert.true(isRestingOffset(makeOffset()));
  });

  QUnit.test("holds every number between its limits", (assert) => {
    const offset = makeOffset({ position: { x: 5, y: -5 }, rotation: { z: 270 }, scale: 0 });
    assert.strictEqual(offset.position.x, OFFSET_LIMITS.position.max);
    assert.strictEqual(offset.position.y, OFFSET_LIMITS.position.min);
    assert.strictEqual(offset.rotation.z, OFFSET_LIMITS.rotation.max);
    assert.strictEqual(offset.scale, OFFSET_LIMITS.scale.min);
  });

  QUnit.test("a number that is not a number is the start", (assert) => {
    const offset = makeOffset({ position: { x: NaN }, scale: NaN });
    assert.strictEqual(offset.position.x, 0);
    assert.strictEqual(offset.scale, 1);
  });

  QUnit.test("changeOffset changes only what it is told, and leaves the offset it was given as it was", (assert) => {
    const before = makeOffset({ position: { x: 0.1 } });
    const after = changeOffset(before, { position: { y: 0.2 }, scale: 2 });
    assert.deepEqual(after.position, { x: 0.1, y: 0.2, z: 0 });
    assert.strictEqual(after.scale, 2);
    assert.deepEqual(before.position, { x: 0.1, y: 0, z: 0 });
    assert.strictEqual(before.scale, 1);
  });

  QUnit.test("changeOffset holds what it changes between the limits too", (assert) => {
    assert.strictEqual(changeOffset(makeOffset(), { rotation: { x: 999 } }).rotation.x, OFFSET_LIMITS.rotation.max);
  });

  QUnit.test("an offset that has been changed is not a resting offset", (assert) => {
    assert.false(isRestingOffset(changeOffset(makeOffset(), { position: { x: 0.01 } })));
  });
});

QUnit.module("compensation", () => {
  QUnit.test("a bone that is scaled to a hundredth needs a socket a hundred times bigger", (assert) => {
    const scale = compensation({ x: 0.01, y: 0.01, z: 0.01 }, false);
    assert.ok(Math.abs(scale.x - 100) < 1e-9 && Math.abs(scale.y - 100) < 1e-9 && Math.abs(scale.z - 100) < 1e-9);
  });

  QUnit.test("a bone that is not scaled needs no change", (assert) => {
    assert.deepEqual(compensation({ x: 1, y: 1, z: 1 }, false), { x: 1, y: 1, z: 1 });
  });

  QUnit.test("a bone in a mirror needs a socket that flips one axis (z) back, and no other", (assert) => {
    const scale = compensation({ x: 0.01, y: 0.01, z: 0.01 }, true);
    assert.ok(scale.x > 0 && scale.y > 0 && scale.z < 0);
    assert.ok(Math.abs(Math.abs(scale.z) - 100) < 1e-9);
  });

  QUnit.test("a world scale that a decomposition wrote with a minus sign still gives the size, and the mirror is said by the flag and not the sign", (assert) => {
    const scale = compensation({ x: 0.01, y: -0.01, z: 0.01 }, true);
    assert.ok(scale.x > 0 && scale.y > 0 && scale.z < 0);
  });

  QUnit.test("a scale of nothing does not divide by nothing", (assert) => {
    const scale = compensation({ x: 0, y: 0, z: 0 }, false);
    assert.ok(Number.isFinite(scale.x) && Number.isFinite(scale.y) && Number.isFinite(scale.z));
  });
});

QUnit.module("degrees", () => {
  QUnit.test("turns degrees into radians", (assert) => {
    assert.strictEqual(degrees(180), Math.PI);
    assert.strictEqual(degrees(0), 0);
    assert.ok(Math.abs(degrees(90) - Math.PI / 2) < 1e-12);
  });
});
```

Open `tests.html`: **289 passing tests**, 18 of them new.

## Step 2: Things to hold (`props.js`)

Four props, made in code from simple shapes, in a table (`PROPS`) that the panel and the tests both read. Each is made at its real size in **metres**, with its origin where it would be held:

| Prop | Shape | Origin |
|------|-------|--------|
| **Stick** | a cylinder, 1 m long | at one end, pointing along +y, so the hand holds the end |
| **Pointer** | a cone, 30 cm long | at its base, pointing along +y, so you can *see* which way y is |
| **Cube** | a box, 10 cm | at its middle |
| **Plate** | a box, 30 x 40 cm, with a small knob on one face | at its middle: a shield, whose knob shows which side is which |

Where a prop's origin is matters: it is the point that sits at the socket. The tests check each size and each origin.

Each prop makes its **own materials**, so that one can be thrown away without hurting another (Step 3 does that, and a test counts the materials to make sure none are left behind). The shapes cannot be picked with the pointer, so a click on a prop in the hand still chooses the joint under it.

Create `js/props.js`:

```js
// Some things to put in a socket. Each is made in code from simple shapes, so that the lab has no files to load for this step, and each is made at a size in
// **metres**, with its own origin placed where it would be held: a stick has its end at the origin (so the hand holds the end of it), and a cube is around its
// middle. The pointer is a cone that points along +y, to show which way a socket's y axis goes. The list is a table, read by the panel and by the tests.
// See ../tests/props.tests.js.

// Makes a coloured shape that is lit like the rest of the scene.
function propMaterial(scene, name, color) {
  const material = new BABYLON.StandardMaterial(name, scene);
  material.diffuseColor = color;
  material.specularColor = new BABYLON.Color3(0.25, 0.25, 0.25);
  return material;
}

const PROPS = [
  {
    id: "stick",
    label: "Stick (1 m, held by its end)",
    build(scene) {
      const stick = BABYLON.MeshBuilder.CreateCylinder("prop-stick-shaft", { height: 1, diameter: 0.04, tessellation: 12 }, scene);
      stick.position.y = 0.5; // its end is at the origin and it points along +y
      stick.material = propMaterial(scene, "prop-stick-material", new BABYLON.Color3(0.6, 0.38, 0.18));
      return [stick];
    },
  },
  {
    id: "pointer",
    label: "Pointer (a cone along +y)",
    build(scene) {
      const cone = BABYLON.MeshBuilder.CreateCylinder("prop-pointer-cone", { height: 0.3, diameterTop: 0, diameterBottom: 0.08, tessellation: 16 }, scene);
      cone.position.y = 0.15; // its base is at the origin and its tip points along +y
      cone.material = propMaterial(scene, "prop-pointer-material", new BABYLON.Color3(0.9, 0.3, 0.25));
      return [cone];
    },
  },
  {
    id: "cube",
    label: "Cube (10 cm)",
    build(scene) {
      const cube = BABYLON.MeshBuilder.CreateBox("prop-cube-box", { size: 0.1 }, scene);
      cube.material = propMaterial(scene, "prop-cube-material", new BABYLON.Color3(0.3, 0.7, 0.95));
      return [cube];
    },
  },
  {
    id: "plate",
    label: "Plate (30 x 40 cm, a shield)",
    build(scene) {
      const plate = BABYLON.MeshBuilder.CreateBox("prop-plate-box", { width: 0.3, height: 0.4, depth: 0.03 }, scene);
      plate.material = propMaterial(scene, "prop-plate-material", new BABYLON.Color3(0.65, 0.65, 0.7));
      // A small knob on one face, so that it can be seen which side is which and whether it has been mirrored.
      const knob = BABYLON.MeshBuilder.CreateSphere("prop-plate-knob", { diameter: 0.06 }, scene);
      knob.parent = plate;
      knob.position.z = -0.03;
      knob.material = propMaterial(scene, "prop-plate-knob-material", new BABYLON.Color3(0.95, 0.75, 0.2));
      return [plate];
    },
  },
];

// The prop with an id, or null.
function findProp(id) {
  return PROPS.find((prop) => prop.id === id) || null;
}

// Makes a prop and gives back the node that holds it (a transform node with the prop's meshes under it), or null for an id that is not in the table. The
// shapes cannot be picked with the pointer, so that a click on one chooses a bone (the joint behind it) as it would without it.
function buildProp(id, scene) {
  const prop = findProp(id);
  if (!prop) return null;
  const root = new BABYLON.TransformNode(`prop-${id}`, scene);
  for (const mesh of prop.build(scene)) mesh.parent = root;
  root.getChildMeshes().forEach((mesh) => (mesh.isPickable = false));
  return root;
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { propMaterial, PROPS, findProp, buildProp };
} else {
  Object.assign(window, { propMaterial, PROPS, findProp, buildProp });
}
```

Then `tests/props.tests.js`:

```js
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
```

Open `tests.html`: **298 passing tests**, 9 of them new.

## Step 3: Attaching (`attach.js`)

A prop in a socket is **three objects, one inside the next**:

```
bone's transform node   the invisible object a bone follows; it moves with every clip
  socket                fixed to the bone; its scale undoes the bone's size and mirror
    holder              the offset: where, how turned and how big
      prop              the shapes
```

**Parents carry their children.** When a clip moves the hand, the hand's node moves; the socket is its child, so it goes too; the holder and prop go with it. Nothing in the code follows the hand: *that is all that attaching is*. (A test plays a punch and checks that the prop is still at the joint, and that the joint has moved.)

`describeSpace` is the function that finds out what space a bone is in: its world scale, its determinant, whether that makes it a mirror, and the scale a socket therefore needs. It is what the panel's readout shows, and what `attach` uses to build the socket.

`SocketRig` is the class that holds a model's attachments: `attach(bone, prop)` builds the three objects (and answers an id, or `null` if the bone has no node, the prop is not in the table, or there are already too many), `setOffset` and `resetOffset` change the holder, `setProp` swaps the prop for another (keeping the offset and throwing away the old shapes *and their materials*), `remove` takes a whole socket away, and `setAxes` shows or hides the red, green and blue lines at each socket.

The tests are the heart of this tutorial. In the order they appear, they say: the lab's bones are in a mirror and a hundredth of the size; where the mirror and the hundredth come from (the loader's root, and the character's root, found by climbing from the bone); a prop put straight on a bone would be mirrored and a centimetre long; **with a socket** it is a metre long, not mirrored, at the joint, and its y axis is the bone's y axis; a prop that is not mirrored has its knob on the right side; it follows a clip; and the offsets work in metres whatever the bone is scaled to.

Create `js/attach.js`:

```js
// Putting a prop on a bone. A prop in a socket is three things, one inside the next:
//
//   bone's transform node   (the invisible object that a bone follows; it moves with every animation)
//     socket                (fixed to the bone; its scale undoes the bone's, so that what is inside is in metres and not mirrored)
//       holder              (the *offset*: where, how turned and how big the prop is from the socket)
//         prop              (the shapes themselves)
//
// Parents carry their children, so nothing here has to follow the bone: when the bone moves, in a clip or a sequence, the prop goes with it, with no code
// running. That is the whole of attaching. See ../tests/attach.tests.js.

// Three lines from the socket's origin along its x (red), y (green) and z (blue) axes, so that the directions of a socket can be seen. They are drawn over the
// model, in the same later rendering group as the skeleton.
function makeSocketAxes(scene, socket) {
  const length = SOCKET_LIMITS.axesLength;
  const colors = [new BABYLON.Color4(1, 0.3, 0.3, 1), new BABYLON.Color4(0.3, 1, 0.3, 1), new BABYLON.Color4(0.4, 0.55, 1, 1)];
  const ends = [new BABYLON.Vector3(length, 0, 0), new BABYLON.Vector3(0, length, 0), new BABYLON.Vector3(0, 0, length)];
  const axes = BABYLON.MeshBuilder.CreateLineSystem(
    "socket-axes",
    { lines: ends.map((end) => [BABYLON.Vector3.Zero(), end]), colors: colors.map((color) => [color, color]) },
    scene
  );
  axes.parent = socket;
  axes.renderingGroupId = SKELETON_GROUP;
  axes.isPickable = false;
  return axes;
}

// What space a bone is in, as data: its world scale (what the model was made in, and any mirror), whether it is mirrored (a negative **determinant**: the number that
// a matrix has for how it changes volume, which is negative when it turns the world inside out), and so the scale that a socket on it needs. This is how the lab
// can tell, and how a person can: it is shown in the panel for any bone, of any model.
function describeSpace(node) {
  node.computeWorldMatrix(true);
  const scale = node.absoluteScaling;
  const determinant = node.getWorldMatrix().determinant();
  const mirrored = determinant < 0;
  return { scale: { x: scale.x, y: scale.y, z: scale.z }, determinant, mirrored, socket: compensation(scale, mirrored) };
}

// Throws away a prop and the materials it made (each prop has its own).
function disposeProp(prop) {
  prop.getChildMeshes().forEach((mesh) => {
    if (mesh.material) mesh.material.dispose();
  });
  prop.dispose();
}

class SocketRig {
  // `skeleton` and `tree` are the model's (see bones.js).
  constructor(scene, skeleton, tree) {
    this.scene = scene;
    this.skeleton = skeleton;
    this.tree = tree;
    this.items = [];
    this.nextId = 1;
    this.axesVisible = false;
  }

  get(id) {
    return this.items.find((item) => item.id === id) || null;
  }

  // What space a bone is in (see describeSpace), or null for a bone with no transform node.
  inspect(boneIndex) {
    const bone = this.skeleton.bones[boneIndex];
    const node = bone ? bone.getTransformNode() : null;
    return node ? describeSpace(node) : null;
  }

  // Puts a prop on a bone, and answers the id of the attachment, or null if it could not be done: there are too many, the bone is not there, the model's
  // bones have no transform nodes to follow, or the prop is not in the table.
  attach(boneIndex, propId) {
    if (this.items.length >= SOCKET_LIMITS.attachments.max) return null;
    const bone = this.skeleton.bones[boneIndex];
    const node = bone ? bone.getTransformNode() : null;
    if (!node || !findProp(propId)) return null;
    const id = this.nextId++;
    const scale = describeSpace(node).socket;
    const socket = new BABYLON.TransformNode(`socket-${id}`, this.scene);
    socket.parent = node;
    socket.scaling.set(scale.x, scale.y, scale.z);
    const holder = new BABYLON.TransformNode(`socket-holder-${id}`, this.scene);
    holder.parent = socket;
    const prop = buildProp(propId, this.scene);
    prop.parent = holder;
    const axes = makeSocketAxes(this.scene, socket);
    axes.setEnabled(this.axesVisible);
    const item = { id, bone: boneIndex, boneName: this.tree.nodes[boneIndex].short, propId, offset: makeOffset(), socket, holder, prop, axes };
    this.items.push(item);
    this.apply(item);
    return id;
  }

  // Puts the holder where the offset says: its position (metres, along the socket's axes), how it is turned (degrees), and its size.
  apply(item) {
    const { position, rotation, scale } = item.offset;
    item.holder.position.set(position.x, position.y, position.z);
    item.holder.rotationQuaternion = BABYLON.Quaternion.FromEulerAngles(degrees(rotation.x), degrees(rotation.y), degrees(rotation.z));
    item.holder.scaling.setAll(scale);
  }

  // Changes some of an attachment's offset (see changeOffset).
  setOffset(id, change) {
    const item = this.get(id);
    if (!item) return;
    item.offset = changeOffset(item.offset, change);
    this.apply(item);
  }

  resetOffset(id) {
    const item = this.get(id);
    if (!item) return;
    item.offset = makeOffset();
    this.apply(item);
  }

  // Swaps the prop in a socket for another, keeping the offset.
  setProp(id, propId) {
    const item = this.get(id);
    const prop = item && findProp(propId) ? buildProp(propId, this.scene) : null;
    if (!prop) return false;
    disposeProp(item.prop);
    prop.parent = item.holder;
    item.prop = prop;
    item.propId = propId;
    return true;
  }

  remove(id) {
    const item = this.get(id);
    if (!item) return;
    disposeProp(item.prop);
    if (!item.socket.isDisposed()) item.socket.dispose();
    this.items = this.items.filter((other) => other !== item);
  }

  // Shows or hides the lines that show the directions of the sockets.
  setAxes(visible) {
    this.axesVisible = !!visible;
    this.items.forEach((item) => item.axes.setEnabled(this.axesVisible));
  }

  clear() {
    [...this.items].forEach((item) => this.remove(item.id));
  }

  dispose() {
    this.clear();
  }
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { makeSocketAxes, describeSpace, disposeProp, SocketRig };
} else {
  Object.assign(window, { makeSocketAxes, describeSpace, disposeProp, SocketRig });
}
```

Then `tests/attach.tests.js`, which uses the real fire bender:

```js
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
```

Open `tests.html`: **322 passing tests**, 24 of them new.

## Step 4: The controls (`socketpanel.js`)

The panel has, from the top:

- **A choice of where and what**: a menu of bones (the *common places* the model has, found by name, and then *all bones*), a menu of props, and an *Attach* button. Choosing a bone in the bones list (or clicking a joint on the model) chooses it here too, which is what `setChosen` is for.
- **The space readout**: for the bone in the menu, its world scale, whether it is mirrored, and the socket's scale. On the fire bender this reads `0.01, -0.01, 0.01`, *yes*, and `100, 100, -100`. This is the readout that lets you check the section above for any model you open.
- **The list of what is attached**: for each, the bone's name (click it to adjust that one), a menu to swap its prop, and a button to take it away.
- **A switch for the sockets' axes**, and, for the attachment that is being adjusted, **seven sliders** (move x, y and z; turn x, y and z; size) and a reset button. The sliders reuse `makeSlider` from the Animations tutorial.

As always, every bone's name goes on the page as text and never as HTML.

Create `js/socketpanel.js`:

```js
// The sockets' controls on the page: a readout of the space that the chosen bone is in (its scale, and whether it is mirrored), a choice of where to attach and
// what, the list of what is attached, and sliders for the offset of the one that is being adjusted. Like the rest of the panel it puts text on the page with textContent
// only, because a bone's name comes from someone else's file. See ../tests/socketpanel.tests.js.

// The words of the space readout, as small functions so that they can be tested without a page.
function scaleText(scale) {
  const part = (value) => (Math.abs(value) >= 100 ? value.toFixed(0) : String(Number(value.toFixed(4))));
  return `${part(scale.x)}, ${part(scale.y)}, ${part(scale.z)}`;
}

function mirrorText(space) {
  return space.mirrored ? "yes: the socket flips z to undo it" : "no";
}

class SocketPanel {
  constructor(container) {
    this.container = container;
    this.rig = null;
    this.tree = null;
    this.chosen = -1;
    this.selected = null; // the id of the attachment whose offset is being adjusted
  }

  // Builds the controls for a model's rig.
  show(rig, tree) {
    this.rig = rig;
    this.tree = tree;
    this.selected = null;
    this.where = document.createElement("select");
    this.where.setAttribute("aria-label", "Bone to attach to");
    const presets = availablePresets(tree);
    if (presets.length > 0) {
      const group = document.createElement("optgroup");
      group.label = "Common places";
      presets.forEach(({ preset, index }) => group.append(new Option(`${preset.label} (${tree.nodes[index].short})`, String(index))));
      this.where.append(group);
    }
    const all = document.createElement("optgroup");
    all.label = "All bones";
    tree.nodes.forEach((node) => all.append(new Option(node.short, String(node.index))));
    this.where.append(all);
    this.where.addEventListener("change", () => this.showSpace());

    this.what = document.createElement("select");
    this.what.setAttribute("aria-label", "Prop to attach");
    PROPS.forEach((prop) => this.what.append(new Option(prop.label, prop.id)));
    const attach = makeButton("Attach", "transport primary", () => {
      const id = rig.attach(Number(this.where.value), this.what.value);
      if (id !== null) this.selected = id;
      this.build();
    });
    const choice = el("div", null, "adding");
    choice.append(this.where, this.what, attach);

    this.space = el("div", null, "socket-space");
    this.list = el("div", null, "attachments");
    this.editor = el("div", null, "offset-editor");
    const axes = el("label", null, "option");
    const axesBox = document.createElement("input");
    axesBox.type = "checkbox";
    axesBox.checked = rig.axesVisible;
    axesBox.addEventListener("change", () => rig.setAxes(axesBox.checked));
    axes.append(axesBox, el("span", "Show the sockets' axes (red x, green y, blue z)"));

    const body = el("div", null, "player-controls");
    body.append(choice, this.space, this.list, axes, this.editor);
    this.container.replaceChildren(makeSection("Sockets", null, body, true));
    this.showSpace();
    this.build();
  }

  // The bone that is chosen in the list of bones (-1 for none): it becomes the place to attach to.
  setChosen(index) {
    this.chosen = index;
    if (!this.rig || !this.where || index < 0) return;
    this.where.value = String(index);
    this.showSpace();
  }

  // Says what space the bone in the "where" menu is in: this is the readout that shows why a socket has to correct the scale and the mirror.
  showSpace() {
    const index = Number(this.where.value);
    const space = this.rig.inspect(index);
    if (!space) {
      this.space.replaceChildren(el("p", "This bone has nothing to attach to.", "message"));
      return;
    }
    this.space.replaceChildren(
      makeFact("Bone's world scale", scaleText(space.scale)),
      makeFact("Mirrored", mirrorText(space)),
      makeFact("Socket's scale", scaleText(space.socket))
    );
  }

  // Draws the list of what is attached, and the offset sliders of the one that is being adjusted.
  build() {
    const rig = this.rig;
    const rows = rig.items.map((item) => {
      const row = el("div", null, `attachment${item.id === this.selected ? " selected" : ""}`);
      row.dataset.id = String(item.id);
      const adjust = makeButton(item.boneName, "adjust", () => {
        this.selected = item.id;
        this.build();
      });
      const prop = document.createElement("select");
      prop.setAttribute("aria-label", `Prop on ${item.boneName}`);
      PROPS.forEach((candidate) => prop.append(new Option(candidate.label, candidate.id)));
      prop.value = item.propId;
      prop.addEventListener("change", () => {
        rig.setProp(item.id, prop.value);
        this.build();
      });
      const remove = makeButton("x", "small", () => {
        rig.remove(item.id);
        if (this.selected === item.id) this.selected = null;
        this.build();
      });
      remove.title = "Take away";
      row.append(adjust, prop, remove);
      return row;
    });
    this.list.replaceChildren(...(rows.length > 0 ? rows : [el("p", "Nothing is attached yet.", "message")]));
    this.buildEditor();
  }

  // The sliders for the offset of the attachment that is selected: three to move it, three to turn it, and one for its size.
  buildEditor() {
    const item = this.selected === null ? null : this.rig.get(this.selected);
    if (!item) {
      this.editor.replaceChildren();
      return;
    }
    const rows = [];
    for (const axis of ["x", "y", "z"]) {
      rows.push(makeSlider(OFFSET_LIMITS.position, item.offset.position[axis], (value) => `Move ${axis}: ${value.toFixed(2)} m`, (value) => this.rig.setOffset(item.id, { position: { [axis]: value } })).row);
    }
    for (const axis of ["x", "y", "z"]) {
      rows.push(makeSlider(OFFSET_LIMITS.rotation, item.offset.rotation[axis], (value) => `Turn ${axis}: ${Math.round(value)} deg`, (value) => this.rig.setOffset(item.id, { rotation: { [axis]: value } })).row);
    }
    rows.push(makeSlider(OFFSET_LIMITS.scale, item.offset.scale, (value) => `Size: x${value.toFixed(2)}`, (value) => this.rig.setOffset(item.id, { scale: value })).row);
    const reset = makeButton("Reset the offset", "transport", () => {
      this.rig.resetOffset(item.id);
      this.buildEditor();
    });
    this.editor.replaceChildren(el("h3", `Adjusting: ${item.boneName}`), ...rows, reset);
  }

  // Empties the panel (no model, or a model with no skeleton).
  clear(text) {
    this.rig = null;
    this.container.replaceChildren(el("p", text, "message"));
  }
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { scaleText, mirrorText, SocketPanel };
} else {
  Object.assign(window, { scaleText, mirrorText, SocketPanel });
}
```

Then `tests/socketpanel.tests.js`:

```js
QUnit.module("the words of the space readout", () => {
  QUnit.test("scaleText says three numbers without spare zeros, and whole ones for big numbers", (assert) => {
    assert.strictEqual(scaleText({ x: 0.01, y: -0.01, z: 0.01 }), "0.01, -0.01, 0.01");
    assert.strictEqual(scaleText({ x: 100, y: 100, z: -100 }), "100, 100, -100");
    assert.strictEqual(scaleText({ x: 1, y: 1, z: 1 }), "1, 1, 1");
  });

  QUnit.test("mirrorText says whether, and what the socket does about it", (assert) => {
    assert.ok(mirrorText({ mirrored: true }).startsWith("yes"));
    assert.strictEqual(mirrorText({ mirrored: false }), "no");
  });
});

QUnit.module("SocketPanel", (hooks) => {
  let engine, scene, container, tree, rig, holder, panel;
  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    tree = boneTree(container.skeletons[0]);
    rig = new SocketRig(scene, container.skeletons[0], tree);
    holder = document.createElement("div");
    panel = new SocketPanel(holder);
    panel.show(rig, tree);
  });
  hooks.afterEach(() => {
    rig.dispose();
    scene.dispose();
    engine.dispose();
  });

  const buttonNamed = (text) => [...holder.querySelectorAll("button")].find((button) => button.textContent === text);
  const sliders = () => holder.querySelectorAll('.offset-editor input[type="range"]');

  QUnit.test("offers the common places that the model has, then every bone", (assert) => {
    const groups = holder.querySelectorAll("optgroup");
    assert.strictEqual(groups.length, 2);
    assert.strictEqual(groups[0].querySelectorAll("option").length, SOCKET_PRESETS.length);
    assert.strictEqual(groups[1].querySelectorAll("option").length, 24);
    assert.ok(groups[0].querySelector("option").textContent.includes("Right hand (RightHand)"));
  });

  QUnit.test("offers every prop", (assert) => {
    assert.strictEqual(panel.what.querySelectorAll("option").length, PROPS.length);
  });

  QUnit.test("says the space of the bone that is chosen: its world scale and that it is mirrored, and so the socket's scale", (assert) => {
    const text = panel.space.textContent;
    assert.ok(text.includes("0.01, -0.01, 0.01"), text);
    assert.ok(text.includes("yes"), text);
    assert.ok(text.includes("100, 100, -100"), text);
  });

  QUnit.test("changing the place changes the readout", (assert) => {
    panel.where.value = String(findBone(tree, "Head"));
    panel.where.dispatchEvent(new Event("change"));
    assert.ok(panel.space.textContent.includes("Mirrored"));
  });

  QUnit.test("choosing a bone in the list of bones chooses the place", (assert) => {
    const head = findBone(tree, "Head");
    panel.setChosen(head);
    assert.strictEqual(panel.where.value, String(head));
  });

  QUnit.test("choosing nothing leaves the place as it was", (assert) => {
    const before = panel.where.value;
    panel.setChosen(-1);
    assert.strictEqual(panel.where.value, before);
  });

  QUnit.test("says that nothing is attached yet", (assert) => {
    assert.ok(holder.textContent.includes("Nothing is attached yet"));
    assert.strictEqual(sliders().length, 0);
  });

  QUnit.test("attach puts the chosen prop on the chosen bone, lists it, and opens its sliders", (assert) => {
    panel.what.value = "plate";
    buttonNamed("Attach").click();
    assert.strictEqual(rig.items.length, 1);
    assert.strictEqual(rig.items[0].propId, "plate");
    assert.strictEqual(rig.items[0].boneName, "RightHand");
    assert.strictEqual(holder.querySelectorAll(".attachment").length, 1);
    assert.strictEqual(sliders().length, 7);
    assert.ok(holder.querySelector(".offset-editor h3").textContent.includes("RightHand"));
  });

  QUnit.test("a slider changes the offset of the prop, and its words follow", (assert) => {
    buttonNamed("Attach").click();
    const slider = sliders()[1];
    slider.value = "0.2";
    slider.dispatchEvent(new Event("input"));
    assert.strictEqual(rig.items[0].offset.position.y, 0.2);
    assert.ok(slider.previousSibling.textContent.includes("0.20 m"));
  });

  QUnit.test("the sliders are, in order, move x y z, turn x y z, and size", (assert) => {
    buttonNamed("Attach").click();
    const words = [...holder.querySelectorAll(".offset-editor .slider span")].map((span) => span.textContent);
    assert.ok(words[0].startsWith("Move x") && words[2].startsWith("Move z"));
    assert.ok(words[3].startsWith("Turn x") && words[5].startsWith("Turn z"));
    assert.ok(words[6].startsWith("Size"));
  });

  QUnit.test("the reset button puts the offset back", (assert) => {
    buttonNamed("Attach").click();
    rig.setOffset(rig.items[0].id, { position: { x: 0.3 } });
    buttonNamed("Reset the offset").click();
    assert.true(isRestingOffset(rig.items[0].offset));
  });

  QUnit.test("each attachment can be chosen to adjust, and its own sliders open", (assert) => {
    buttonNamed("Attach").click();
    panel.where.value = String(findBone(tree, "Head"));
    buttonNamed("Attach").click();
    assert.strictEqual(holder.querySelectorAll(".attachment").length, 2);
    assert.ok(holder.querySelector(".offset-editor h3").textContent.includes("Head"));
    holder.querySelectorAll("button.adjust")[0].click();
    assert.ok(holder.querySelector(".offset-editor h3").textContent.includes("RightHand"));
    assert.strictEqual(holder.querySelectorAll(".attachment.selected").length, 1);
  });

  QUnit.test("the menu of an attachment swaps its prop", (assert) => {
    buttonNamed("Attach").click();
    const menu = holder.querySelector(".attachment select");
    menu.value = "cube";
    menu.dispatchEvent(new Event("change"));
    assert.strictEqual(rig.items[0].propId, "cube");
  });

  QUnit.test("the remove button takes it away, and its sliders with it", (assert) => {
    buttonNamed("Attach").click();
    holder.querySelector('button[title="Take away"]').click();
    assert.strictEqual(rig.items.length, 0);
    assert.strictEqual(sliders().length, 0);
    assert.ok(holder.textContent.includes("Nothing is attached yet"));
  });

  QUnit.test("the axes box shows and hides the sockets' axes", (assert) => {
    const box = holder.querySelector('label.option input[type="checkbox"]');
    box.checked = true;
    box.dispatchEvent(new Event("change"));
    assert.true(rig.axesVisible);
  });

  QUnit.test("a bone's name is shown as text and never as HTML", (assert) => {
    tree.nodes[1].short = "<img src=x onerror=alert(1)>";
    panel.show(rig, tree);
    assert.strictEqual(holder.querySelector("img"), null);
    assert.ok(holder.textContent.includes("<img src=x"));
  });

  QUnit.test("clear says why there is nothing to attach to, and chosen bones are then ignored", (assert) => {
    panel.clear("No skeleton here.");
    assert.strictEqual(holder.textContent, "No skeleton here.");
    panel.setChosen(3);
    assert.strictEqual(holder.textContent, "No skeleton here.");
  });
});
```

Open `tests.html`: **341 passing tests**, 19 of them new. That is all of them.

## Step 5: The page

Everything is ready, and `index.html` already has a place for the sockets (a `div` with the id `sockets`, under the bones) and lists the new scripts. Two things are left: the styles, and six small changes to `js/main.js`.

Create `css/sockets.css`:

```css
/* The sockets: what space the bone is in, the choice of where and what to attach, the list of what is attached, and the sliders of its offset. */
#sockets {
  display: grid;
  gap: 8px;
}
.socket-space {
  padding: 6px 8px;
  background: var(--bg);
  border: 1px solid var(--panel-edge);
  border-radius: 6px;
}
.attachments {
  display: grid;
  gap: 4px;
}
.attachment {
  display: grid;
  grid-template-columns: 1fr 1.4fr 24px;
  gap: 4px;
  align-items: center;
  padding: 4px;
  background: var(--bg);
  border: 1px solid var(--panel-edge);
  border-radius: 6px;
}
.attachment.selected {
  border-color: #ffd35a;
}
.attachment select,
.adding select {
  min-width: 0;
  padding: 3px 4px;
  background: var(--panel);
  color: var(--ink);
  border: 1px solid var(--panel-edge);
  border-radius: 4px;
  font: 12px var(--font);
}
button.adjust {
  padding: 4px 6px;
  text-align: left;
  background: transparent;
  color: var(--ink);
  border: 0;
  border-radius: 4px;
  font: 700 12px var(--mono);
  cursor: pointer;
}
button.adjust:hover {
  background: var(--panel);
}
.offset-editor {
  display: grid;
  gap: 4px;
}
.offset-editor h3 {
  margin: 4px 0 0;
  font-size: 13px;
  color: #ffd35a;
}
.offset-editor input[type="range"] {
  width: 100%;
  accent-color: var(--accent);
}
#sockets .player-controls > *,
.offset-editor .slider {
  min-width: 0;
}
```

Now `js/main.js`. The line numbers are for the file as you have it now; each change adds lines, so each of the later ones is further down by the time you get to it (look for the code, which is quoted).

**1. Make the panel.** Find the line that makes `sequencePanel` (line 24). Add a line after it:

```js
const socketPanel = new SocketPanel(document.getElementById("sockets"));
```

**2. Keep the rig.** Find `let sequencer = null;` (line 30, now 31) and add a line after it:

```js
let rig = null;
```

**3. A chosen bone is the place to attach to.** In `chooseBone`, find the line that tells the bones list (line 35, now 37):

```js
  bonePanel.select(index, skeletonView.positions());
```

and add a line after it:

```js
  socketPanel.setChosen(index);
```

**4. Let go of the old rig.** In `openModel`, find the line that disposes of the old sequencer (line 43, now 46):

```js
    if (sequencer) sequencer.dispose();
```

and add a line *before* it, so that the props are taken off the old model before the model is thrown away:

```js
    if (rig) rig.dispose();
```

**5. Make a rig for each model.** A little lower, in the part that draws the skeleton, find `bonePanel.show(tree);` (line 59, now 63) and add two lines after it:

```js
      rig = new SocketRig(scene, container.skeletons[0], tree);
      socketPanel.show(rig, tree);
```

**6. A model with no skeleton has nothing to attach to.** In the `else` just below, find the line that says there is no skeleton (line 62, now 68):

```js
      bonePanel.clear("This model has no skeleton: nothing in it can bend.");
```

and add two lines after it:

```js
      rig = null;
      socketPanel.clear("This model has no skeleton, so there is nothing to attach to.");
```

Open `index.html` through the web server. Scroll the panel down to **Sockets**. You should see a menu that says *Right hand (RightHand)*, a readout that says the world scale is `0.01, -0.01, 0.01` and that it is mirrored, and an *Attach* button. Try these:

1. **Press Attach.** A stick appears in the right hand, pointing along the fingers (which hang down, so it points at the floor). Choose *Idle_11* in the player: the stick stays in the hand as the character breathes. Play a *sequence*: it stays in the hand all the way through.
2. **Read the readout.** World scale `0.01, -0.01, 0.01`. Mirrored: yes. Socket's scale `100, 100, -100`. These are the numbers from the section above, found by looking.
3. **Show the sockets' axes.** A small red, green and blue cross appears at the hand. The green line (y) runs along the fingers, in the stick's direction. Do the same on the left hand and compare: its red and blue lines point differently from the right hand's. The two hands are mirror images of each other, not copies, so a prop with the same offset is not in the same place in both: you will have to turn it.
4. **Choose "Plate" and attach it to the left hand.** A grey plate with a gold knob. The knob is on one face. Switch to the right hand, attach another plate, and look at the knob: it is on the same side *of the plate* as before (the side with the negative z, in the plate's own terms). If the sockets did not undo the mirror, one of the two would have its knob on the wrong side.
5. **Use the sliders.** Move the stick along y until it is in the fist and not past it. Turn it, with the turn sliders (try each, and watch the axes), until it points forward as a staff is held. Make it twice the size, and watch its length: the stick was a metre long and is now two. This is the check on the hundredth: move one slider by 0.1 and the stick moves **ten centimetres**, not a tenth of a centimetre.
6. **Attach to the back, and the head.** *Back (Spine2)* and *Head (Head)* are in the list. Attach a plate to the back. Click a joint on the model (the elbow, say): the menu changes to that bone, and the readout says what space *it* is in. Every bone has the same: that is the loader's mirror.
7. **Swap the prop** using the menu in the attachment's row. The offset stays.
8. **Open the air bender, then the cat** (the cat is in `source_assets/model_lab/` if you have it). The common places for the cat are *Head*, *Back* and *Hips*, found by Blender-style names (`head`, `chest`, `pelvis`), and **no hands**: it has paws. Look at the readout for a cat bone: `1, -1, 1`, and *yes*. The cat is not a hundredth of anything, and it is mirrored just the same. Attach a cube to its hips.

## Troubleshooting

| Problem | Likely cause |
|---------|--------------|
| The prop is a tiny dot at the bone | There is no socket scale: the prop is inside the bone's 0.01. Check that `attach` sets `socket.scaling` from `describeSpace(node).socket` |
| The prop is there, but looks wrong (dark, or inside out, or its knob is on the wrong side) | The mirror is not undone. The socket's z scale should be negative on a mirrored bone: check `compensation`, and that `mirrored` comes from the determinant |
| The prop does not move with the hand | It is not a child of the bone's node. Check `socket.parent = node`, and `holder.parent = socket`, and `prop.parent = holder` |
| Sliders move a prop a hundred times too far (or too little) | An offset is being put on the bone's node and not on the holder inside the socket: the holder is in metres only because of the socket |
| "Attach" does nothing | `attach` answered `null`: check the console, and that the model's bones have transform nodes (`bone.getTransformNode()`) |
| Every preset is missing | The model's bones have names that are in none of the lists in `SOCKET_PRESETS`: add the names its tool uses, or choose from *All bones* |
| A test says `fakeSkeleton is not defined` | It is defined at the top of `tests/bones.tests.js`, which `tests.html` loads first |

## What you've built

A socket system: any prop on any bone, following the bone through every clip and sequence, with offsets in true metres, the right way round, and not mirrored. And a readout that shows the two facts that decide how it has to be built, the size of a bone's world and the mirror around it, with tests that check each of them where they come from.

## Next

**Weapons**: with a socket that works, a real sword is a model in it. The next tutorial makes swords, axes, a staff and a shield (in code, and from your own `.glb` files), swaps them in the same socket, and handles the difference between hands, so that a weapon fits both.
