# Tutorial: Model Lab, Slots -- A Place for Everything

<img src="../assets/images/model_lab_logo_small.webp" alt="GLB Model Lab" width="360">

The character can now **hold** things (a sword in a hand), **wear** things (a helmet, a glove) and, after this tutorial, **carry** things (a quiver on the back). Each of those was built on its own, with its own panel and its own rules, and that was right for learning them. But a game does not ask "is the helmet on?" and "what is in the main hand?" and "is anything on the back?" as three different questions. It asks one: **what is in each slot?** And "equip this" has one answer: it goes in the slot it belongs in, and the thing that was there comes out.

That is what a **slot** is: a named place where one thing can be, and the rule that only a thing that belongs there can go in. This tutorial puts everything the character has on it into slots, hides the part of the body that the armour covers, and saves a whole outfit (a **loadout**) to a file that can be loaded again, on this character or another.

You write the code; this document tells you what to write, and why.

By the end you'll have a page with a **Slots** panel where you can:

- **Equip by slot**: eight slots (head, chest, shoulders, forearms, hands, back, main hand, off hand), each with a menu that offers only what belongs in it. Choose *Helmet* and the helmet goes on; choose *Spear* for the main hand and the off hand is emptied; try a second weapon in the off hand and be told why not
- **Carry things on the back**: a backpack and a quiver, hung on the spine with the sockets of the Sockets tutorial, behind the character and not in front of it
- **See the body hidden under the armour**: the triangles of the body that the armour covers are no longer drawn, with a switch to see the difference
- **Save a loadout and load it**: a file you can open in a text editor, that can be loaded on another model, and that **can be wrong** (a typing mistake, an item from a newer version, something that is not a loadout at all) without anything going wrong: the panel says what it left out and why
- Unit tests for all of it: **619 passing tests**, 105 of them new

**What you'll learn:** how games decide where an item can go (a table of slots, and a table of items that say which slot they fit); how to put three systems behind one question; how to hide *part* of a mesh (by its triangles, and why it is triangles and not points); why a shape that covers a region must only look at that region; how to find which way is "back" for a bone; and how to read a file that came from outside, which is the first thing in this series that is not ours: **a saved file cannot be trusted**.

**Before you start:** do the [Skinning tutorial](../model_lab_skinning/TUTORIAL.md) first (or have its finished sample): this one builds on its armour, and on the weapons and sockets before it.

## Words you'll meet

| Word | What it means |
|------|---------------|
| **Slot** | A named place where one item can be: the head, the main hand. A slot holds at most one item, and only an item that belongs in it. |
| **Item** | A thing that goes in a slot: a helmet, a spear, a backpack. Each item says which slot (or slots) it fits. |
| **Equipment** | Everything that a character has on it, as one thing that answers "what is in each slot?" and "put this in that slot". |
| **Loadout** | A whole set of equipment, as data: what is in each slot. "Save the loadout" and "load the loadout" are what players call saving and loading an outfit. |
| **Triangle list** | How a mesh says which points make each triangle: three point numbers for each triangle, one after another. The points are stored once, and the list of triangles says how to join them. (Babylon.js calls it the **indices**.) |
| **Masking** | Not drawing some of a mesh. Here: dropping the triangles of the body that something else covers. |
| **Degenerate triangle** | A triangle with no area, because two or all three of its corners are the same point. The graphics card draws nothing for it. |
| **Sub-mesh** | A range of a mesh's triangle list that is drawn with one material. A mesh with two materials has two sub-meshes. |
| **Facade** | One simple front for several complicated things. `Equipment` is a facade over the weapons, the armour and the gear. |
| **JSON** | A plain-text way to write data down: `{"head": "helmet"}`. Every language can read and write it, and so can a person. |
| **Untrusted input** | Anything that comes from outside the program: a file, a web form, a message. It can be anything at all, so it is **checked** before it is used, and the program carries on if it is wrong. |
| **Version** | A number in a saved file that says which form it is in. When the form changes, a later program can tell an old file from a new one, and an old program can say "this is too new for me". |

## What was found: the body, the shell, and the back

Four things were measured on the real fire bender while this was built. Each has a test, and each is the reason for something in the code.

**1. Hiding is by triangle, and a triangle goes only when all three of its points are covered.** A mesh is not a heap of points: it is points *and* a list that says which three make each triangle. Taking a point away is not a thing you can do; you can only stop drawing the triangles that use it. The helmet covers 614 points of the head. A triangle with all three of its points under the helmet is entirely under it: **434 triangles**. If the rule were "any of its points", **553** would go: the extra 119 are triangles with one corner under the helmet and the others out in the open, which would be cut off at the rim, leaving a gap between the helmet and the head. So a triangle on the edge stays. (The tests of `maskIndices` have the rule on a body of seven points.)

**2. The helmet covers the top of the head, and the face is not under it.** The head is 1,696 points (the points that the head bone mostly moves). The helmet is a dome, the top part of a ball; it covers **614** of those. If the helmet hid the whole head, the face would vanish under a cap that does not cover it. So each shape says what *inside it* means (`ARMOUR_COVERS`), and a dome stops a tenth of its height below its middle, which is where the dome itself stops. A test says that the lowest point that the helmet covers is more than 8 cm above the lowest point of the head.

**3. A shape must look only at its own region.** The chest plate is a tube. Ask every point of the body whether it is inside the tube, and **635** say yes. Ask only the 544 points of the chest's own region and **529** say yes. The extra **106** are not chest: they are upper arms and armpits, close to the sides, and the arm bones move them **0.59** on average. If the plate hid them, then when the character raises its arm the arm would be missing a piece at the shoulder, because the hole is in the arm's triangles and the arm has moved away from the plate. A test counts them. It is the same rule as in the Skinning tutorial, where the *weights* were copied only from the region, and for the same reason.

**4. This body is one sub-mesh, and the mask does not change the list.** The body is 10,366 triangles in one range of its list (0 to 31,098). To hide a triangle, the mask does not take it out of the list: it makes it **degenerate** (all three corners the same point), so it has no area and the graphics card draws nothing. The list is the same length. That matters when a mesh has several sub-meshes, because each is a range of the list (a start and a length), and a shorter list would mean working all of them out again. Here either way would work, as the one range shows; keeping the length means it never matters. A test says that the ranges are as they were.

**What the mask is worth, honestly.** With every piece on, 2,626 of the 10,366 triangles are hidden. A degenerate triangle is still sent to the graphics card, so the saving in speed is small. What you get is that **the body does not show through**. At the normal thickness that is hard to see; at a thickness of 0.5, in the middle of the flying kick, a sliver of skin shows at the cuff of the bracer with the mask off. (Try it at the end.) It is also tidier: the body mesh here includes the character's clothes (the robe is part of it), so what is hidden under the chest plate is the robe's own chest, which nobody will see. A character made from separate parts (a head, a torso, legs, each its own mesh) can hide a whole part instead, with no triangles to work out.

**5. "Back" is the way the socket's z axis points.** The back slot hangs things on the spine, with a socket (the Sockets tutorial). A socket has its own axes, and to put a pack *behind* the character, someone has to know which of them points backward. It was found as that tutorial found a bone's axes: put something on with no offset and read the socket's three directions in the world. For the spine of this character the **x axis runs along the shoulders (-1, 0, 0), y runs up, and z runs (0, 0, -1)**, while the character faces along **+z** (`Loadout.forward()`, from the Weapons tutorial). So z is backward, and a pack's offset is **+0.16 m along z**. If it had been negative, the pack would be on the chest. A test measures it: the pack is between 10 and 30 cm behind the spine, and within 15 cm of its height.

## How slots work: one question, three answers

There are three systems already, each with what it does best:

| System | What it holds | Where it lives |
|---|---|---|
| `Loadout` (Weapons) | The main hand and the off hand: weapons, with grips, stances and the two-hands rule | one socket on a hand bone each |
| `ArmourSet` (Skinning) | Pieces of armour, each a skinned mesh | on the body's own skeleton |
| a `SocketRig` of gear (this tutorial) | What hangs on the back | one socket on the spine |

`Equipment` does not copy any of what they know. It **asks them** every time: "what is in the main hand?" is `loadout.slots.main`, and "is there a helmet on?" is `armour.isWorn("helmet")`. That matters because the other panels still work: tick a glove in the armour panel and the slots panel shows it, and the other way round, because there is only one truth and it is in the system that owns it. (The only thing `Equipment` keeps is what is on the back, because the gear has no other place to say it.)

Two tables say what goes where, and are the only place that does:

- **`SLOT_TABLE`**: the eight slots, each with a label and a **kind**: `armour` (worn on a part of the body), `gear` (hung on a bone) or `hand` (held).
- **`ITEMS`**: the things. It is **built from the tables that already exist**: the armour items (each one a *pair* of pieces: "Pauldrons" is the left and the right, because that is one thing to equip), the table of gear, and the table of weapons. A weapon fits the slots that its stance says (`STANCES` in the Weapons tutorial), so there is still one table of that.

Everything else follows from the tables. A menu is made from `itemsFor(slot)`, `refusal` says why not, and the two-hands rule is the loadout's own, which `Equipment` asks.

**One armour piece is not "gloves".** The armour panel can put on one glove. `Equipment` says a slot is full only when **every** piece of its item is on, says "part" when some are, and a `take off` takes off whatever pieces are on. A test has it.

## Where you're starting

This folder is a copy of the finished Skinning sample, plus placeholders for the new files:

```
model_lab_slots/
├── index.html, tests.html   (already list the new files, and have a place for the slots)
├── css/
│   ├── slots.css           (placeholder -- Step 6)
│   └── everything else, from the Skinning sample
├── js/
│   ├── bodymask.js         (placeholder -- Step 1)
│   ├── armour.js           (changes -- Step 1)
│   ├── gear.js             (placeholder -- Step 2)
│   ├── slots.js            (placeholder -- Step 3)
│   ├── equipment.js        (placeholder -- Step 4)
│   ├── slotpanel.js        (placeholder -- Step 5)
│   ├── main.js             (changes -- Step 6)
│   └── everything else, from the Skinning sample
└── tests/
    ├── bodymask.tests.js, gear.tests.js, slots.tests.js, equipment.tests.js, slotpanel.tests.js   (placeholders -- Steps 1 to 5)
    ├── armour.tests.js     (more tests -- Step 1)
    └── everything else, from the Skinning sample
```

Open `tests.html` before you change anything, through the web server (`npx serve` in the repo root). You should see **514 passing tests**.

## Step 1: Hiding the body under the armour (`bodymask.js`, and `armour.js`)

Two parts: the mask, which knows nothing about armour, and the armour, which now says what it covers.

**The mask** has two things in it. `maskIndices` is a plain function on plain arrays: a list of triangles and a flag for each point (hidden or not), and it gives back the list with the all-three-hidden triangles made degenerate, and how many there were. `BodyMask` is the object: it remembers the body's own triangle list (to give it back), a set of **covers** (an id, and the points that something with that id covers), and whether hiding is on. Every change (`cover`, `uncover`, `setEnabled`) works the list out again from the covers and puts it on the body with `updateIndices`. Two things can cover the same point, and it is shown again only when both are gone.

Create `js/bodymask.js`:

```js
// Hiding the body under the armour. A character in a breastplate still has a chest under it, and a chest that is under a shell is a chest nobody sees, which can still
// **poke through** the armour where the shell does not follow the body exactly (an elbow, in a bend). So it is hidden. The way to hide *part of a mesh* is to stop drawing
// the triangles of that part, which is **masking**: the mesh keeps all its points (the weights and the bones do not change), and the triangles that are covered
// are marked so that nothing is drawn for them. See ../tests/bodymask.tests.js.

// The list of triangles with the hidden ones taken out. `indices` is a mesh's list of triangles (three point numbers for each) and `hidden` says, for each point, whether it is
// hidden (1) or not (0). **A triangle is taken out only if all three of its points are hidden**: a triangle at the edge of the hidden region has a point that is not, and it
// stays, which leaves no hole at the edge. A taken-out triangle is not removed from the list but turned into a **degenerate** one (three times the same point), which has no
// area, so the graphics card draws nothing for it. The list stays the same length, so the mesh's sub-meshes (the parts of it, each with its material) stay where they were.
function maskIndices(indices, hidden) {
  const masked = Uint32Array.from(indices);
  let removed = 0;
  for (let t = 0; t < masked.length; t += 3) {
    if (hidden[masked[t]] && hidden[masked[t + 1]] && hidden[masked[t + 2]]) {
      masked[t + 1] = masked[t];
      masked[t + 2] = masked[t];
      removed++;
    }
  }
  return { indices: masked, removed };
}

class BodyMask {
  // `body` is the skinned mesh to mask.
  constructor(body) {
    this.body = body;
    this.original = Uint32Array.from(body.getIndices()); // the body's own triangles, which come back when the mask is off
    this.covers = new Map(); // id -> the points that something with that id covers
    this.enabled = true;
    this.hiddenTriangles = 0;
  }

  // Says that something covers some points of the body (`points` is a list of point numbers), and hides them.
  cover(id, points) {
    this.covers.set(id, points);
    this.refresh();
  }

  // Says that it no longer does, and shows the points again, unless something else covers them.
  uncover(id) {
    if (this.covers.delete(id)) this.refresh();
  }

  // Turns the hiding on or off (the covers are kept: they are what is hidden when it is on).
  setEnabled(enabled) {
    this.enabled = !!enabled;
    this.refresh();
  }

  // How many points of the body are covered, by anything.
  coveredCount() {
    const hidden = this.hiddenPoints();
    return hidden.reduce((sum, flag) => sum + flag, 0);
  }

  // The points that are hidden now: one flag for each point of the body.
  hiddenPoints() {
    const hidden = new Uint8Array(this.body.getTotalVertices());
    if (this.enabled) for (const points of this.covers.values()) for (const point of points) hidden[point] = 1;
    return hidden;
  }

  // Puts the body's list of triangles right for what is covered.
  refresh() {
    const { indices, removed } = maskIndices(this.original, this.hiddenPoints());
    this.body.updateIndices(indices);
    this.hiddenTriangles = removed;
  }

  // Gives the body its own triangles back.
  dispose() {
    this.covers.clear();
    this.enabled = true;
    if (!this.body.isDisposed()) this.body.updateIndices(Uint32Array.from(this.original));
    this.hiddenTriangles = 0;
  }
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { maskIndices, BodyMask };
} else {
  Object.assign(window, { maskIndices, BodyMask });
}
```

Then `tests/bodymask.tests.js`. The first group is the rule on a body that fits in your head (seven points, three triangles), the second is the real body:

```js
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
```

Open `tests.html`: **528 passing tests**, 14 of them new (the armour tests of this step come below).

**The armour** now says what it covers. `ARMOUR_COVERS` is one small rule for each shape: is this point, in the shape's own units, inside it? (A dome stops a tenth below its middle.) `coveredPoints` asks it of the points of the piece's *region*, and `buildPiece` gives back the answer with the piece, so that `ArmourSet` can hand it to its mask. Ten edits to `js/armour.js`; make them from the top of the file down, so that each line number is where the line is when you get to it.

**1. The rules, and the sum.** Find the comment that starts `// Makes one piece of armour for a body` (line 48). Add this *before* it:

```js
// Whether a point is inside each shape, for a point in the shape's own units (the shape is a unit shape: it reaches 1 from its centre along each axis, see above).
// This is what a piece `covers`: the points of the body that are under its shell, which the body does not need to draw.
const ARMOUR_COVERS = {
  dome: (u) => u[0] * u[0] + u[1] * u[1] + u[2] * u[2] <= 1 && u[1] >= -0.1, // the cap is the top 55% of the ball, so it stops a tenth below its middle: the face is not under it
  tube: (u) => u[0] * u[0] + u[2] * u[2] <= 1 && Math.abs(u[1]) <= 1,
  egg: (u) => u[0] * u[0] + u[1] * u[1] + u[2] * u[2] <= 1,
};

// The points of the body that a piece covers: of the points of its region (`group`), the ones that are inside its shape. `axes` are the shape's three directions (as
// unit vectors in the body's space), `size` how far it reaches along each, from `center`. Only the region is looked at, so that a chest plate never hides an arm that
// happens to be inside it when the character stands with its arms out.
function coveredPoints(positions, group, center, axes, size, shape) {
  const inside = ARMOUR_COVERS[shape];
  const covered = [];
  for (const point of group) {
    const d = [positions[point * 3] - center[0], positions[point * 3 + 1] - center[1], positions[point * 3 + 2] - center[2]];
    const u = axes.map((axis, i) => (d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2]) / size[i]);
    if (inside(u)) covered.push(point);
  }
  return Uint32Array.from(covered);
}
```

**2. Say that it gives back more.** The comment now starts at line 70. It is two lines, beginning `// Makes one piece of armour for a body, and gives back { mesh, stats }`. Replace the two lines with:

```js
// Makes one piece of armour for a body, and gives back { mesh, stats, covered } (`covered` is the points of the body that are under it), or null if the model cannot wear it (a bone is
// missing, or no points of the body belong to the region). `skin` is the body's skin (see readSkin), `thickness` multiplies the piece's gap from the body.
```

**3. What it covers.** In `buildPiece`, find the line that makes `x`, `y` and `z` (line 85):

```js
  const [x, y, z] = [frame.axes[1], frame.axes[0], frame.axes[2]];
```

and add a line after it. It uses the three axes in the order that the shape is turned (x, y, z) and the size that goes with them:

```js
  const covered = coveredPoints(skin.positions, group, frame.center, [x, y, z], size, piece.shape);
```

**4. Give it back.** Near the end of `buildPiece`, find `return { mesh: shape, stats };` (line 125) and replace it:

```js
  return { mesh: shape, stats, covered };
```

**5. A mask for the set.** In the constructor of `ArmourSet`, find `this.worn = new Map(); // id -> { mesh, stats }` (line 143) and replace it with these two lines:

```js
    this.worn = new Map(); // id -> { mesh, stats, covered }
    this.mask = new BodyMask(body); // hides the points of the body that the armour covers
```

**6. Cover when it goes on.** In `put`, find `this.worn.set(id, built);` (line 162) and add a line after it:

```js
    this.mask.cover(id, built.covered);
```

**7. Uncover when it comes off.** In `take`, find `this.worn.delete(id);` (line 172) and add a line after it:

```js
    this.mask.uncover(id);
```

**8. Give the body its triangles back.** In `dispose` of `ArmourSet`, find `this.takeAll();` (line 188) and add a line after it:

```js
    this.mask.dispose();
```

**9 and 10. Export the new things.** At the end of the file, there are two lists of names, one for `module.exports` (line 198) and one for `Object.assign(window, ...)` (line 200). In each, add `ARMOUR_COVERS, coveredPoints,` after `ARMOUR_SHAPES,`.

Setting thickness already takes each piece off and puts it on again (the Skinning tutorial), so the mask follows with no more code.

Now add the tests of what a piece covers, at the **end** of `tests/armour.tests.js`, after its last line. The first module is `coveredPoints` on seven points that you can follow by hand (an egg, a tube and a dome, and a shape that is turned and stretched); the second is the real body, including the tests that go with findings 2 and 3 above:

```js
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
```

Open `tests.html`: **540 passing tests**, 26 of them new.

## Step 2: Gear (`gear.js`)

Gear is what is carried and not held or worn. There are two things on the back to begin with, a backpack and a quiver. Like the weapons they are made in code from simple shapes (the `slab`, `rod` and `ball` of the Weapons tutorial), and they go in a socket on a bone with a **library** of their own (`GEAR_LIBRARY`: `has` and `build`, the same two things as the props and the weapons have, which is why the rig of the Sockets tutorial can hold them). Each is a row of a table: its id, its label, the slot it goes in, the preset of the bone it hangs on (`back` is the spine, see sockets.js), and **where it is from the bone**, which is the offset of the Sockets tutorial. For the back that is **0.16 m along z** (finding 5, above), a little lower (-0.03 m), and the pack is 0.8 of its size.

Create `js/gear.js`:

```js
// Gear: things that are carried and not held, and not worn as armour either. A backpack and a quiver hang on the **back**, which is a slot of its own. They are made in code from
// simple parts, the way the weapons are (see weaponmodels.js), and go in a socket on the spine, with the sockets of the Sockets tutorial: a rig with a library of its own.
// Each is a row in a table that says where it goes and how it is placed there. See ../tests/gear.tests.js.

// The gear. `socket` is the preset (see sockets.js) of the bone that it hangs on, and `offset` is where it is from that bone, as in sockets.js: metres along the socket's
// axes, degrees, and a size. These were found the way that the weapon grips were: by putting the gear on and looking from the side (see the test that says which way is back).
const GEAR = [
  { id: "backpack", label: "Backpack", slot: "back", socket: "back", offset: { position: { x: 0, y: -0.03, z: 0.16 }, rotation: { x: 0, y: 0, z: 0 }, scale: 0.8 } },
  { id: "quiver", label: "Quiver", slot: "back", socket: "back", offset: { position: { x: 0, y: 0, z: 0.16 }, rotation: { x: 0, y: 0, z: 20 }, scale: 1 } },
];

// The gear with an id, or null.
function findGear(id) {
  return GEAR.find((gear) => gear.id === id) || null;
}

// The shapes of the gear, in metres. Each has its own origin in the middle of itself, and its back (the side away from the body) toward +z.
const GEAR_BUILDERS = {
  backpack(scene) {
    return [
      slab(scene, "gear-backpack-body", { x: 0.3, y: 0.4, z: 0.14 }, { x: 0, y: 0, z: 0 }, LEATHER),
      slab(scene, "gear-backpack-flap", { x: 0.32, y: 0.12, z: 0.16 }, { x: 0, y: 0.15, z: 0 }, WOOD),
      slab(scene, "gear-backpack-roll", { x: 0.34, y: 0.1, z: 0.1 }, { x: 0, y: -0.25, z: 0.02 }, GOLD),
    ];
  },
  quiver(scene) {
    const arrows = [-0.03, 0, 0.03].map((x, i) => {
      const arrow = rod(scene, `gear-quiver-arrow-${i}`, 0.2, 0.42, 0.01, STEEL);
      arrow.position.x = x;
      return arrow;
    });
    return [rod(scene, "gear-quiver-tube", -0.25, 0.22, 0.1, LEATHER), ...arrows];
  },
};

// Makes a piece of gear and gives back its node, with the meshes under it, or null for an id that is not gear. Nothing about it can be picked with the pointer.
function buildGear(id, scene) {
  const build = Object.hasOwn(GEAR_BUILDERS, id) ? GEAR_BUILDERS[id] : null;
  if (!findGear(id) || !build) return null;
  const root = new BABYLON.TransformNode(`gear-${id}`, scene);
  for (const mesh of build(scene)) mesh.parent = root;
  root.getChildMeshes().forEach((mesh) => (mesh.isPickable = false));
  return root;
}

// The gear as a library that a SocketRig can build from (see attach.js): the same two things as the library of props and of weapons.
const GEAR_LIBRARY = { has: (id) => findGear(id) !== null && Object.hasOwn(GEAR_BUILDERS, id), build: buildGear };

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { GEAR, findGear, GEAR_BUILDERS, buildGear, GEAR_LIBRARY };
} else {
  Object.assign(window, { GEAR, findGear, GEAR_BUILDERS, buildGear, GEAR_LIBRARY });
}
```

Then `tests/gear.tests.js`. Each piece of gear has what it needs; the table and the builders list the same ids; it is built from meshes the pointer cannot pick, at a size a person could carry; and, as everywhere in this series, the names that every object has (`constructor`, `__proto__`) are not gear:

```js
QUnit.module("GEAR", (hooks) => {
  let engine, scene;
  hooks.beforeEach(() => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
  });
  hooks.afterEach(() => {
    scene.dispose();
    engine.dispose();
  });

  QUnit.test("each piece of gear has an id, a label, a slot that exists, a socket that is a preset, and a shape to build", (assert) => {
    const ids = new Set();
    for (const gear of GEAR) {
      assert.ok(gear.id && gear.label, gear.id);
      assert.false(ids.has(gear.id), `${gear.id} is twice`);
      ids.add(gear.id);
      assert.ok(SOCKET_PRESETS.some((preset) => preset.id === gear.socket), `${gear.id}: socket ${gear.socket}`);
      assert.strictEqual(typeof GEAR_BUILDERS[gear.id], "function", gear.id);
    }
  });

  QUnit.test("every shape that can be built is in the table", (assert) => {
    assert.deepEqual(Object.keys(GEAR_BUILDERS).sort(), GEAR.map((gear) => gear.id).sort());
  });

  QUnit.test("each offset is one that a socket takes: between the limits of an offset", (assert) => {
    for (const gear of GEAR) assert.deepEqual(makeOffset(gear.offset), makeOffset(makeOffset(gear.offset)), gear.id);
    for (const gear of GEAR) assert.ok(Math.abs(gear.offset.position.z) <= OFFSET_LIMITS.position.max, gear.id);
  });

  QUnit.test("findGear finds one by id, and nothing for any other word, including the names every object has", (assert) => {
    assert.strictEqual(findGear("backpack").id, "backpack");
    for (const word of ["nothing", "", "constructor", "toString", "__proto__"]) assert.strictEqual(findGear(word), null, word);
  });

  QUnit.test("each is built from meshes, at a size that a person could carry, that the pointer cannot pick", (assert) => {
    for (const gear of GEAR) {
      const node = buildGear(gear.id, scene);
      const meshes = node.getChildMeshes();
      assert.ok(meshes.length >= 2, gear.id);
      assert.true(meshes.every((mesh) => !mesh.isPickable), gear.id);
      const { min, max } = node.getHierarchyBoundingVectors(true);
      const size = max.subtract(min);
      assert.ok(size.x > 0.05 && size.y > 0.2 && Math.max(size.x, size.y, size.z) < 0.7, `${gear.id}: ${size.x.toFixed(2)} x ${size.y.toFixed(2)} x ${size.z.toFixed(2)} m`);
    }
  });

  QUnit.test("an id that is not gear builds nothing", (assert) => {
    for (const word of ["nothing", "constructor", "__proto__"]) assert.strictEqual(buildGear(word, scene), null, word);
  });

  QUnit.test("the library says what it has and builds it: it can be put in a SocketRig like the props and the weapons", (assert) => {
    assert.true(GEAR_LIBRARY.has("quiver"));
    assert.false(GEAR_LIBRARY.has("sword"));
    assert.false(GEAR_LIBRARY.has("toString"));
    assert.strictEqual(GEAR_LIBRARY.build("quiver", scene).name, "gear-quiver");
  });
});
```

Open `tests.html`: **547 passing tests**, 7 of them new.

## Step 3: The slots and the loadout file (`slots.js`)

No scene is in this file. It is the two tables, the rules, and the check for a loadout that came from a file.

- **`SLOT_TABLE`** and **`ITEMS`** are described above. `findSlot`, `findItem`, `itemFitsSlot` and `itemsFor` look in them. The tests check the tables against each other: no two items share an id, every armour piece belongs to exactly one item, the hand slots are the very `SLOTS` of the Weapons tutorial (*one table is not two*), and a weapon goes where its stance says.
- **`LOADOUT_FILE`** holds what a saved file is: its name (`format`), its `version`, and the longest text that is read.
- **`makeLoadoutData`** makes a loadout as plain data: `{ format, version, handedness, thickness, slots }`, with **every** slot present (`null` for empty), so that a saved file always lists them all.
- **`checkLoadout`** is the part to read slowly. It takes *anything* and answers `{ loadout, problems }`. **A saved file cannot be trusted:** a person may have changed it in a text editor, it may be from a newer version of the lab, or it may not be a loadout at all. So nothing in it is believed until it has been checked, and each check does one of two things. **If the file as a whole is wrong** (not an object, not marked as a loadout, of a version this lab does not know) the loadout is `null` and the problem says why. **If one part of it is wrong** (an unknown item, an item in a slot it does not fit, a thickness that is not a number, a slot that does not exist) that part is *left out*, with a sentence about it, and the rest is kept. One typing mistake does not lose a whole outfit.
- **`parseLoadout`** takes the text of a file: too long, or not JSON, is a problem and not a crash, and then it is `checkLoadout`'s.

Three things in it were put there for a reason that is worth knowing:

- **Names that every object has.** A file may have a slot called `__proto__`, or `constructor` (`JSON.parse` makes `__proto__` an ordinary key of the loaded data). If the lab looked slots up with `slots[name]`, those words would find things that are not slots: every object has them. The lab looks names up by **searching the table** (`findSlot`) and checks handedness with `Object.hasOwn`, so they find nothing, and a test loads a file full of them and checks that the result has only the real slots, with the right prototype.
- **Long names are cut short** in the problems (to 30 characters), because a problem is shown on the page, and a file with a name of a hundred thousand characters should not fill the page with it. (Text is put on the page with `textContent`, so it can do no more harm than that.)
- **The version.** The file says `version: 1`. If a later lab changes the form, it will write `2`, and this lab will say "this loadout is of version 2, and this lab knows up to version 1" and load nothing, which is better than loading something half-understood.

Create `js/slots.js`:

```js
// Slots. A character has a few places where something can be: a head, a chest, a pair of hands, a back, a main hand, an off hand. A **slot** is one of those places, and the
// rule of a slot is simple: *one thing in it at a time, and only a thing that belongs there*. Everything that a character has on it, whether it is held (a weapon), worn (armour) or
// carried (gear), goes in a slot, which is why "equip the helmet" and "equip the spear" can be one question and one answer. This file is the tables and the rules, as data, with no
// scene in it, and the check for a **saved loadout** that comes from a file. See ../tests/slots.tests.js.

// The slots, in a table. `kind` says what sort of thing goes in: "armour" is worn on a part of the body (the pieces of armour.js), "gear" hangs on a bone (gear.js) and
// "hand" is held in a hand (the weapons of weapons.js, in the main hand or the off hand of the Weapons tutorial).
const SLOT_TABLE = [
  { id: "head", label: "Head", kind: "armour" },
  { id: "chest", label: "Chest", kind: "armour" },
  { id: "shoulders", label: "Shoulders", kind: "armour" },
  { id: "forearms", label: "Forearms", kind: "armour" },
  { id: "hands", label: "Hands", kind: "armour" },
  { id: "back", label: "Back", kind: "gear" },
  { id: "main", label: "Main hand", kind: "hand" },
  { id: "off", label: "Off hand", kind: "hand" },
];

// The things that go in the slots that are not hands. Armour is one item for each *pair* of pieces (a pair of pauldrons is one thing to equip), and `pieces` are the rows of
// ARMOUR_PIECES that it puts on. Gear comes from the table of gear.js, and weapons from the table of weapons.js, so no list is written twice.
const ARMOUR_ITEMS = [
  { id: "helmet", label: "Helmet", slot: "head", kind: "armour", pieces: ["helmet"] },
  { id: "chestPlate", label: "Chest plate", slot: "chest", kind: "armour", pieces: ["chest"] },
  { id: "pauldrons", label: "Pauldrons", slot: "shoulders", kind: "armour", pieces: ["pauldronRight", "pauldronLeft"] },
  { id: "bracers", label: "Bracers", slot: "forearms", kind: "armour", pieces: ["bracerRight", "bracerLeft"] },
  { id: "gloves", label: "Gloves", slot: "hands", kind: "armour", pieces: ["gloveRight", "gloveLeft"] },
];
const ITEMS = [
  ...ARMOUR_ITEMS,
  ...GEAR.map((gear) => ({ id: gear.id, label: gear.label, slot: gear.slot, kind: "gear" })),
  ...WEAPONS.map((weapon) => ({ id: weapon.id, label: weapon.label, slot: null, kind: "weapon" })),
];

function findSlot(id) {
  return SLOT_TABLE.find((slot) => slot.id === id) || null;
}

// The item with an id, or null.
function findItem(id) {
  return ITEMS.find((item) => item.id === id) || null;
}

// Whether an item belongs in a slot. A weapon belongs wherever its way of being held says (see STANCES in weapons.js), and anything else in the one slot it is made for.
function itemFitsSlot(item, slotId) {
  const slot = findSlot(slotId);
  if (!item || !slot) return false;
  if (item.kind === "weapon") return slot.kind === "hand" && fitsSlot(findWeapon(item.id), slotId);
  return item.slot === slotId;
}

// The items that can go in a slot, in the order of the table.
function itemsFor(slotId) {
  return ITEMS.filter((item) => itemFitsSlot(item, slotId));
}

// The limits of a saved loadout: how long its text can be (a file that is longer is not a loadout), the name that marks it, and the version of its form. The version is
// there for the day that the form changes: a later program can tell an old file from a new one, and an old program can say that a file is too new for it.
const LOADOUT_FILE = { format: "model-lab-loadout", version: 1, maxText: 20000 };

// A loadout as data: which hand is the main one, how thick the armour is, and what is in each slot (an item's id, or null).
function makeLoadoutData(handedness, thickness, slots) {
  const filled = {};
  for (const slot of SLOT_TABLE) filled[slot.id] = slots && slots[slot.id] ? slots[slot.id] : null;
  return { format: LOADOUT_FILE.format, version: LOADOUT_FILE.version, handedness, thickness, slots: filled };
}

// Checks what a person gave us as a loadout (after it has been read from text) and answers { loadout, problems }. A file is **not trusted**: it can be anything. The check
// takes what is good, leaves what is not, and says what was wrong in sentences, so that one wrong name does not lose the rest. `loadout` is null only when the file is not
// a loadout at all (or is of a version this program does not know), and otherwise it is whole: every slot is there, null where it was empty or wrong.
function checkLoadout(data) {
  const problems = [];
  if (data === null || typeof data !== "object" || Array.isArray(data)) return { loadout: null, problems: ["This is not a loadout: it is not an object."] };
  if (data.format !== LOADOUT_FILE.format) return { loadout: null, problems: ["This is not a loadout: it does not say that it is one."] };
  if (!Number.isInteger(data.version) || data.version < 1 || data.version > LOADOUT_FILE.version) {
    return { loadout: null, problems: [`This loadout is of version ${String(data.version).slice(0, 20)}, and this lab knows up to version ${LOADOUT_FILE.version}.`] };
  }

  let handedness = "right";
  if (typeof data.handedness === "string" && Object.hasOwn(HANDEDNESS, data.handedness)) handedness = data.handedness;
  else problems.push("The main hand is not one that this lab knows, so it is the right hand.");

  let thickness = ARMOUR_LIMITS.thickness.start;
  if (typeof data.thickness === "number" && Number.isFinite(data.thickness)) thickness = clampTo(ARMOUR_LIMITS.thickness, data.thickness);
  else problems.push(`The thickness of the armour is not a number, so it is ${thickness}.`);

  const slots = {};
  const given = data.slots !== null && typeof data.slots === "object" && !Array.isArray(data.slots) ? data.slots : {};
  if (given !== data.slots) problems.push("There is no list of slots in this loadout.");
  for (const [name, value] of Object.entries(given)) {
    if (!findSlot(name)) problems.push(`There is no slot called "${name.slice(0, 30)}".`);
    else if (value !== null && typeof value !== "string") problems.push(`The ${findSlot(name).label.toLowerCase()} slot does not name an item.`);
    else if (value !== null && !findItem(value)) problems.push(`There is no item called "${value.slice(0, 30)}" (for the ${findSlot(name).label.toLowerCase()} slot).`);
    else if (value !== null && !itemFitsSlot(findItem(value), name)) problems.push(`${findItem(value).label} does not go in the ${findSlot(name).label.toLowerCase()} slot.`);
    else slots[name] = value;
  }
  return { loadout: makeLoadoutData(handedness, thickness, slots), problems };
}

// Reads a loadout from the text of a file, and checks it (see checkLoadout). Text that is too long, or is not JSON, is a problem and not a crash.
function parseLoadout(text) {
  if (typeof text !== "string" || text.length > LOADOUT_FILE.maxText) return { loadout: null, problems: ["This file is too long to be a loadout."] };
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    return { loadout: null, problems: ["This file is not JSON, so it is not a loadout."] };
  }
  return checkLoadout(data);
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { SLOT_TABLE, ARMOUR_ITEMS, ITEMS, findSlot, findItem, itemFitsSlot, itemsFor, LOADOUT_FILE, makeLoadoutData, checkLoadout, parseLoadout };
} else {
  Object.assign(window, { SLOT_TABLE, ARMOUR_ITEMS, ITEMS, findSlot, findItem, itemFitsSlot, itemsFor, LOADOUT_FILE, makeLoadoutData, checkLoadout, parseLoadout });
}
```

Then `tests/slots.tests.js`:

```js
QUnit.module("the tables of slots and items", () => {
  QUnit.test("each slot has an id, a label and a kind that is one of the three, and no two ids match", (assert) => {
    const ids = new Set();
    for (const slot of SLOT_TABLE) {
      assert.ok(slot.id && slot.label, slot.id);
      assert.ok(["armour", "gear", "hand"].includes(slot.kind), slot.id);
      assert.false(ids.has(slot.id), `${slot.id} is twice`);
      ids.add(slot.id);
    }
  });

  QUnit.test("the hand slots are the slots of the Weapons tutorial: one table is not two", (assert) => {
    assert.deepEqual(SLOT_TABLE.filter((slot) => slot.kind === "hand").map((slot) => slot.id), SLOTS);
  });

  QUnit.test("no two items have the same id, across armour, gear and weapons", (assert) => {
    const ids = ITEMS.map((item) => item.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    assert.strictEqual(ITEMS.length, ARMOUR_ITEMS.length + GEAR.length + WEAPONS.length);
  });

  QUnit.test("the armour items put on every piece in the table of armour, and each piece belongs to one item", (assert) => {
    const used = ARMOUR_ITEMS.flatMap((item) => item.pieces);
    assert.deepEqual([...used].sort(), ARMOUR_PIECES.map((piece) => piece.id).sort());
    assert.strictEqual(new Set(used).size, used.length);
    for (const item of ARMOUR_ITEMS) assert.strictEqual(findSlot(item.slot).kind, "armour", item.id);
  });

  QUnit.test("every armour slot has an item, every slot of gear has gear, and each item goes in the slot that it says", (assert) => {
    for (const slot of SLOT_TABLE.filter((candidate) => candidate.kind !== "hand")) {
      const items = itemsFor(slot.id);
      assert.ok(items.length > 0, slot.id);
      for (const item of items) assert.strictEqual(item.slot, slot.id);
    }
  });

  QUnit.test("a weapon goes where its way of being held says: the spear only in the main hand, the shield only in the off hand", (assert) => {
    const main = itemsFor("main").map((item) => item.id);
    const off = itemsFor("off").map((item) => item.id);
    assert.ok(main.includes("spear") && !off.includes("spear"));
    assert.ok(off.includes("shield") && !main.includes("shield"));
    assert.ok(main.includes("sword") && off.includes("sword"));
    for (const weapon of WEAPONS) {
      for (const slot of SLOTS) assert.strictEqual(itemsFor(slot).some((item) => item.id === weapon.id), fitsSlot(weapon, slot), `${weapon.id} in ${slot}`);
    }
  });

  QUnit.test("a weapon is in no slot that is not a hand, and armour is in no hand", (assert) => {
    assert.false(itemFitsSlot(findItem("sword"), "head"));
    assert.false(itemFitsSlot(findItem("helmet"), "main"));
    assert.false(itemFitsSlot(findItem("helmet"), "chest"));
    assert.true(itemFitsSlot(findItem("helmet"), "head"));
    assert.false(itemFitsSlot(null, "head"));
    assert.false(itemFitsSlot(findItem("helmet"), "elbow"));
  });

  QUnit.test("findSlot and findItem find one by id, and nothing for any other word, including the names every object has", (assert) => {
    assert.strictEqual(findSlot("head").label, "Head");
    assert.strictEqual(findItem("gloves").label, "Gloves");
    for (const word of ["nothing", "", "constructor", "toString", "__proto__"]) {
      assert.strictEqual(findSlot(word), null, word);
      assert.strictEqual(findItem(word), null, word);
    }
  });
});

QUnit.module("checkLoadout", () => {
  const good = () => ({
    format: "model-lab-loadout",
    version: 1,
    handedness: "left",
    thickness: 1.5,
    slots: { head: "helmet", chest: null, shoulders: "pauldrons", forearms: null, hands: "gloves", back: "quiver", main: "sword", off: "shield" },
  });
  const problemsOf = (data) => checkLoadout(data).problems;

  QUnit.test("a loadout that is right is taken whole, with no problems", (assert) => {
    const { loadout, problems } = checkLoadout(good());
    assert.deepEqual(problems, []);
    assert.deepEqual(loadout, good());
  });

  QUnit.test("makeLoadoutData has every slot, empty where it was not given, and is what checkLoadout takes", (assert) => {
    const data = makeLoadoutData("right", 1, { head: "helmet" });
    assert.deepEqual(Object.keys(data.slots), SLOT_TABLE.map((slot) => slot.id));
    assert.strictEqual(data.slots.head, "helmet");
    assert.strictEqual(data.slots.back, null);
    assert.deepEqual(checkLoadout(data).problems, []);
  });

  QUnit.test("what is not an object at all is not a loadout: nothing is taken", (assert) => {
    for (const value of [null, 7, "text", [], undefined, true]) {
      const result = checkLoadout(value);
      assert.strictEqual(result.loadout, null, String(value));
      assert.strictEqual(result.problems.length, 1, String(value));
    }
  });

  QUnit.test("an object that does not say that it is a loadout is not one", (assert) => {
    assert.strictEqual(checkLoadout({ slots: {} }).loadout, null);
    assert.strictEqual(checkLoadout({ ...good(), format: "something-else" }).loadout, null);
  });

  QUnit.test("a loadout of a version that this lab does not know is refused, and the problem names the version", (assert) => {
    for (const version of [2, 99, 0, -1, 1.5, "1", null, undefined]) {
      const result = checkLoadout({ ...good(), version });
      assert.strictEqual(result.loadout, null, String(version));
      assert.ok(result.problems[0].includes("version"), String(version));
    }
  });

  QUnit.test("a main hand that is not known is the right hand, and the problem says so", (assert) => {
    for (const handedness of ["both", 3, null, "constructor"]) {
      const { loadout, problems } = checkLoadout({ ...good(), handedness });
      assert.strictEqual(loadout.handedness, "right", String(handedness));
      assert.strictEqual(problems.length, 1, String(handedness));
    }
  });

  QUnit.test("a thickness that is a number is held between the limits, and one that is not is the start", (assert) => {
    assert.strictEqual(checkLoadout({ ...good(), thickness: 100 }).loadout.thickness, ARMOUR_LIMITS.thickness.max);
    assert.strictEqual(checkLoadout({ ...good(), thickness: -5 }).loadout.thickness, ARMOUR_LIMITS.thickness.min);
    assert.deepEqual(problemsOf({ ...good(), thickness: 100 }), []);
    for (const thickness of ["thick", NaN, Infinity, null, undefined]) {
      const { loadout, problems } = checkLoadout({ ...good(), thickness });
      assert.strictEqual(loadout.thickness, ARMOUR_LIMITS.thickness.start, String(thickness));
      assert.strictEqual(problems.length, 1, String(thickness));
    }
  });

  QUnit.test("an item that does not exist is left out, with a problem, and the rest are taken", (assert) => {
    const { loadout, problems } = checkLoadout({ ...good(), slots: { ...good().slots, head: "crown" } });
    assert.strictEqual(loadout.slots.head, null);
    assert.strictEqual(loadout.slots.main, "sword");
    assert.strictEqual(problems.length, 1);
    assert.ok(problems[0].includes("crown"));
  });

  QUnit.test("an item in a slot that it does not belong in is left out, with a problem", (assert) => {
    const { loadout, problems } = checkLoadout({ ...good(), slots: { ...good().slots, head: "sword", main: "shield" } });
    assert.strictEqual(loadout.slots.head, null);
    assert.strictEqual(loadout.slots.main, null);
    assert.strictEqual(problems.length, 2);
  });

  QUnit.test("a slot that does not exist is ignored, with a problem", (assert) => {
    const { loadout, problems } = checkLoadout({ ...good(), slots: { ...good().slots, tail: "sword" } });
    assert.strictEqual(Object.hasOwn(loadout.slots, "tail"), false);
    assert.strictEqual(problems.length, 1);
    assert.ok(problems[0].includes("tail"));
  });

  QUnit.test("something that is not the name of an item is a problem and not a crash", (assert) => {
    for (const value of [5, {}, [], true]) {
      const { loadout, problems } = checkLoadout({ ...good(), slots: { head: value } });
      assert.strictEqual(loadout.slots.head, null, JSON.stringify(value));
      assert.strictEqual(problems.length, 1, JSON.stringify(value));
    }
  });

  QUnit.test("a loadout with no list of slots (or one that is not a list) is empty, with a problem", (assert) => {
    for (const slots of [undefined, null, [], "head", 3]) {
      const { loadout, problems } = checkLoadout({ ...good(), slots });
      assert.true(Object.values(loadout.slots).every((item) => item === null), JSON.stringify(slots));
      assert.strictEqual(problems.length, 1, JSON.stringify(slots));
    }
  });

  QUnit.test("a loadout that is trying to be clever with the names that every object has does no harm", (assert) => {
    const text = '{"format":"model-lab-loadout","version":1,"handedness":"right","thickness":1,"slots":{"__proto__":"sword","constructor":"helmet","toString":"sword","head":"helmet"}}';
    const { loadout, problems } = parseLoadout(text);
    assert.strictEqual(loadout.slots.head, "helmet");
    assert.strictEqual(problems.length, 3);
    assert.strictEqual(({}).sword, undefined);
    assert.strictEqual(Object.getPrototypeOf(loadout.slots), Object.prototype);
    assert.deepEqual(Object.keys(loadout.slots), SLOT_TABLE.map((slot) => slot.id));
  });

  QUnit.test("a name that is long is cut short in the problem, so that a file cannot fill the page with it", (assert) => {
    const { problems } = checkLoadout({ ...good(), slots: { ["x".repeat(500)]: "sword" } });
    assert.ok(problems[0].length < 120, `${problems[0].length}`);
  });

  QUnit.test("the data that is given back is a new object: changing it does not change what was given", (assert) => {
    const given = good();
    const { loadout } = checkLoadout(given);
    loadout.slots.head = "changed";
    assert.strictEqual(given.slots.head, "helmet");
  });
});

QUnit.module("parseLoadout", () => {
  QUnit.test("reads the text that a loadout is saved as, and gets back what was saved", (assert) => {
    const data = makeLoadoutData("left", 2, { main: "axe", off: "shield", hands: "gloves" });
    const { loadout, problems } = parseLoadout(JSON.stringify(data, null, 2));
    assert.deepEqual(problems, []);
    assert.deepEqual(loadout, data);
  });

  QUnit.test("text that is not JSON is a problem, with no loadout, and not a crash", (assert) => {
    for (const text of ["", "hello", "{", "{'a': 1}", "<html></html>"]) {
      const result = parseLoadout(text);
      assert.strictEqual(result.loadout, null, text);
      assert.ok(result.problems[0].includes("not JSON"), text);
    }
  });

  QUnit.test("text that is too long is not read at all", (assert) => {
    const result = parseLoadout(" ".repeat(LOADOUT_FILE.maxText + 1));
    assert.strictEqual(result.loadout, null);
    assert.ok(result.problems[0].includes("too long"));
  });

  QUnit.test("something that is not text is not read either", (assert) => {
    for (const value of [null, undefined, 5, {}]) assert.strictEqual(parseLoadout(value).loadout, null, String(value));
  });

  QUnit.test("a saved loadout is far shorter than the longest that is allowed", (assert) => {
    const text = JSON.stringify(makeLoadoutData("right", 1, Object.fromEntries(SLOT_TABLE.map((slot) => [slot.id, itemsFor(slot.id)[0].id]))), null, 2);
    assert.ok(text.length < LOADOUT_FILE.maxText / 10, `${text.length}`);
  });
});
```

Open `tests.html`: **575 passing tests**, 28 of them new.

## Step 4: Equipment (`equipment.js`)

The facade. `new Equipment(loadout, armour, gear, tree)` takes the three systems and the bones, and then:

- **`itemIn(slot)`** and **`contents()`**: what is in a slot (or in all of them), asked of the system that owns it. An armour slot is full only when every piece of its item is on, and **`piecesIn`** says how many are.
- **`refusal(slot, item)`**: why not, as a sentence, or `null`. It says that the item does not go in that slot; that the model has no body that can wear armour; that it does not have the bones the item needs; that it has no back to hang it on; and, for a weapon, whatever the loadout says (both hands on the spear, no hand bone).
- **`equip(slot, item)`**: it asks `refusal`, and then puts the item in the system that owns it, in place of what was there. Answers `{ ok, reason }`, like `Loadout.equip` before it.
- **`unequip`**, **`clear`**: take away. An armour slot takes off every piece of its item, even if only some were on.
- **`save()`** and **`load(data)`**: the loadout as data, and the other way. `load` checks the data first (`checkLoadout`), then **takes everything off**, sets which hand is the main one and how thick the armour is, and equips the slots **in the order of the table**, so that the main hand comes before the off hand and a spear in the main hand finds the off hand empty. A slot that cannot be filled is not fatal: it is a problem, and the rest go on. It answers `{ ok, applied, problems }`.

Note what `load` does when the check passes but the rules do not: a file with a spear in the main hand and a sword in the off hand is *well formed*, because each is a fine item for its slot, but it cannot be done. `checkLoadout` cannot see that (it does not know the rules of the hands), and the loadout can. The test has exactly that file, and the problem is the loadout's own sentence.

Create `js/equipment.js`:

```js
// Everything that a character has on it, in one place. The Weapons tutorial gave the character a **Loadout** (what is in its hands) and the last one an **ArmourSet** (what it wears);
// gear.js adds what it carries on its back. Each of them has its own way of doing things. `Equipment` puts them behind **one question**: "put this item in this slot", with one set of rules
// (see slots.js) and one answer, { ok, reason }, and it can say what is in every slot and save it all as data. It has no buttons in it. See ../tests/equipment.tests.js.

class Equipment {
  // `loadout` is a Loadout (the hands), `armour` an ArmourSet (or null, for a model with no body that can wear armour), `gear` a SocketRig made with the library of gear (GEAR_LIBRARY),
  // and `tree` the model's bones.
  constructor(loadout, armour, gear, tree) {
    this.loadout = loadout;
    this.armour = armour;
    this.gear = gear;
    this.tree = tree;
    this.carried = null; // what is hanging on the back: { itemId, id } (id is the attachment's), or null
  }

  // The item that is in a slot (its id), or null. An armour slot is full when **every** piece of its item is on: one glove is not "gloves".
  itemIn(slotId) {
    const slot = findSlot(slotId);
    if (!slot) return null;
    if (slot.kind === "hand") return this.loadout.slots[slotId] ? this.loadout.slots[slotId].weaponId : null;
    if (slot.kind === "gear") return this.carried ? this.carried.itemId : null;
    const item = ARMOUR_ITEMS.find((candidate) => candidate.slot === slotId);
    return item && this.armour && item.pieces.every((piece) => this.armour.isWorn(piece)) ? item.id : null;
  }

  // How many pieces of armour are on in an armour slot, whether or not that is all of them (the panel says so when it is some).
  piecesIn(slotId) {
    const item = ARMOUR_ITEMS.find((candidate) => candidate.slot === slotId);
    return item && this.armour ? item.pieces.filter((piece) => this.armour.isWorn(piece)).length : 0;
  }

  // What is in every slot, as { slotId: itemId or null }.
  contents() {
    const all = {};
    for (const slot of SLOT_TABLE) all[slot.id] = this.itemIn(slot.id);
    return all;
  }

  // Why an item cannot go in a slot right now, as a sentence, or null if it can.
  refusal(slotId, itemId) {
    const item = findItem(itemId);
    const slot = findSlot(slotId);
    if (!item) return "There is no such item.";
    if (!slot) return "There is no such slot.";
    if (!itemFitsSlot(item, slotId)) return `${item.label} does not go in the ${slot.label.toLowerCase()} slot.`;
    if (item.kind === "armour") {
      if (!this.armour) return "This model has no body that can wear armour.";
      const available = new Set(this.armour.available().map((piece) => piece.id));
      if (!item.pieces.every((piece) => available.has(piece))) return `This model does not have the bones that the ${item.label.toLowerCase()} needs.`;
    }
    if (item.kind === "gear") {
      const preset = SOCKET_PRESETS.find((candidate) => candidate.id === findGear(itemId).socket);
      if (!preset || resolvePreset(this.tree, preset) < 0) return "This model has no back to hang it on.";
    }
    if (item.kind === "weapon") return this.loadout.refusal(slotId, itemId);
    return null;
  }

  // Puts an item in a slot, in place of what was there. Answers { ok, reason }.
  equip(slotId, itemId) {
    const reason = this.refusal(slotId, itemId);
    if (reason) return { ok: false, reason };
    const item = findItem(itemId);
    if (item.kind === "weapon") return this.loadout.equip(slotId, itemId);
    if (this.itemIn(slotId) === itemId) return { ok: true, reason: null };
    this.unequip(slotId);
    if (item.kind === "armour") {
      for (const piece of item.pieces) {
        if (this.armour.put(piece) === null) {
          this.unequip(slotId);
          return { ok: false, reason: `The ${item.label.toLowerCase()} could not be fitted: no points of the body belong to its region.` };
        }
      }
      return { ok: true, reason: null };
    }
    const gear = findGear(itemId);
    const preset = SOCKET_PRESETS.find((candidate) => candidate.id === gear.socket);
    const id = this.gear.attach(resolvePreset(this.tree, preset), itemId);
    if (id === null) return { ok: false, reason: "It could not be attached." };
    this.gear.setOffset(id, gear.offset);
    this.carried = { itemId, id };
    return { ok: true, reason: null };
  }

  // Takes what is in a slot away (all of it: for armour, every piece of the slot's item, even if only some are on).
  unequip(slotId) {
    const slot = findSlot(slotId);
    if (!slot) return;
    if (slot.kind === "hand") this.loadout.unequip(slotId);
    else if (slot.kind === "gear") {
      if (this.carried) this.gear.remove(this.carried.id);
      this.carried = null;
    } else if (this.armour) {
      ARMOUR_ITEMS.filter((item) => item.slot === slotId).forEach((item) => item.pieces.forEach((piece) => this.armour.take(piece)));
    }
  }

  // Takes everything off, and puts everything down.
  clear() {
    SLOT_TABLE.forEach((slot) => this.unequip(slot.id));
  }

  // Everything, as data that can be written to a file (see makeLoadoutData).
  save() {
    return makeLoadoutData(this.loadout.handedness, this.armour ? this.armour.thickness : ARMOUR_LIMITS.thickness.start, this.contents());
  }

  // Puts on what a loadout says (see checkLoadout, which looks at it first: it can be from anywhere), after taking everything off. Answers { ok, applied, problems }: a loadout
  // that is wrong in one place is still put on in the others, and the problems say what was left out and why. The slots are done in the order of the table, so that the main hand
  // comes before the off hand and a spear in the main hand sees the off hand empty.
  load(data) {
    const checked = checkLoadout(data);
    if (!checked.loadout) return { ok: false, applied: 0, problems: checked.problems };
    const problems = [...checked.problems];
    const wanted = checked.loadout;
    this.clear();
    this.loadout.setHandedness(wanted.handedness);
    if (this.armour) this.armour.setThickness(wanted.thickness);
    let applied = 0;
    for (const slot of SLOT_TABLE) {
      const itemId = wanted.slots[slot.id];
      if (!itemId) continue;
      const result = this.equip(slot.id, itemId);
      if (result.ok) applied++;
      else problems.push(result.reason);
    }
    return { ok: true, applied, problems };
  }

  dispose() {
    this.clear();
    this.gear.dispose();
  }
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { Equipment };
} else {
  Object.assign(window, { Equipment });
}
```

Then `tests/equipment.tests.js`. The first module is equipping, on the real body: armour items put on every piece, a weapon in the right hand, gear on the back (and **behind** the character: finding 5), a slot with something in it has it replaced, an item that does not belong is refused with a reason and nothing changes, the loadout's rules still hold, and a model with no body or with other bone names is refused what it cannot do. The second is saving and loading, including a loadout that is wrong in one place, one that is not a loadout, and one where the body ends up hidden exactly as much as when the pieces were put on one at a time:

```js
QUnit.module("Equipment, on the real fire bender", (hooks) => {
  let engine, scene, container, body, tree, loadout, armour, gear, equipment;
  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    body = container.meshes.find((mesh) => mesh.skeleton && mesh.getTotalVertices() > 100);
    tree = boneTree(container.skeletons[0]);
    loadout = new Loadout(new SocketRig(scene, container.skeletons[0], tree, WEAPON_LIBRARY), tree);
    armour = new ArmourSet(scene, body, tree);
    gear = new SocketRig(scene, container.skeletons[0], tree, GEAR_LIBRARY);
    equipment = new Equipment(loadout, armour, gear, tree);
  });
  hooks.afterEach(() => {
    equipment.dispose();
    loadout.dispose();
    armour.dispose();
    scene.dispose();
    engine.dispose();
  });

  const empty = () => Object.fromEntries(SLOT_TABLE.map((slot) => [slot.id, null]));

  QUnit.test("begins with every slot empty", (assert) => {
    assert.deepEqual(equipment.contents(), empty());
  });

  QUnit.test("an armour item puts on every piece of it, and says that it is in its slot", (assert) => {
    assert.deepEqual(equipment.equip("hands", "gloves"), { ok: true, reason: null });
    assert.true(armour.isWorn("gloveRight") && armour.isWorn("gloveLeft"));
    assert.strictEqual(equipment.itemIn("hands"), "gloves");
    assert.strictEqual(equipment.contents().hands, "gloves");
  });

  QUnit.test("a weapon goes in the loadout, in the hand that the slot is", (assert) => {
    assert.true(equipment.equip("main", "sword").ok);
    assert.strictEqual(loadout.weaponIn("main").id, "sword");
    assert.strictEqual(equipment.itemIn("main"), "sword");
  });

  QUnit.test("gear hangs on the back, in a socket of its own, and is in the back slot", (assert) => {
    assert.true(equipment.equip("back", "backpack").ok);
    assert.strictEqual(equipment.itemIn("back"), "backpack");
    assert.strictEqual(gear.items.length, 1);
    assert.strictEqual(gear.items[0].propId, "backpack");
  });

  QUnit.test("the pack is on the back, and not on the front: behind the chest, at the height of the chest", (assert) => {
    equipment.equip("back", "backpack");
    const item = gear.items[0];
    item.prop.computeWorldMatrix(true);
    const spine = container.skeletons[0].bones[item.bone].getTransformNode();
    spine.computeWorldMatrix(true);
    const forward = loadout.forward();
    const away = item.prop.getAbsolutePosition().subtract(spine.getAbsolutePosition());
    const behind = -(away.x * forward.x + away.z * forward.z);
    assert.ok(behind > 0.1 && behind < 0.3, `${behind.toFixed(3)} m behind the spine`);
    assert.ok(Math.abs(away.y) < 0.15, `${away.y.toFixed(3)} m above the spine`);
  });

  QUnit.test("putting an item in a slot that has one replaces it: one thing in a slot at a time", (assert) => {
    equipment.equip("back", "backpack");
    equipment.equip("back", "quiver");
    assert.strictEqual(equipment.itemIn("back"), "quiver");
    assert.strictEqual(gear.items.length, 1);
    equipment.equip("main", "sword");
    equipment.equip("main", "axe");
    assert.strictEqual(equipment.itemIn("main"), "axe");
    assert.strictEqual(loadout.rig.items.length, 1);
  });

  QUnit.test("putting on what is already on does not make it again", (assert) => {
    equipment.equip("chest", "chestPlate");
    const mesh = armour.worn.get("chest").mesh;
    equipment.equip("chest", "chestPlate");
    assert.strictEqual(armour.worn.get("chest").mesh, mesh);
  });

  QUnit.test("taking an item off empties its slot, and throws away what it made", (assert) => {
    const meshes = scene.meshes.length;
    const nodes = scene.transformNodes.length;
    equipment.equip("head", "helmet");
    equipment.equip("back", "backpack");
    equipment.equip("main", "spear");
    equipment.unequip("head");
    equipment.unequip("back");
    equipment.unequip("main");
    assert.deepEqual(equipment.contents(), empty());
    assert.strictEqual(scene.meshes.length, meshes);
    assert.strictEqual(scene.transformNodes.length, nodes);
  });

  QUnit.test("an item that does not belong in a slot is refused, with the reason, and nothing changes", (assert) => {
    const result = equipment.equip("head", "sword");
    assert.false(result.ok);
    assert.ok(result.reason.includes("does not go in the head slot"), result.reason);
    assert.false(equipment.equip("main", "helmet").ok);
    assert.false(equipment.equip("back", "gloves").ok);
    assert.false(equipment.equip("tail", "sword").ok);
    assert.false(equipment.equip("head", "crown").ok);
    assert.deepEqual(equipment.contents(), empty());
  });

  QUnit.test("the rules of the hands are the rules of the loadout: a spear takes both hands, and a shield needs the off hand free", (assert) => {
    equipment.equip("main", "spear");
    const refused = equipment.equip("off", "sword");
    assert.false(refused.ok);
    assert.ok(refused.reason.includes("Both hands"), refused.reason);
    equipment.unequip("main");
    assert.true(equipment.equip("off", "shield").ok);
    equipment.equip("main", "spear");
    assert.strictEqual(equipment.itemIn("off"), null, "a spear in the main hand puts the shield down");
  });

  QUnit.test("one glove is not gloves: the slot is full only when every piece of its item is on, and says how many are", (assert) => {
    armour.put("gloveRight");
    assert.strictEqual(equipment.itemIn("hands"), null);
    assert.strictEqual(equipment.piecesIn("hands"), 1);
    equipment.equip("hands", "gloves");
    assert.strictEqual(equipment.itemIn("hands"), "gloves");
    assert.strictEqual(equipment.piecesIn("hands"), 2);
  });

  QUnit.test("taking off a slot of armour takes off the pieces that were put on by hand, too", (assert) => {
    armour.put("gloveLeft");
    equipment.unequip("hands");
    assert.strictEqual(equipment.piecesIn("hands"), 0);
    assert.strictEqual(armour.worn.size, 0);
  });

  QUnit.test("armour on the body hides the body under it, through the slot, as it does through the panel of armour", (assert) => {
    equipment.equip("chest", "chestPlate");
    assert.ok(armour.mask.hiddenTriangles > 100);
    equipment.unequip("chest");
    assert.strictEqual(armour.mask.hiddenTriangles, 0);
  });

  QUnit.test("take it all off empties every slot", (assert) => {
    equipment.equip("head", "helmet");
    equipment.equip("hands", "gloves");
    equipment.equip("back", "quiver");
    equipment.equip("main", "axe");
    equipment.equip("off", "shield");
    equipment.clear();
    assert.deepEqual(equipment.contents(), empty());
    assert.strictEqual(armour.mask.hiddenTriangles, 0);
  });

  QUnit.test("a model with no body that can wear armour refuses armour and says why, and holds and carries as before", (assert) => {
    const bare = new Equipment(loadout, null, gear, tree);
    const result = bare.equip("head", "helmet");
    assert.false(result.ok);
    assert.ok(result.reason.includes("no body"), result.reason);
    assert.true(bare.equip("main", "sword").ok);
    assert.true(bare.equip("back", "backpack").ok);
    assert.strictEqual(bare.itemIn("head"), null);
    assert.strictEqual(bare.piecesIn("head"), 0);
    assert.strictEqual(bare.save().thickness, ARMOUR_LIMITS.thickness.start);
    bare.clear();
  });

  QUnit.test("a model whose bones have other names is refused what needs the bones that it lacks", (assert) => {
    const strange = boneTree(fakeSkeleton([["root", null], ["a", 0], ["b", 1]]));
    const other = new Equipment(loadout, armour, gear, strange);
    assert.ok(other.refusal("back", "backpack").includes("no back"));
    assert.strictEqual(other.refusal("main", "sword"), loadout.refusal("main", "sword"));
    const fake = { available: () => [], isWorn: () => false };
    assert.ok(new Equipment(loadout, fake, gear, tree).refusal("head", "helmet").includes("does not have the bones"));
  });
});

QUnit.module("Equipment: saving and loading, on the real fire bender", (hooks) => {
  let engine, scene, container, body, tree, loadout, armour, gear, equipment;
  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    body = container.meshes.find((mesh) => mesh.skeleton && mesh.getTotalVertices() > 100);
    tree = boneTree(container.skeletons[0]);
    loadout = new Loadout(new SocketRig(scene, container.skeletons[0], tree, WEAPON_LIBRARY), tree);
    armour = new ArmourSet(scene, body, tree);
    gear = new SocketRig(scene, container.skeletons[0], tree, GEAR_LIBRARY);
    equipment = new Equipment(loadout, armour, gear, tree);
  });
  hooks.afterEach(() => {
    equipment.dispose();
    loadout.dispose();
    armour.dispose();
    scene.dispose();
    engine.dispose();
  });

  const dressed = () => {
    equipment.equip("head", "helmet");
    equipment.equip("shoulders", "pauldrons");
    equipment.equip("hands", "gloves");
    equipment.equip("back", "quiver");
    equipment.equip("main", "sword");
    equipment.equip("off", "shield");
  };

  QUnit.test("saves what is in every slot, how thick the armour is, and which hand is the main one", (assert) => {
    dressed();
    armour.setThickness(2);
    loadout.setHandedness("left");
    const data = equipment.save();
    assert.deepEqual(data, makeLoadoutData("left", 2, { head: "helmet", shoulders: "pauldrons", hands: "gloves", back: "quiver", main: "sword", off: "shield" }));
    assert.deepEqual(checkLoadout(JSON.parse(JSON.stringify(data))).problems, []);
  });

  QUnit.test("loads what was saved: another character in the same slots, in the same hands, as thick", (assert) => {
    dressed();
    armour.setThickness(2);
    loadout.setHandedness("left");
    const saved = JSON.stringify(equipment.save());
    equipment.clear();
    loadout.setHandedness("right");
    armour.setThickness(1);
    const result = equipment.load(JSON.parse(saved));
    assert.deepEqual(result, { ok: true, applied: 6, problems: [] });
    assert.strictEqual(JSON.stringify(equipment.save()), saved);
    assert.strictEqual(loadout.sideOf("main"), "left");
    assert.strictEqual(armour.thickness, 2);
  });

  QUnit.test("loading takes off what was on first: it is the loadout, and not what was there and the loadout", (assert) => {
    equipment.equip("chest", "chestPlate");
    equipment.equip("main", "axe");
    equipment.load(makeLoadoutData("right", 1, { head: "helmet" }));
    assert.deepEqual(equipment.contents(), { ...Object.fromEntries(SLOT_TABLE.map((slot) => [slot.id, null])), head: "helmet" });
  });

  QUnit.test("the body is hidden under what was loaded, as much as when it was put on one piece at a time", (assert) => {
    dressed();
    const hidden = armour.mask.hiddenTriangles;
    const saved = equipment.save();
    equipment.clear();
    equipment.load(saved);
    assert.strictEqual(armour.mask.hiddenTriangles, hidden);
  });

  QUnit.test("a loadout that is wrong in one place is put on in the others, and the problems say what was left out", (assert) => {
    const data = makeLoadoutData("right", 1, { head: "helmet", main: "sword" });
    data.slots.chest = "crown";
    data.slots.off = "spear";
    const result = equipment.load(data);
    assert.true(result.ok);
    assert.strictEqual(result.applied, 2);
    assert.strictEqual(result.problems.length, 2);
    assert.strictEqual(equipment.itemIn("head"), "helmet");
    assert.strictEqual(equipment.itemIn("main"), "sword");
  });

  QUnit.test("a two-handed weapon and something in the off hand cannot both be loaded: the main hand has it, and the problem says so", (assert) => {
    const data = makeLoadoutData("right", 1, { main: "spear" });
    data.slots.off = "sword"; // fits the off hand on its own, so it passes the check of the file and is stopped by the rules of the hands
    const result = equipment.load(data);
    assert.strictEqual(equipment.itemIn("main"), "spear");
    assert.strictEqual(equipment.itemIn("off"), null);
    assert.strictEqual(result.applied, 1);
    assert.ok(result.problems.some((problem) => problem.includes("Both hands")), result.problems.join(" "));
  });

  QUnit.test("something that is not a loadout is refused, and the character is as it was", (assert) => {
    dressed();
    const before = JSON.stringify(equipment.save());
    for (const data of [null, "text", { format: "other" }, { ...makeLoadoutData("right", 1, {}), version: 9 }]) {
      const result = equipment.load(data);
      assert.false(result.ok);
      assert.strictEqual(result.applied, 0);
      assert.ok(result.problems.length >= 1);
    }
    assert.strictEqual(JSON.stringify(equipment.save()), before);
  });

  QUnit.test("an empty loadout takes everything off", (assert) => {
    dressed();
    equipment.load(makeLoadoutData("right", 1, {}));
    assert.deepEqual(equipment.contents(), Object.fromEntries(SLOT_TABLE.map((slot) => [slot.id, null])));
  });
});
```

Open `tests.html`: **599 passing tests**, 24 of them new.

## Step 5: The controls (`slotpanel.js`)

A menu for each slot, made from `itemsFor(slot)`, so it offers only what belongs; a switch for hiding the body under the armour (greyed on a model with no armour); how many triangles are hidden; a button to take everything off; a button to save; and a file chooser to load.

Three things to notice:

- **The panel catches up.** `refresh` runs every frame (from `main.js`), and compares what is in the slots with what it last showed; only when they differ does it set the menus. So a change in the armour panel or the weapons panel shows here at once, and a menu that a person has open is not reset on every frame. **After a change made here** (`changed`) it forgets what it last saw, so that a menu that was set to an item that was *refused* is set back to what is really in the slot. The other panels are told through the function that `show` is given.
- **Saving a file** is the one thing here that needs a browser: a link to the text, clicked by the program (`downloadFile`). It is a property of the panel (`saveFile`), so that a test can put a function there instead and read what would have been saved.
- **Loading is the untrusted input.** `loadText` reads the text, checks it, puts it on, and says what came of it: *Loaded: 2 items put on*, followed by the first four problems and "and 3 more" if there are more. A file whose size is over the limit is not even read. Everything from the file is put on the page as **text** and never as HTML: a test loads a file with a slot called `<img src=x onerror=alert(1)>` and checks that the page has no image.

Create `js/slotpanel.js`:

```js
// The slots' controls on the page: one menu for each slot (offering only what belongs in it), a switch for hiding the body under the armour, a button to take everything off, and
// two to save the loadout to a file and to load one. Like the rest of the panel it puts text on the page with textContent only. See ../tests/slotpanel.tests.js.

// The words of the readouts, as small functions so that they can be tested without a page.
function maskText(hidden, total) {
  return total > 0 && hidden > 0 ? `Hidden under the armour: ${formatCount(hidden)} of ${formatCount(total)} triangles of the body.` : "";
}

// What a person is told after a loadout was loaded: how many things were put on, and anything that was wrong (the first few, and how many more).
function loadedText(result, shown = 4) {
  if (!result.ok) return `Not loaded. ${result.problems.join(" ")}`;
  const extra = result.problems.length - shown;
  const problems = result.problems.slice(0, shown).join(" ") + (extra > 0 ? ` (and ${extra} more ${extra === 1 ? "problem" : "problems"})` : "");
  return `Loaded: ${result.applied} ${result.applied === 1 ? "item" : "items"} put on.${problems ? ` ${problems}` : ""}`;
}

// Gives a person a file to keep: the text, under a name. (The one thing in this file that needs a browser: a link to the text that is clicked by the program.)
function downloadFile(name, text) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

class SlotPanel {
  constructor(container) {
    this.container = container;
    this.equipment = null;
    this.onChange = () => {};
    this.saveFile = downloadFile; // a property so that a test can put something else there
    this.menus = {};
    this.seen = "";
  }

  // Builds the controls for a character's equipment. `onChange` is called after anything is changed *here*, so that the other panels can catch up.
  show(equipment, onChange = () => {}) {
    this.equipment = equipment;
    this.onChange = onChange;
    this.menus = {};
    this.seen = "";

    const rows = el("div", null, "gear-slots");
    for (const slot of SLOT_TABLE) {
      const row = el("div", null, "gear-slot");
      const label = el("span", slot.label, "gear-slot-label");
      const menu = document.createElement("select");
      menu.setAttribute("aria-label", `Item in the ${slot.label.toLowerCase()} slot`);
      menu.append(new Option("(nothing)", ""));
      itemsFor(slot.id).forEach((item) => menu.append(new Option(item.label, item.id)));
      menu.addEventListener("change", () => this.choose(slot.id, menu.value));
      row.append(label, menu);
      rows.append(row);
      this.menus[slot.id] = { menu, label };
    }

    this.note = el("p", null, "message error");
    this.masked = el("p", null, "message");
    this.maskBox = document.createElement("input");
    this.maskBox.type = "checkbox";
    this.maskBox.checked = equipment.armour ? equipment.armour.mask.enabled : false;
    this.maskBox.disabled = !equipment.armour;
    this.maskBox.addEventListener("change", () => {
      equipment.armour.mask.setEnabled(this.maskBox.checked);
      this.refresh();
    });
    const maskRow = el("label", null, "option");
    maskRow.append(this.maskBox, el("span", "Hide the body under the armour"));

    const clear = makeButton("Take everything off", "transport", () => {
      equipment.clear();
      this.say("");
      this.changed();
    });
    const save = makeButton("Save loadout", "transport", () => this.save());
    this.fileInput = document.createElement("input");
    this.fileInput.type = "file";
    this.fileInput.accept = ".json,application/json";
    this.fileInput.addEventListener("change", async () => {
      const file = this.fileInput.files[0];
      this.fileInput.value = "";
      if (file) this.loadText(file.size > LOADOUT_FILE.maxText ? null : await file.text());
    });
    const load = el("label", "Load loadout...", "file-button");
    load.append(this.fileInput);

    const body = el("div", null, "player-controls");
    body.append(rows, maskRow, this.masked, clear, save, load, this.note);
    this.container.replaceChildren(makeSection("Slots", null, body, true));
    this.refresh();
  }

  // Puts the item from a menu in its slot, or says why it cannot be.
  choose(slotId, itemId) {
    this.say("");
    if (itemId === "") this.equipment.unequip(slotId);
    else {
      const result = this.equipment.equip(slotId, itemId);
      if (!result.ok) this.say(result.reason);
    }
    this.changed();
  }

  // Writes the loadout to a file.
  save() {
    this.saveFile("loadout.json", JSON.stringify(this.equipment.save(), null, 2));
    this.say("");
  }

  // Puts on the loadout that some text is (the text of a file), and says what came of it. Answers the result.
  loadText(text) {
    const parsed = parseLoadout(text);
    // What was wrong in the file (checkLoadout, inside parseLoadout) is told with what was wrong in putting it on (the rules of the hands, say).
    const result = parsed.loadout ? this.equipment.load(parsed.loadout) : { ok: false, applied: 0, problems: [] };
    result.problems = [...parsed.problems, ...result.problems];
    this.say(loadedText(result), !result.ok || result.problems.length > 0);
    this.changed();
    return result;
  }

  // Says something under the controls, in the colour of a problem or (if `bad` is false) of any other message.
  say(text, bad = true) {
    this.note.textContent = text;
    this.note.className = bad ? "message error" : "message";
  }

  // After a change made here: the menus and the other panels catch up. (A menu that was set to something that was then refused has to be set back, so what the
  // panel last saw is forgotten.)
  changed() {
    this.seen = "";
    this.refresh();
    this.onChange();
  }

  // Called every frame, and after any change: the menus show what is in the slots (it can have changed in another panel), and the readout says how much of the body is hidden.
  refresh() {
    const equipment = this.equipment;
    if (!equipment || !this.masked) return;
    const contents = equipment.contents();
    const signature = JSON.stringify(contents) + SLOT_TABLE.map((slot) => equipment.piecesIn(slot.id)).join("");
    if (signature !== this.seen) {
      this.seen = signature;
      for (const slot of SLOT_TABLE) {
        const { menu, label } = this.menus[slot.id];
        menu.value = contents[slot.id] || "";
        const some = equipment.piecesIn(slot.id);
        label.textContent = slot.label + (!contents[slot.id] && some > 0 ? " (part)" : "");
      }
    }
    const mask = equipment.armour ? equipment.armour.mask : null;
    this.masked.textContent = mask && mask.enabled ? maskText(mask.hiddenTriangles, mask.original.length / 3) : "";
  }

  // Empties the panel (no model, or a model with no skeleton).
  clear(text) {
    this.equipment = null;
    this.container.replaceChildren(el("p", text, "message"));
  }
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { maskText, loadedText, downloadFile, SlotPanel };
} else {
  Object.assign(window, { maskText, loadedText, downloadFile, SlotPanel });
}
```

Then `tests/slotpanel.tests.js`:

```js
QUnit.module("the words of the slot panel", () => {
  QUnit.test("maskText says how many triangles are hidden, and nothing when the body has none", (assert) => {
    assert.strictEqual(maskText(1093, 10366), "Hidden under the armour: 1,093 of 10,366 triangles of the body.");
    assert.strictEqual(maskText(0, 0), "");
    assert.strictEqual(maskText(0, 10366), "", "nothing hidden: nothing to say");
  });

  QUnit.test("loadedText says how many things were put on, and the first few problems, and how many more there were", (assert) => {
    assert.strictEqual(loadedText({ ok: true, applied: 1, problems: [] }), "Loaded: 1 item put on.");
    assert.strictEqual(loadedText({ ok: true, applied: 3, problems: ["One."] }), "Loaded: 3 items put on. One.");
    const many = loadedText({ ok: true, applied: 0, problems: ["A.", "B.", "C.", "D.", "E.", "F."] });
    assert.ok(many.includes("A. B. C. D.") && !many.includes("E.") && many.includes("(and 2 more problems)"), many);
  });

  QUnit.test("loadedText for a loadout that was refused says that it was not loaded, and why", (assert) => {
    assert.ok(loadedText({ ok: true, applied: 0, problems: ["A.", "B.", "C.", "D.", "E."] }).includes("(and 1 more problem)"));
    assert.strictEqual(loadedText({ ok: false, applied: 0, problems: ["This is not JSON."] }), "Not loaded. This is not JSON.");
  });
});

QUnit.module("SlotPanel", (hooks) => {
  let engine, scene, container, body, tree, loadout, armour, equipment, holder, panel, saved, changes;
  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    body = container.meshes.find((mesh) => mesh.skeleton && mesh.getTotalVertices() > 100);
    tree = boneTree(container.skeletons[0]);
    loadout = new Loadout(new SocketRig(scene, container.skeletons[0], tree, WEAPON_LIBRARY), tree);
    armour = new ArmourSet(scene, body, tree);
    equipment = new Equipment(loadout, armour, new SocketRig(scene, container.skeletons[0], tree, GEAR_LIBRARY), tree);
    holder = document.createElement("div");
    panel = new SlotPanel(holder);
    saved = [];
    changes = 0;
    panel.saveFile = (name, text) => saved.push({ name, text });
    panel.show(equipment, () => changes++);
  });
  hooks.afterEach(() => {
    equipment.dispose();
    loadout.dispose();
    armour.dispose();
    scene.dispose();
    engine.dispose();
  });

  const menuOf = (id) => panel.menus[id].menu;
  const choose = (id, value) => {
    menuOf(id).value = value;
    menuOf(id).dispatchEvent(new Event("change"));
  };
  const options = (id) => [...menuOf(id).options].map((option) => option.value);

  QUnit.test("has a menu for each slot, that begins with nothing", (assert) => {
    assert.strictEqual(holder.querySelectorAll(".gear-slot select").length, SLOT_TABLE.length);
    for (const slot of SLOT_TABLE) assert.strictEqual(menuOf(slot.id).value, "", slot.id);
  });

  QUnit.test("each menu offers nothing, and what belongs in its slot, and no more", (assert) => {
    assert.deepEqual(options("head"), ["", "helmet"]);
    assert.deepEqual(options("back"), ["", "backpack", "quiver"]);
    assert.ok(options("main").includes("spear") && !options("main").includes("shield"));
    assert.ok(options("off").includes("shield") && !options("off").includes("spear"));
    for (const slot of SLOT_TABLE) assert.deepEqual(options(slot.id), ["", ...itemsFor(slot.id).map((item) => item.id)], slot.id);
  });

  QUnit.test("choosing an item puts it on, and the other panels are told", (assert) => {
    choose("head", "helmet");
    assert.strictEqual(equipment.itemIn("head"), "helmet");
    assert.strictEqual(changes, 1);
    choose("main", "sword");
    assert.strictEqual(loadout.weaponIn("main").id, "sword");
    assert.strictEqual(changes, 2);
  });

  QUnit.test("choosing nothing takes the item off", (assert) => {
    choose("back", "quiver");
    choose("back", "");
    assert.strictEqual(equipment.itemIn("back"), null);
  });

  QUnit.test("an item that is refused says why, and the menu goes back to what is in the slot", (assert) => {
    choose("main", "spear");
    choose("off", "sword");
    assert.ok(panel.note.textContent.includes("Both hands"), panel.note.textContent);
    assert.strictEqual(menuOf("off").value, "");
    assert.strictEqual(equipment.itemIn("off"), null);
  });

  QUnit.test("the note goes when something else is done", (assert) => {
    choose("main", "spear");
    choose("off", "sword");
    choose("head", "helmet");
    assert.strictEqual(panel.note.textContent, "");
  });

  QUnit.test("a change made somewhere else (the panel of armour, or of weapons) shows in the menus when the panel is refreshed", (assert) => {
    equipment.equip("chest", "chestPlate");
    loadout.equip("main", "axe");
    panel.refresh();
    assert.strictEqual(menuOf("chest").value, "chestPlate");
    assert.strictEqual(menuOf("main").value, "axe");
    equipment.clear();
    panel.refresh();
    assert.strictEqual(menuOf("chest").value, "");
  });

  QUnit.test("with only part of an item on (one glove), the slot says so, and the menu says nothing is in it", (assert) => {
    armour.put("gloveLeft");
    panel.refresh();
    assert.strictEqual(menuOf("hands").value, "");
    assert.ok(panel.menus.hands.label.textContent.includes("(part)"), panel.menus.hands.label.textContent);
    equipment.equip("hands", "gloves");
    panel.refresh();
    assert.strictEqual(panel.menus.hands.label.textContent, "Hands");
  });

  QUnit.test("says how much of the body is hidden, and says nothing when no armour is on", (assert) => {
    assert.strictEqual(panel.masked.textContent, "");
    choose("chest", "chestPlate");
    assert.ok(panel.masked.textContent.startsWith("Hidden under the armour: "), panel.masked.textContent);
  });

  QUnit.test("the hiding switch shows the whole body, and hides it again", (assert) => {
    choose("chest", "chestPlate");
    panel.maskBox.checked = false;
    panel.maskBox.dispatchEvent(new Event("change"));
    assert.false(armour.mask.enabled);
    assert.strictEqual(armour.mask.hiddenTriangles, 0);
    assert.strictEqual(panel.masked.textContent, "");
    panel.maskBox.checked = true;
    panel.maskBox.dispatchEvent(new Event("change"));
    assert.true(armour.mask.hiddenTriangles > 100);
  });

  QUnit.test("take everything off empties the slots", (assert) => {
    choose("head", "helmet");
    choose("main", "sword");
    [...holder.querySelectorAll("button")].find((button) => button.textContent === "Take everything off").click();
    assert.strictEqual(menuOf("head").value, "");
    assert.strictEqual(menuOf("main").value, "");
    assert.strictEqual(changes, 3);
  });

  QUnit.test("save gives a file called loadout.json, with the loadout in it as text that a loadout can be read from again", (assert) => {
    choose("head", "helmet");
    choose("back", "quiver");
    [...holder.querySelectorAll("button")].find((button) => button.textContent === "Save loadout").click();
    assert.strictEqual(saved.length, 1);
    assert.strictEqual(saved[0].name, "loadout.json");
    const read = parseLoadout(saved[0].text);
    assert.deepEqual(read.problems, []);
    assert.strictEqual(read.loadout.slots.head, "helmet");
    assert.strictEqual(read.loadout.slots.back, "quiver");
  });

  QUnit.test("loading text puts on the loadout that it is, and says what came of it", (assert) => {
    const result = panel.loadText(JSON.stringify(makeLoadoutData("right", 1, { head: "helmet", main: "axe" })));
    assert.deepEqual(result, { ok: true, applied: 2, problems: [] });
    assert.strictEqual(menuOf("head").value, "helmet");
    assert.strictEqual(menuOf("main").value, "axe");
    assert.strictEqual(panel.note.textContent, "Loaded: 2 items put on.");
    assert.strictEqual(changes, 1);
  });

  QUnit.test("loading what is not a loadout says so, and nothing that was on is taken off", (assert) => {
    choose("head", "helmet");
    const result = panel.loadText("this is not a loadout");
    assert.false(result.ok);
    assert.ok(panel.note.textContent.startsWith("Not loaded."), panel.note.textContent);
    assert.strictEqual(menuOf("head").value, "helmet");
  });

  QUnit.test("what a file says is shown as text and never as HTML", (assert) => {
    const text = JSON.stringify({ ...makeLoadoutData("right", 1, {}), slots: { "<img src=x onerror=alert(1)>": "sword" } });
    panel.loadText(text);
    assert.strictEqual(holder.querySelector("img"), null);
    assert.ok(panel.note.textContent.includes("<img src=x"), panel.note.textContent);
  });

  QUnit.test("a model with no armour has the hiding switch off and greyed, and the other slots work", (assert) => {
    const bare = new Equipment(loadout, null, new SocketRig(scene, container.skeletons[0], tree, GEAR_LIBRARY), tree);
    const other = new SlotPanel(document.createElement("div"));
    other.show(bare);
    assert.true(other.maskBox.disabled);
    other.menus.main.menu.value = "sword";
    other.menus.main.menu.dispatchEvent(new Event("change"));
    assert.strictEqual(bare.itemIn("main"), "sword");
    assert.strictEqual(other.masked.textContent, "");
    bare.dispose();
  });

  QUnit.test("clear says why there is nothing to put on, and the panel can be refreshed after it", (assert) => {
    panel.clear("No skeleton here.");
    assert.strictEqual(holder.textContent, "No skeleton here.");
    panel.refresh();
    assert.strictEqual(holder.textContent, "No skeleton here.");
  });
});
```

Open `tests.html`: **619 passing tests**, 20 of them new. That is all of them.

## Step 6: The page

Everything is ready, and `index.html` already has a place for the slots (a `div` with the id `slots`, under the armour) and lists the new scripts. Two things are left: the styles, and six small changes to `js/main.js`.

Create `css/slots.css`:

```css
/* The slots: a menu for each slot, the switch for hiding the body under the armour, and the buttons to save and load. */
#slots {
  display: grid;
  gap: 8px;
}
#slots select {
  min-width: 0;
  padding: 4px 6px;
  background: var(--bg);
  color: var(--ink);
  border: 1px solid var(--panel-edge);
  border-radius: 6px;
  font: 13px var(--font);
}
.gear-slots {
  display: grid;
  gap: 6px;
}
.gear-slot {
  display: grid;
  grid-template-columns: 96px 1fr;
  gap: 6px;
  align-items: center;
}
.gear-slot-label {
  color: var(--ink-dim);
  font-size: 12px;
}
#slots .message:empty {
  display: none;
}
#slots .player-controls > * {
  min-width: 0;
}
#slots .file-button {
  padding: 6px 10px;
  background: var(--bg);
  color: var(--ink);
  border: 1px solid var(--panel-edge);
  border-radius: 6px;
  font-size: 13px;
  text-align: center;
  cursor: pointer;
}
#slots .file-button:hover {
  border-color: var(--accent);
}
#slots input[type="file"] {
  display: none;
}
```

Now `js/main.js`. Make the changes from the top of the file down, so that each line number is where the line is when you get to it (the code is quoted, in case you are off by one).

**1. Make the panel.** Find the line that makes `armourPanel` (line 28). Add a line after it:

```js
const slotPanel = new SlotPanel(document.getElementById("slots"));
```

**2. Keep the equipment.** Find `let heatMap = null;` (line 38) and add a line after it:

```js
let equipment = null;
```

**3. Let go of the old model's equipment.** In `openModel`, find `if (loadout) loadout.dispose();` (line 55) and add a line *before* it:

```js
    if (equipment) equipment.dispose();
```

**4. Equipment for each model.** The armour `if` and `else` that you added last time end with `armourPanel.clear("This model has no body that is skinned in a way this lab can read, so it cannot wear armour.");` (line 90) and a closing brace on the line after it. Add this after that brace (still inside the `if (container.skeletons.length > 0)`). It makes the equipment from the three systems and a rig of its own for the gear, and when the slots change, the panel of armour and the panel of weapons are told, so that their checkboxes and menus agree:

```js
      equipment = new Equipment(loadout, armourSet, new SocketRig(scene, container.skeletons[0], tree, GEAR_LIBRARY), tree);
      slotPanel.show(equipment, () => {
        if (armourSet) armourPanel.showFits();
        weaponPanel.sync();
      });
```

**5. A model with no skeleton has no slots.** In the `else` below, find the line `armourPanel.clear("This model has no skeleton, so it cannot wear armour.");` (line 106) and add two lines after it:

```js
      equipment = null;
      slotPanel.clear("This model has no skeleton, so it has no slots.");
```

**6. Keep the panel up to date.** In the function that runs every frame, find `weaponPanel.refresh();` (line 173) and add a line after it:

```js
  slotPanel.refresh();
```

Open `index.html` through the web server. Scroll the panel down to **Slots**. Try these:

1. **Choose *Helmet* for the Head.** It goes on. Look at the **Armour and weights** panel above it: the *Helmet* box has ticked itself. Two panels, one truth. Under the slots, **Hidden under the armour: ... of 10,366 triangles of the body** appears.
2. **Dress for a fight**: Chest plate, Pauldrons, Bracers, Gloves. With all eight pieces on, **2,626** of the body's triangles are hidden. Play *Flying_Fist_Kick* and look all round: no holes at the rims of the plates, which is the all-three rule at work.
3. **Choose *Spear* for the Main hand**, and then *Sword* for the Off hand. The sword is refused ("Both hands are on the spear: put it down first.") and the menu goes back to *(nothing)*. Now choose *Sword* for the main hand instead: the spear is replaced, and the off hand is free again.
4. **Choose *Quiver* for the Back.** Rotate the camera: it hangs behind the shoulder, with the arrows' ends showing. Choose *Backpack* and the quiver is replaced. Play *Running*: they follow the spine.
5. **Switch the hiding off and on** ("Hide the body under the armour"), after choosing a thickness of **0.5** in the armour panel and the *Flying_Fist_Kick* at about the middle: with the mask off, a sliver of skin shows at the cuff of the bracer. With it on, it does not. It is a small difference, and finding 4 says why.
6. **Save the loadout.** A file `loadout.json` is downloaded. Open it in a text editor: it is the whole outfit, in words. Change `"head": "helmet"` to `"head": "crown"`, and `"handedness"` to `"both"`, save it, and **Load loadout...** it. The panel says what it did: *Loaded: ... items put on*, and a sentence for each thing that was wrong. Everything else was put on.
7. **Take everything off**, open the **air bender** from the list of samples, and load the original file: the same outfit, on another character. (The three characters have the same bones, so it fits.) Then load a file that is not a loadout at all (any text file): *Not loaded.* and the reason, and the character is as it was.
8. **Open the cat** if you have it: every armour slot says that the model does not have the bones, and the hands say that there is no hand bone to hold with. The slots work for any model, and say what they cannot do.

## Troubleshooting

| Problem | Likely cause |
|---|---|
| `BodyMask is not defined` | `js/bodymask.js` is still the placeholder (it is listed in `index.html` and `tests.html` already) |
| The body is not hidden under the armour, and the count says 0 | Edits 5 to 7 of Step 1 are missing: `ArmourSet` needs a `mask` and has to `cover` on `put` and `uncover` on `take` |
| `built.covered` is undefined | Edit 4 of Step 1: `buildPiece` has to give `covered` back |
| Holes in the body at the rims of the armour | The rule has become "any" and not "all": a triangle is hidden only if all three points are hidden (`maskIndices`) |
| The face is gone under the helmet | The dome's rule in `ARMOUR_COVERS` has lost `&& u[1] >= -0.1`: it covers everything in the ball |
| An arm has a hole in it when it is raised | `coveredPoints` was given every point of the body and not just the region (`group`) |
| The pack is on the chest | The offset's z is negative: `+0.16` is behind (finding 5) |
| `GEAR is not defined` in `slots.js` | `js/gear.js` has to be listed before `js/slots.js` in `index.html` and `tests.html` (it is) |
| A menu says one thing and the panel of armour another | `main.js` edit 6 is missing (`slotPanel.refresh()` each frame) or edit 4's callback is |
| A refused item stays in the menu | `changed` has to set `this.seen = ""` before it refreshes, so that the menu is set again |
| Loading a file does nothing | The file's `format` is not `model-lab-loadout`, or its `version` is not 1: the panel says so in red |
| `fakeSkeleton is not defined` | It is defined at the top of `tests/bones.tests.js`, which `tests.html` loads first |

## What you've built

A character with **slots**: eight places that take only what belongs in them, one question and one answer in front of three systems, the body hidden under what covers it (by triangles, only where all three corners are covered, only from the piece's own region), things carried on the back, and an outfit that is saved to a file and loaded from one **without trusting it**. The tests prove each fact it depends on: the rule of the edge, the face under the helmet, the arm inside the plate, the pack behind the spine, and a file full of `__proto__`.

## Next

**Materials**: the armour is a flat colour and the characters have the colours they were made with. The next tutorial changes colours: team tints, swapping a texture, hiding parts of a model by material, and keeping a **palette** as data so that a loadout can say what colour it is.
