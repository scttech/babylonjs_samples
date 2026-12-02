# Tutorial: Model Lab, Skinning -- Armour That Bends

<img src="../assets/images/model_lab_logo_small.webp" alt="GLB Model Lab" width="360">

A sword follows one bone and keeps its shape. A **breastplate** cannot: when the character twists, the plate has to twist with it, and when it raises its arm, the **pauldron** on the shoulder has to go up and stay on the shoulder. Anything that is worn, and not held, has to **bend with the body**. That is what **skinning** is, and this tutorial is about it: how the character's own body is bound to its skeleton (and a way to *see* that binding), and how to make pieces of armour that share the same skeleton and bend exactly as the body does.

It is also where the open hands get their **glove**. The Weapons tutorial explained that these characters have open hands and no finger bones to close them, and listed what games do about it. One of the ways was to *swap the hand*: cover it with a fist-shaped piece of armour. This tutorial builds that piece.

You write the code; this document tells you what to write, and why.

By the end you'll have a page where you can:

- **Put on armour**: a helmet, a chest plate, two pauldrons (shoulders), two bracers (forearms) and two gloves, each with a checkbox. They are made in code, from simple shapes, **fitted to the body** by measuring the part of the body that each covers
- **Watch it bend**: play any clip or sequence from the earlier tutorials, and the armour moves with the body, with no code running to make it. A glove stays on a hand through a punch
- **See the weights**: choose a bone (click a joint, or a name in the list) and tick *Show how this bone pulls on the body*: the body is painted blue where the bone has no pull and red where it has all of it, fading across the joints
- **Change how thick the armour is**, and read **how well each piece fits** (how far, on average and at worst, it is from the body)
- Unit tests for all of it: **514 passing tests**, 75 of them new, including one that proves the armour bends: between two moments of a punch the hand moves about 54 cm, and the glove goes with it to within 2 cm

**What you'll learn:** how a mesh is bound to a skeleton (the bones that pull on each point, and how much), what the numbers in a real character's body say (and three surprises in them), how to bind *new* geometry to a skeleton it was not made for by copying the weights of the nearest points of the body, how to find a region of a body from its weights, how to fit a shape to a cloud of points with no measuring, how to draw weights as a heat map, and how to test something that the graphics card does, by doing the same sum on the processor.

**Before you start:** do the [Weapons tutorial](../model_lab_weapons/TUTORIAL.md) first (or have its finished sample): this one builds on it. (The [Skeleton tutorial](../model_lab_skeleton/TUTORIAL.md) matters most: it is where the bones were first drawn.)

## Words you'll meet

| Word | What it means |
|------|---------------|
| **Skinning** | Binding a mesh to a skeleton so that the mesh moves when the bones do. A mesh that has been bound is a **skinned mesh**. |
| **Influence** | One bone that pulls on one point of a mesh. Each point of the lab's characters has up to **four**. |
| **Weight** | How strongly an influence pulls, from 0 to 1. The weights of a point add up to 1. A point on the middle of the forearm has weight 1 on the forearm bone; a point on the elbow has 0.5 on the forearm and 0.5 on the upper arm, so it moves *half as far* as the forearm does, which is what makes an elbow bend smoothly and not break. |
| **Bind pose** | The pose the body was in when the weights were made. The points of a skinned mesh are stored as they are in the bind pose, and the bones' movements *from* it are what move them. |
| **Inverse bind matrix** | For each bone, the transform that undoes where the bone was in the bind pose, so that a point can be said to be "this far from the bone" before the bone moves it. It is stored with the skeleton. |
| **Vertex group** | A set of points of a mesh. Here, the points that some bones mostly move: "the points that the head bone moves". |
| **Weight transfer** | Giving new points the weights of existing ones. Here: each point of an armour piece copies the bones and weights of **the nearest point of the body**. |
| **Heat map** | A picture where a number is shown as a colour. Here, blue for no pull and red for all of it. |
| **Shell** | A thin piece of geometry that stands a little away from another and follows its shape: armour is a shell over the body. |
| **Principal axis** | The direction along which a cloud of points is most spread out: the long way of it. For a forearm's points it is along the forearm. It is found with a standard method (the **eigenvectors** of the points' *covariance*); this tutorial has the code, and the idea is only "which way is it longest?". |
| **Normal** | The direction that a surface faces at a point. It is what lighting uses, and it has to be worked out again when a shape has been stretched unevenly. |
| **CPU skinning** and **GPU skinning** | Doing the skinning sum on the computer's processor, or (as Babylon.js does by default, and far faster) on the graphics card. A test cannot read what the graphics card does, so it does the same sum on the processor. |

## How a body is skinned: what was found

Before anything is built, here are the facts about the fire bender's real body, found by reading its numbers. The tests of Step 2 check every one of them.

**The body is one mesh with 16,428 points, and every point has up to four influences.** Of those points, 1,200 have one bone, 7,129 have two, 3,535 have three and 4,564 have four. **The weights of every point add up to 1** (a test checks all 16,428). The bones that are named are the skeleton's twenty-four, and no others. The bones that pull on the most points are the upper legs, the head and the shoulders, which is where you would expect a character to bend the most.

**Surprise 1: the points are in metres, and the bones are in centimetres.** The body's points run from 0 (the floor) to 1.8 (the top of the head). But the Skeleton tutorial found the bones in centimetres (the hips at 103), and the character's root is scaled by 0.01. So where does the hundred go? Into the **inverse bind matrices**: the hips' says `-103.4` where a bone in metres would say `-1.03`. A point in metres, pulled through the inverse bind matrix (which carries the hundred) and the bones, comes out in centimetres, and the root's 0.01 brings it back to metres in the scene. The consequence for this tutorial is a happy one: **armour built in the body's own points is in metres, with no conversion**. A gap of 2 cm is `0.02`.

**Surprise 2: it is in the mirror, too.** The points of the *right* hand have an **x of about -0.5**: negative. The mirror that every loaded model is in (the Sockets tutorial) is in the body's points as well. It does not matter for armour, because armour is fitted to the body's own points, wherever they are. It would matter if you tried to measure things in the world and place them on the points.

**Surprise 3: the box that Babylon.js keeps for the body is not where the body is.** Asked for the body's bounding box, Babylon.js says 0 to **180** tall (centimetres: the skinned size), but the points themselves are 0 to **1.8**. A skinned mesh's box is worked out once, and the bones then move the points to somewhere else. The danger is that the program decides a mesh is off the screen when it is not, and does not draw it (**culling**). The body's box happens to be the skinned size; a piece of armour that we make has the *unskinned* box of its own small points, so each piece is told `alwaysSelectAsActiveMesh = true`: *never leave me out*. The test names it.

## Seeing the weights: the heat map

The heat map is a way to look at the table of 16,428 times four numbers. For one chosen bone it asks, for every point of the body, "how much does this bone pull on you?" and paints the point the colour of the answer (the colours of a weight-painting tool: blue, cyan, green, yellow, red). Choose the forearm and the forearm goes red; the red fades to green and blue at the elbow and the wrist, **which is where the hand-over to the next bone happens**. If a character bends badly at a joint, this is the picture to look at.

The body is drawn with its **vertex colours** (a colour stored in each point) and a material that is lit only by them (lighting would make the colours darker or lighter, and the colour is the whole message). The heat map remembers the body's own material and puts it back when it is switched off, and a test checks that showing it twice does not lose the original.

## How armour is bound: and the other ways it could be

There are three ways to give a piece of armour its weights.

| Way | What it is | Good for |
|---|---|---|
| **Paint them by hand** | In a modelling tool, an artist paints each bone's pull onto the armour | Armour that has to look exactly right; it is how professional models are done |
| **Copy the body, inflated** | Take the body's own triangles for a region and push them outwards. The weights are the body's own, exactly | A tight shell that has the body's shape, such as a skin-tight suit |
| **Transfer from the nearest body point** | Make any shape you like, and give each point the weights of the nearest point of the body | **Armour of any shape, from anywhere**, such as a model made by hand in Blender that has no weights at all |

This tutorial uses the third. It is the one that works for *any* geometry, including the hand-made armour you may bring later, and it is a standard tool (modelling programs call it a *data transfer*, or *nearest vertex weights*). It has an honest limit: **the weights jump** wherever the nearest body point changes, where a hand-painted weight would be smooth. For simple shells it is fine, as the pictures show. A later improvement is to blend the weights of the several nearest points.

One rule keeps it from going wrong: **only the points of the piece's own region are candidates**. A breastplate right next to an arm would, if it were allowed to pick any body point, sometimes copy an arm's weights, and the plate would swing with the arm. So each piece says which bones move *its* region (the chest plate: the three spine bones), and only the body points that those bones mostly move can be copied from.

## Where you're starting

This folder is a copy of the finished Weapons sample, plus placeholders for the new files:

```
model_lab_skinning/
├── index.html, tests.html   (already list the new files)
├── css/
│   ├── armour.css          (placeholder -- Step 5)
│   └── everything else, from the Weapons sample
├── js/
│   ├── skinning.js         (placeholder -- Step 1)
│   ├── armour.js           (placeholder -- Step 2)
│   ├── heatmap.js          (placeholder -- Step 3)
│   ├── armourpanel.js      (placeholder -- Step 4)
│   ├── main.js             (changes -- Step 5)
│   └── everything else, from the Weapons sample
└── tests/
    ├── skinning.tests.js, armour.tests.js, heatmap.tests.js, armourpanel.tests.js   (placeholders -- Steps 1 to 4)
    └── everything else, from the Weapons sample
```

Open `tests.html` before you change anything, through the web server (`npx serve` in the repo root). You should see **439 passing tests**.

## Step 1: Reading and moving weights (`skinning.js`)

No scene is drawn by this file. It reads a mesh's skin into plain arrays and does the sums on them:

- **`readSkin`** and **`skinProblems`**: the skin of a mesh as arrays (the points, the four bones of each, the four weights of each), and the sentences that say what stops a mesh from being used (no skeleton, no weights, more than four influences, which this lab does not read).
- **`weightOnBone`** and **`vertexGroup`**: how much one bone pulls on every point; and the *region* that some bones mostly move (the points whose weights on those bones add up to at least a number).
- **`heatColor`** and **`heatColors`**: the colour for a weight, and for a list of weights, in the form a mesh's vertex colours take.
- **`nearestIndex`** and **`transferWeights`**: the heart of the tutorial. `transferWeights` takes the points of a new shape and, for each, finds the nearest of the *candidates* and copies its four bones and four weights. It also answers **how far** each was: that is the measure of how well the piece fits.
- **`eigenSymmetric3`** and **`frameOf`**: how a shape is fitted. `frameOf` takes a region of the body and answers a **box turned to suit it**: its centre, three perpendicular axes (the first is the long way) and the half-size along each. The long way comes from `eigenSymmetric3`, which finds the directions that a 3 by 3 matrix stretches most (the method is Jacobi's: turn it a little at a time until the off-diagonal is nothing). A test checks it the way you check any such method: **each vector, put through the matrix, comes out stretched by its value and not turned**. For a head and a torso, whose long way is up, `frameOf` is told to use "y".

`frameOf` leaves out a **trim** (a fiftieth) of the points at each end of each axis. A few stray points, such as the knot of hair on the top of the head, would stretch the whole fit: a test has three far-away points among a thousand and checks that the trim ignores them and no trim does not.

Create `js/skinning.js`:

```js
// How a body is bound to its skeleton. A skinned mesh has, for every one of its points (vertices), a short list of **influences**: which bones pull on that point and how
// strongly (the **weight** of each, with the weights of a point adding up to 1). That is all skinning is. When a bone moves, each point moves by the bones'
// movements blended by its weights: a point on the elbow, half on the upper arm and half on the forearm, goes half as far as the forearm does. This file reads those
// numbers out of a mesh, colours them (a heat map), and carries them to new geometry: copying the weights of the nearest points of the body to an armour
// shell, so that the shell bends as the body does. Nothing here draws anything: it is arrays of numbers, so it can be tested down to its corners.
// See ../tests/skinning.tests.js.

// How many bones can pull on one point. (A mesh can have eight, with a second set of arrays; the lab's characters have four, and this file says so
// when it meets a mesh that has more.)
const SKIN_INFLUENCES = 4;

// The skin of a mesh as plain arrays: how many points, where each is (x, y, z), and for each the indices of its four bones and their four weights.
function readSkin(mesh) {
  const kind = BABYLON.VertexBuffer;
  return {
    count: mesh.getTotalVertices(),
    positions: Float32Array.from(mesh.getVerticesData(kind.PositionKind)),
    indices: Float32Array.from(mesh.getVerticesData(kind.MatricesIndicesKind)),
    weights: Float32Array.from(mesh.getVerticesData(kind.MatricesWeightsKind)),
  };
}

// What stops a mesh from being used as a body, as sentences: no skeleton, no weights, or more than four influences (which this file does not read).
function skinProblems(mesh) {
  const kind = BABYLON.VertexBuffer;
  const problems = [];
  if (!mesh.skeleton) problems.push("The mesh has no skeleton.");
  if (!mesh.isVerticesDataPresent(kind.MatricesIndicesKind) || !mesh.isVerticesDataPresent(kind.MatricesWeightsKind)) problems.push("The mesh has no bone weights.");
  if (mesh.isVerticesDataPresent(kind.MatricesIndicesExtraKind)) problems.push("The mesh has more than four bones pulling on a point, which is more than this lab reads.");
  return problems;
}

// How much one bone pulls on every point: an array with a number from 0 to 1 for each point (a point can name the same bone twice, so the weights are added).
function weightOnBone(skin, bone) {
  const result = new Float32Array(skin.count);
  for (let v = 0; v < skin.count; v++) {
    let weight = 0;
    for (let k = 0; k < SKIN_INFLUENCES; k++) if (skin.indices[v * SKIN_INFLUENCES + k] === bone) weight += skin.weights[v * SKIN_INFLUENCES + k];
    result[v] = weight;
  }
  return result;
}

// The colour for a weight, from 0 to 1: blue where a bone has no pull, through cyan, green and yellow, to red where it has all of it. It is the colour map
// of a weight-painting tool, so that a person who has used one will know it. Gives [red, green, blue], each from 0 to 1.
const HEAT_STOPS = [
  [0.05, 0.15, 0.85],
  [0.0, 0.8, 0.9],
  [0.2, 0.85, 0.2],
  [0.95, 0.9, 0.1],
  [0.95, 0.15, 0.1],
];

function heatColor(weight) {
  const t = Math.min(Math.max(Number.isFinite(weight) ? weight : 0, 0), 1) * (HEAT_STOPS.length - 1);
  const low = Math.min(Math.floor(t), HEAT_STOPS.length - 2);
  const mix = t - low;
  return HEAT_STOPS[low].map((value, channel) => value + (HEAT_STOPS[low + 1][channel] - value) * mix);
}

// The heat colours of a list of weights, as the red, green, blue, alpha of each, in one array (the form that a mesh's vertex colours take).
function heatColors(weights) {
  const colors = new Float32Array(weights.length * 4);
  weights.forEach((weight, i) => {
    const [r, g, b] = heatColor(weight);
    colors.set([r, g, b, 1], i * 4);
  });
  return colors;
}

// The points that belong to some bones: those whose weight on them (all of the bones, added up) is at least `minWeight`. This is how a region of a body is
// found, "the points that the head bone mostly moves", without anyone having to draw it.
function vertexGroup(skin, bones, minWeight) {
  const wanted = new Set(bones);
  const group = [];
  for (let v = 0; v < skin.count; v++) {
    let weight = 0;
    for (let k = 0; k < SKIN_INFLUENCES; k++) if (wanted.has(skin.indices[v * SKIN_INFLUENCES + k])) weight += skin.weights[v * SKIN_INFLUENCES + k];
    if (weight >= minWeight) group.push(v);
  }
  return group;
}

// The point of a list of candidates that is nearest to a place: its index and how far away it is. A list with nothing in it has no nearest.
function nearestIndex(point, positions, candidates) {
  let best = -1;
  let bestSquared = Infinity;
  for (const candidate of candidates) {
    const dx = positions[candidate * 3] - point[0];
    const dy = positions[candidate * 3 + 1] - point[1];
    const dz = positions[candidate * 3 + 2] - point[2];
    const squared = dx * dx + dy * dy + dz * dz;
    if (squared < bestSquared) {
      bestSquared = squared;
      best = candidate;
    }
  }
  return { index: best, distance: best < 0 ? Infinity : Math.sqrt(bestSquared) };
}

// Gives new points the weights of the body: each takes the bones and weights of **the nearest point of the body** among `candidates` (the points of the region that the
// new piece is meant to follow, so that a breastplate cannot pick up the weights of an arm that happens to be near it). `points` is x, y, z for each. This is
// the way that any armour, from any source, is bound to a skeleton that it was not made for. It gives the indices, the weights, how far each point was from the
// body point that it copied (a measure of how well the piece fits), and which body point that was.
function transferWeights(points, skin, candidates) {
  const count = points.length / 3;
  const result = { indices: new Float32Array(count * SKIN_INFLUENCES), weights: new Float32Array(count * SKIN_INFLUENCES), distances: new Float32Array(count), sources: new Int32Array(count) };
  for (let i = 0; i < count; i++) {
    const { index, distance } = nearestIndex([points[i * 3], points[i * 3 + 1], points[i * 3 + 2]], skin.positions, candidates);
    result.distances[i] = distance;
    result.sources[i] = index;
    if (index < 0) continue;
    for (let k = 0; k < SKIN_INFLUENCES; k++) {
      result.indices[i * SKIN_INFLUENCES + k] = skin.indices[index * SKIN_INFLUENCES + k];
      result.weights[i * SKIN_INFLUENCES + k] = skin.weights[index * SKIN_INFLUENCES + k];
    }
  }
  return result;
}

// The three directions along which a symmetric 3 by 3 matrix stretches most, least and in between (its **eigenvectors**), and by how much (its **eigenvalues**), largest
// first. It is the method of Jacobi: turn the matrix a little at a time, in the plane of two axes, until what is left over from the diagonal is nothing.
function eigenSymmetric3(matrix) {
  const a = matrix.map((row) => row.slice());
  const v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let sweep = 0; sweep < 60; sweep++) {
    if (Math.abs(a[0][1]) + Math.abs(a[0][2]) + Math.abs(a[1][2]) < 1e-20) break;
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(a[p][q]) < 1e-30) continue;
      const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const c = 1 / Math.sqrt(t * t + 1);
      const s = t * c;
      for (let k = 0; k < 3; k++) {
        const akp = a[k][p];
        const akq = a[k][q];
        a[k][p] = c * akp - s * akq;
        a[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < 3; k++) {
        const apk = a[p][k];
        const aqk = a[q][k];
        a[p][k] = c * apk - s * aqk;
        a[q][k] = s * apk + c * aqk;
      }
      for (let k = 0; k < 3; k++) {
        const vkp = v[k][p];
        const vkq = v[k][q];
        v[k][p] = c * vkp - s * vkq;
        v[k][q] = s * vkp + c * vkq;
      }
    }
  }
  const order = [0, 1, 2].sort((i, j) => a[j][j] - a[i][i]);
  return { values: order.map((i) => a[i][i]), vectors: order.map((i) => [v[0][i], v[1][i], v[2][i]]) };
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const length = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};

// The box that fits a region of a body, turned to suit it: its **centre**, three perpendicular **axes** (the first is the long one) and the **half-size** along each. It is how a
// shape is made to fit a forearm (long and round), a hand (long, flat) or a head, with no one measuring anything. With `axisMode` "pca" the long axis is found from the points
// themselves (the direction in which they are most spread out: a forearm's is along the forearm); with "y" the first axis is up, which is what a head and a torso want.
// The third axis is the cross of the second and the first, so that the three are a proper (not mirrored) turn.
// The size ignores the `trim` of the points at each end along each axis (a fiftieth, by default): a few stray points, like the knot of hair on top of a head, would
// otherwise stretch the whole fit.
function frameOf(positions, group, axisMode = "pca", trim = 0.02) {
  const n = group.length;
  const mean = [0, 0, 0];
  for (const v of group) for (let a = 0; a < 3; a++) mean[a] += positions[v * 3 + a] / n;
  const covariance = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const v of group) {
    const d = [positions[v * 3] - mean[0], positions[v * 3 + 1] - mean[1], positions[v * 3 + 2] - mean[2]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) covariance[i][j] += (d[i] * d[j]) / n;
  }
  let axes;
  if (axisMode === "y") {
    const angle = 0.5 * Math.atan2(2 * covariance[0][2], covariance[0][0] - covariance[2][2]);
    axes = [[0, 1, 0], [Math.cos(angle), 0, Math.sin(angle)]];
  } else {
    const { vectors } = eigenSymmetric3(covariance);
    axes = [unit(vectors[0]), unit(vectors[1])];
  }
  axes.push(unit(cross(axes[1], axes[0])));
  // A sign for each axis that is the same however the points were given: the biggest part of the axis is positive.
  axes = axes.map((axis) => {
    const biggest = axis.reduce((best, value) => (Math.abs(value) > Math.abs(best) ? value : best), 0);
    return biggest < 0 ? axis.map((value) => -value) : axis;
  });
  axes[2] = unit(cross(axes[1], axes[0]));
  const half = [0, 0, 0];
  const center = mean.slice();
  axes.forEach((axis, i) => {
    const along = Float64Array.from(group, (v) => (positions[v * 3] - mean[0]) * axis[0] + (positions[v * 3 + 1] - mean[1]) * axis[1] + (positions[v * 3 + 2] - mean[2]) * axis[2]).sort();
    const low = along[Math.floor(trim * (n - 1))];
    const high = along[Math.ceil((1 - trim) * (n - 1))];
    half[i] = (high - low) / 2;
    const middle = (high + low) / 2;
    for (let a = 0; a < 3; a++) center[a] += axis[a] * middle;
  });
  return { center, axes, half };
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { SKIN_INFLUENCES, readSkin, skinProblems, weightOnBone, HEAT_STOPS, heatColor, heatColors, vertexGroup, nearestIndex, transferWeights, eigenSymmetric3, cross, dot, unit, frameOf };
} else {
  Object.assign(window, { SKIN_INFLUENCES, readSkin, skinProblems, weightOnBone, HEAT_STOPS, heatColor, heatColors, vertexGroup, nearestIndex, transferWeights, eigenSymmetric3, cross, dot, unit, frameOf });
}
```

Then `tests/skinning.tests.js`. It starts with `makeSkin`, which makes a skin by hand, so that every function can be tested on a body of four points that fits in your head:

```js
// A skin made by hand, for tests: each point is { p: [x, y, z], b: [[bone, weight], ...] } (up to four influences).
function makeSkin(points) {
  const skin = { count: points.length, positions: new Float32Array(points.length * 3), indices: new Float32Array(points.length * 4), weights: new Float32Array(points.length * 4) };
  points.forEach((point, v) => {
    skin.positions.set(point.p, v * 3);
    point.b.forEach(([bone, weight], k) => {
      skin.indices[v * 4 + k] = bone;
      skin.weights[v * 4 + k] = weight;
    });
  });
  return skin;
}

const near3 = (a, b, tolerance = 1e-6) => a.every((value, i) => Math.abs(value - b[i]) < tolerance);

QUnit.module("weightOnBone and vertexGroup", () => {
  const skin = makeSkin([
    { p: [0, 0, 0], b: [[1, 1]] },
    { p: [1, 0, 0], b: [[1, 0.5], [2, 0.5]] },
    { p: [2, 0, 0], b: [[2, 1]] },
    { p: [3, 0, 0], b: [[1, 0.25], [1, 0.25], [3, 0.5]] },
  ]);

  QUnit.test("says how much a bone pulls on every point, from 0 to 1", (assert) => {
    assert.deepEqual(Array.from(weightOnBone(skin, 1)), [1, 0.5, 0, 0.5]);
    assert.deepEqual(Array.from(weightOnBone(skin, 2)), [0, 0.5, 1, 0]);
    assert.deepEqual(Array.from(weightOnBone(skin, 9)), [0, 0, 0, 0]);
  });

  QUnit.test("a point that names the same bone twice has the two weights added", (assert) => {
    assert.strictEqual(weightOnBone(skin, 1)[3], 0.5);
  });

  QUnit.test("a group is the points that the bones mostly move: at least the weight asked for, counting all of the bones", (assert) => {
    assert.deepEqual(vertexGroup(skin, [1], 0.5), [0, 1, 3]);
    assert.deepEqual(vertexGroup(skin, [1], 0.6), [0]);
    assert.deepEqual(vertexGroup(skin, [1, 2], 1), [0, 1, 2]);
    assert.deepEqual(vertexGroup(skin, [7], 0.1), []);
  });
});

QUnit.module("heatColor and heatColors", () => {
  const [r0, , b0] = heatColor(0);
  const [r1, , b1] = heatColor(1);

  QUnit.test("no pull is blue, and all of it is red", (assert) => {
    assert.ok(b0 > r0 && b0 > 0.5);
    assert.ok(r1 > b1 && r1 > 0.5);
  });

  QUnit.test("halfway is green", (assert) => {
    const [r, g, b] = heatColor(0.5);
    assert.ok(g > r && g > b);
  });

  QUnit.test("every colour is a real colour, from every weight in between", (assert) => {
    for (let w = 0; w <= 1.0001; w += 0.01) for (const channel of heatColor(w)) assert.ok(channel >= 0 && channel <= 1, `weight ${w.toFixed(2)}`);
  });

  QUnit.test("a weight outside 0 to 1, or not a number, is held to the ends", (assert) => {
    assert.deepEqual(heatColor(-5), heatColor(0));
    assert.deepEqual(heatColor(9), heatColor(1));
    assert.deepEqual(heatColor(NaN), heatColor(0));
  });

  QUnit.test("the colours of a list of weights are red, green, blue and alpha for each, in order", (assert) => {
    const colors = heatColors([0, 1]);
    assert.strictEqual(colors.length, 8);
    assert.strictEqual(colors[3], 1);
    assert.strictEqual(colors[7], 1);
    assert.ok(near3(Array.from(colors.slice(0, 3)), heatColor(0), 1e-6));
    assert.ok(near3(Array.from(colors.slice(4, 7)), heatColor(1), 1e-6));
  });
});

QUnit.module("nearestIndex and transferWeights", () => {
  const skin = makeSkin([
    { p: [0, 0, 0], b: [[1, 1]] },
    { p: [1, 0, 0], b: [[1, 0.5], [2, 0.5]] },
    { p: [5, 0, 0], b: [[2, 1]] },
    { p: [0.9, 0.1, 0], b: [[9, 1]] },
  ]);

  QUnit.test("the nearest of the candidates is found, with how far away it is", (assert) => {
    const found = nearestIndex([0.8, 0, 0], skin.positions, [0, 1, 2]);
    assert.strictEqual(found.index, 1);
    assert.ok(Math.abs(found.distance - 0.2) < 1e-6);
  });

  QUnit.test("only the candidates are looked at: a point that is nearer but is not one is ignored", (assert) => {
    assert.strictEqual(nearestIndex([0.9, 0.1, 0], skin.positions, [0, 1, 2]).index, 1);
    assert.strictEqual(nearestIndex([0.9, 0.1, 0], skin.positions, [0, 1, 2, 3]).index, 3);
  });

  QUnit.test("with no candidates there is no nearest", (assert) => {
    const found = nearestIndex([0, 0, 0], skin.positions, []);
    assert.strictEqual(found.index, -1);
    assert.strictEqual(found.distance, Infinity);
  });

  QUnit.test("a new point takes the bones and weights of the nearest body point, and says how far it was", (assert) => {
    const result = transferWeights(new Float32Array([0.95, 0, 0, 5.2, 0, 0]), skin, [0, 1, 2]);
    assert.deepEqual(Array.from(result.sources), [1, 2]);
    assert.deepEqual(Array.from(result.indices.slice(0, 2)), [1, 2]);
    assert.deepEqual(Array.from(result.weights.slice(0, 2)), [0.5, 0.5]);
    assert.deepEqual(Array.from(result.indices.slice(4, 5)), [2]);
    assert.ok(Math.abs(result.distances[0] - 0.05) < 1e-6 && Math.abs(result.distances[1] - 0.2) < 1e-5);
  });

  QUnit.test("a point that is exactly a body point copies it exactly, at a distance of nothing", (assert) => {
    const result = transferWeights(skin.positions.slice(0, 6), skin, [0, 1]);
    assert.deepEqual(Array.from(result.indices.slice(0, 8)), Array.from(skin.indices.slice(0, 8)));
    assert.deepEqual(Array.from(result.weights.slice(0, 8)), Array.from(skin.weights.slice(0, 8)));
    assert.deepEqual(Array.from(result.distances), [0, 0]);
  });

  QUnit.test("the weights that are given still add up to 1, because they were copied from points whose weights do", (assert) => {
    const result = transferWeights(new Float32Array([0.5, 0.3, 0, 2, 0, 0, 4, 1, 1]), skin, [0, 1, 2]);
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(Array.from(result.weights.slice(i * 4, i * 4 + 4)).reduce((a, b) => a + b, 0) - 1) < 1e-6);
  });

  QUnit.test("with no candidates the new points get no bones and no weights", (assert) => {
    const result = transferWeights(new Float32Array([1, 2, 3]), skin, []);
    assert.deepEqual(Array.from(result.weights), [0, 0, 0, 0]);
    assert.strictEqual(result.sources[0], -1);
  });
});

QUnit.module("eigenSymmetric3", () => {
  const apply = (m, v) => m.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);

  QUnit.test("a diagonal matrix has its numbers for values, biggest first, and the axes for vectors", (assert) => {
    const { values, vectors } = eigenSymmetric3([[1, 0, 0], [0, 5, 0], [0, 0, 3]]);
    assert.deepEqual(values, [5, 3, 1]);
    assert.ok(near3(vectors[0].map(Math.abs), [0, 1, 0]));
  });

  QUnit.test("a matrix that stretches along a slanted line has that line for its biggest vector", (assert) => {
    const { values, vectors } = eigenSymmetric3([[2, 1, 0], [1, 2, 0], [0, 0, 1]]);
    assert.ok(Math.abs(values[0] - 3) < 1e-9 && Math.abs(values[1] - 1) < 1e-9 && Math.abs(values[2] - 1) < 1e-9);
    const r = Math.SQRT1_2;
    assert.ok(near3(vectors[0].map(Math.abs), [r, r, 0], 1e-9));
  });

  QUnit.test("each vector is stretched by its value and no turned (A v = value v), and the vectors are perpendicular and unit length", (assert) => {
    const m = [[4, 1, 2], [1, 3, 0.5], [2, 0.5, 5]];
    const { values, vectors } = eigenSymmetric3(m);
    vectors.forEach((v, i) => {
      assert.ok(near3(apply(m, v), v.map((x) => x * values[i]), 1e-9), `vector ${i}`);
      assert.ok(Math.abs(dot(v, v) - 1) < 1e-9);
    });
    assert.ok(Math.abs(dot(vectors[0], vectors[1])) < 1e-9 && Math.abs(dot(vectors[0], vectors[2])) < 1e-9 && Math.abs(dot(vectors[1], vectors[2])) < 1e-9);
    assert.ok(values[0] >= values[1] && values[1] >= values[2]);
  });
});

QUnit.module("frameOf", () => {
  // A long thin box of points along a slanted direction, so that the long axis has to be found from the points.
  const along = unit([1, 2, 0.5]);
  const side = unit(cross(along, [0, 0, 1]));
  const up = unit(cross(side, along));
  const points = [];
  for (let i = -50; i <= 50; i++) for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const p = [0, 0, 0].map((_, k) => 10 + along[k] * i * 0.1 + side[k] * a * 0.2 + up[k] * b * 0.1);
    points.push(p);
  }
  const flat = Float32Array.from(points.flat());
  const group = Array.from({ length: points.length }, (_, i) => i);

  QUnit.test("the first axis is the long way of the points, and the half-size along it is half their length", (assert) => {
    const frame = frameOf(flat, group, "pca", 0);
    assert.ok(Math.abs(Math.abs(dot(frame.axes[0], along)) - 1) < 1e-6, `${frame.axes[0]}`);
    assert.ok(Math.abs(frame.half[0] - 5) < 1e-6, `${frame.half[0]}`);
  });

  QUnit.test("the other half-sizes are the width and depth of the points, biggest first", (assert) => {
    const frame = frameOf(flat, group, "pca", 0);
    assert.ok(Math.abs(frame.half[1] - 0.2) < 1e-6 && Math.abs(frame.half[2] - 0.1) < 1e-6, `${frame.half}`);
  });

  QUnit.test("the centre is the middle of the points", (assert) => {
    assert.ok(near3(frameOf(flat, group, "pca", 0).center, [10, 10, 10], 1e-5));
  });

  QUnit.test("the three axes are perpendicular, of length 1, and the third is the cross of the second and the first: a proper turn, not a mirror", (assert) => {
    const { axes } = frameOf(flat, group);
    axes.forEach((axis) => assert.ok(Math.abs(dot(axis, axis) - 1) < 1e-9));
    assert.ok(Math.abs(dot(axes[0], axes[1])) < 1e-9 && Math.abs(dot(axes[0], axes[2])) < 1e-9 && Math.abs(dot(axes[1], axes[2])) < 1e-9);
    assert.ok(near3(axes[2], cross(axes[1], axes[0]), 1e-9));
  });

  QUnit.test("the answer does not depend on the order that the points are given in", (assert) => {
    const a = frameOf(flat, group);
    const b = frameOf(flat, [...group].reverse());
    assert.ok(near3(a.axes[0], b.axes[0], 1e-6) && near3(a.half, b.half, 1e-6) && near3(a.center, b.center, 1e-5));
  });

  QUnit.test("in y mode the first axis is straight up, whatever the points do", (assert) => {
    assert.deepEqual(frameOf(flat, group, "y").axes[0], [0, 1, 0]);
  });

  QUnit.test("a few stray points do not stretch the fit: the trim leaves them out, and with no trim they count", (assert) => {
    const strays = points.concat([[10, 40, 10], [10, 41, 10], [10, 42, 10]]);
    const data = Float32Array.from(strays.flat());
    const all = Array.from({ length: strays.length }, (_, i) => i);
    assert.ok(frameOf(data, all, "y", 0.02).half[0] < 6, "trimmed");
    assert.ok(frameOf(data, all, "y", 0).half[0] > 15, "not trimmed");
  });
});
```

Open `tests.html`: **464 passing tests**, 25 of them new.

## Step 2: Armour that bends (`armour.js`)

Here are the pieces, the fitting, and the wearing.

**A table of pieces** (`ARMOUR_PIECES`): for each, which bones move the part of the body it covers (by short name), how much weight makes a point part of that region, whether the shape is turned to "pca" (the long way of the region) or "y" (up), which shape (a *dome*, a *tube* or an *egg*), how far it stands from the body, and its colour. A model whose bones are named otherwise cannot wear a piece until those names are in the table (`pieceBones` answers `null`), which is how the cat shows every piece as unavailable.

**Fitting** (`buildPiece`) is five short moves:

1. **Find the region**: `vertexGroup` for the piece's bones. *No measuring*: the body says where its head is.
2. **Fit a box to it**: `frameOf`. For the right forearm it finds the long way along the forearm and its length and width.
3. **Make the shape**, scaled to the box plus the piece's gap from the body, turned to its axes, and placed at its centre; then `bakeCurrentTransformIntoVertices`, which **puts that turn, size and place into the points themselves**. This matters: the weights are copied by *comparing points*, so the new points must be in the same space as the body's points, and baking is what puts them there. (Stretching a shape unevenly leaves its normals wrong, so they are worked out again.)
4. **Copy the weights**: `transferWeights`, from the region only.
5. **Wear it**: give the shape the body's `skeleton`, four influences, and the body's parent and transform, so that **the same bone matrices put it in the same space as the body**; set `alwaysSelectAsActiveMesh`; and give it a material.

`ArmourSet` puts pieces on and takes them off by id (`put`, `take`, `takeAll`), and changes the **thickness** of everything worn (`setThickness`: each piece is made again, which takes a few milliseconds). A piece can be thrown away completely, with its material.

The tests have the real body: every piece in the table can be made and **fits its region** (the middle of the body's region is inside the piece's box); a piece is a skinned mesh with the body's skeleton, four influences, and weights that add up to 1; the thickness slider works and is held between its limits; and, the one that matters most, **the armour bends**:

> Skin the body and a glove on the processor, at two moments of a punch. **The hand moves about 54 cm between them. The glove moves about 52 cm.** They differ by under 2 cm. If the glove were not skinned, it would stay where it was.

There is a trap in that test, and it is worth knowing. **A clone shares its points with the mesh it was cloned from.** Skinning *changes* the points. The first version of the test skinned a clone, and so skinned the real body, again and again: the numbers grew into the tens of thousands. `makeGeometryUnique()` gives the clone points of its own first. Keep it in mind when you do anything to a clone.

Create `js/armour.js`:

```js
// Armour that bends with the body. A weapon follows one bone and keeps its shape; a helmet, a breastplate or a glove has to follow *many*, so it is made a **skinned mesh**
// that shares the character's skeleton, with weights of its own. The weights are not painted: they are **copied from the nearest points of the body** (see skinning.js), so the
// armour bends exactly where, and as much as, the body under it does. Each piece is a simple shape (a dome, a tube, an egg) that is *fitted* to a region of the body, found
// from the bones that move it, so there is nothing to measure by hand. See ../tests/armour.tests.js.

// The limits of armour: how thick it is, as a multiple of each piece's own gap from the body.
const ARMOUR_LIMITS = {
  thickness: { min: 0.5, max: 3, step: 0.1, start: 1 },
};

// The pieces, in a table. Each says which bones move the part of the body that it covers (by their short names), how much of a point's weight on those bones makes it part of the
// region, how the shape is turned ("pca": along the long way of the region, found from the points; "y": upright), which shape, how far it stands off the body (metres), and
// its colour.
const ARMOUR_PIECES = [
  { id: "helmet", label: "Helmet", bones: ["Head"], minWeight: 0.6, axis: "y", shape: "dome", margin: 0.015, color: [0.62, 0.65, 0.72] },
  { id: "chest", label: "Chest plate", bones: ["Spine", "Spine1", "Spine2"], minWeight: 0.5, axis: "y", shape: "tube", margin: 0.02, color: [0.55, 0.18, 0.15] },
  { id: "pauldronRight", label: "Right pauldron", bones: ["RightShoulder"], minWeight: 0.5, axis: "pca", shape: "egg", margin: 0.02, color: [0.82, 0.62, 0.2] },
  { id: "pauldronLeft", label: "Left pauldron", bones: ["LeftShoulder"], minWeight: 0.5, axis: "pca", shape: "egg", margin: 0.02, color: [0.82, 0.62, 0.2] },
  { id: "bracerRight", label: "Right bracer", bones: ["RightForeArm"], minWeight: 0.5, axis: "pca", shape: "tube", margin: 0.012, color: [0.35, 0.22, 0.12] },
  { id: "bracerLeft", label: "Left bracer", bones: ["LeftForeArm"], minWeight: 0.5, axis: "pca", shape: "tube", margin: 0.012, color: [0.35, 0.22, 0.12] },
  { id: "gloveRight", label: "Right glove", bones: ["RightHand"], minWeight: 0.5, axis: "pca", shape: "egg", margin: 0.01, color: [0.2, 0.2, 0.24] },
  { id: "gloveLeft", label: "Left glove", bones: ["LeftHand"], minWeight: 0.5, axis: "pca", shape: "egg", margin: 0.01, color: [0.2, 0.2, 0.24] },
];

// The piece with an id, or null.
function findPiece(id) {
  return ARMOUR_PIECES.find((piece) => piece.id === id) || null;
}

// The indices of the bones that a piece is made for, in a model's tree of bones (see bones.js), or null if the model lacks any of them. A model made in another tool,
// with other names, has no pieces until their names are added to the table: this is the same way that the sockets' places were found.
function pieceBones(tree, piece) {
  const found = piece.bones.map((name) => findBone(tree, name));
  return found.every((index) => index >= 0) ? found : null;
}

// The shapes, each a unit shape (it reaches 1 from its centre along each of its axes) that is scaled and turned to fit. They are open or double-sided, so that they
// can be seen from inside as well, which a skinned shell needs because it bends.
const ARMOUR_SHAPES = {
  // The top of a sphere: a cap for a head. (Babylon.js's `slice` is how much of the height is kept, from the top.)
  dome: (scene) => BABYLON.MeshBuilder.CreateSphere("armour-shape", { diameter: 2, segments: 16, slice: 0.55, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene),
  // A tube with open ends, with rings along it so that it can bend: a limb or a body.
  tube: (scene) => BABYLON.MeshBuilder.CreateCylinder("armour-shape", { height: 2, diameter: 2, tessellation: 24, subdivisions: 6, cap: BABYLON.Mesh.NO_CAP, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene),
  // A ball that is scaled into an egg: a shoulder, or a hand with its fingers.
  egg: (scene) => BABYLON.MeshBuilder.CreateSphere("armour-shape", { diameter: 2, segments: 14 }, scene),
};

// Makes one piece of armour for a body, and gives back { mesh, stats }, or null if the model cannot wear it (a bone is missing, or no points of the body belong to the
// region). `skin` is the body's skin (see readSkin), `thickness` multiplies the piece's gap from the body.
function buildPiece(scene, body, skin, tree, piece, thickness = ARMOUR_LIMITS.thickness.start) {
  const bones = pieceBones(tree, piece);
  if (!bones) return null;
  const group = vertexGroup(skin, bones, piece.minWeight);
  if (group.length === 0) return null;
  const frame = frameOf(skin.positions, group, piece.axis);
  const gap = piece.margin * thickness;
  const [along, across, depth] = frame.half;

  // 1. A shape of the right kind, the right size, in the right place, turned the right way.
  const shape = ARMOUR_SHAPES[piece.shape](scene);
  const size = piece.shape === "tube" ? [across + gap, along + gap / 2, depth + gap] : [across + gap, along + gap, depth + gap];
  shape.scaling = new BABYLON.Vector3(size[0], size[1], size[2]);
  const [x, y, z] = [frame.axes[1], frame.axes[0], frame.axes[2]];
  shape.rotationQuaternion = BABYLON.Quaternion.FromRotationMatrix(BABYLON.Matrix.FromValues(x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, 0, 0, 0, 1));
  shape.position.set(frame.center[0], frame.center[1], frame.center[2]);
  shape.bakeCurrentTransformIntoVertices(); // the turn, size and place are now in the points themselves, which is the space of the body's points

  // 2. Normals again (the scaling was not even), and the weights of the nearest points of the body.
  const kind = BABYLON.VertexBuffer;
  const positions = Float32Array.from(shape.getVerticesData(kind.PositionKind));
  const normals = [];
  BABYLON.VertexData.ComputeNormals(positions, shape.getIndices(), normals);
  shape.updateVerticesData(kind.NormalKind, normals);
  const transfer = transferWeights(positions, skin, group);
  shape.setVerticesData(kind.MatricesIndicesKind, transfer.indices, false, SKIN_INFLUENCES);
  shape.setVerticesData(kind.MatricesWeightsKind, transfer.weights, false, SKIN_INFLUENCES);

  // 3. Wear it: the body's skeleton, and the body's place in the scene, so that the same bone matrices put it in the same space.
  shape.name = `armour-${piece.id}`;
  shape.skeleton = body.skeleton;
  shape.numBoneInfluencers = SKIN_INFLUENCES;
  shape.parent = body.parent;
  shape.position.copyFrom(body.position);
  shape.scaling.copyFrom(body.scaling);
  shape.rotationQuaternion = body.rotationQuaternion ? body.rotationQuaternion.clone() : null;
  shape.alwaysSelectAsActiveMesh = true; // its box is where its points are before the bones move them, and a bone can move them out of the view of that box
  shape.isPickable = false;
  const material = new BABYLON.StandardMaterial(`armour-${piece.id}-material`, scene);
  material.diffuseColor = new BABYLON.Color3(...piece.color);
  material.specularColor = new BABYLON.Color3(0.35, 0.35, 0.35);
  material.backFaceCulling = false;
  shape.material = material;

  const distances = Array.from(transfer.distances);
  const stats = {
    points: positions.length / 3,
    triangles: shape.getTotalIndices() / 3,
    bodyPoints: group.length,
    meanDistance: distances.reduce((sum, d) => sum + d, 0) / distances.length,
    maxDistance: Math.max(...distances),
  };
  return { mesh: shape, stats };
}

// Throws a piece away, with its material.
function disposeArmour(mesh) {
  if (mesh.material) mesh.material.dispose();
  mesh.dispose();
}

// The armour that a body is wearing: pieces put on and taken off by id, all with the same thickness.
class ArmourSet {
  // `body` is the skinned mesh of the character, and `tree` its bones.
  constructor(scene, body, tree) {
    this.scene = scene;
    this.body = body;
    this.tree = tree;
    this.skin = readSkin(body);
    this.thickness = ARMOUR_LIMITS.thickness.start;
    this.worn = new Map(); // id -> { mesh, stats }
  }

  // The pieces that this model's bones can wear.
  available() {
    return ARMOUR_PIECES.filter((piece) => pieceBones(this.tree, piece) !== null);
  }

  isWorn(id) {
    return this.worn.has(id);
  }

  // Puts a piece on (it is built the first time), and answers its stats, or null if it cannot be worn.
  put(id) {
    if (this.worn.has(id)) return this.worn.get(id).stats;
    const piece = findPiece(id);
    const built = piece ? buildPiece(this.scene, this.body, this.skin, this.tree, piece, this.thickness) : null;
    if (!built) return null;
    this.worn.set(id, built);
    return built.stats;
  }

  // Takes a piece off, and throws it away.
  take(id) {
    const held = this.worn.get(id);
    if (!held) return;
    disposeArmour(held.mesh);
    this.worn.delete(id);
  }

  // Changes the thickness of everything that is worn: each piece is made again.
  setThickness(value) {
    this.thickness = clampTo(ARMOUR_LIMITS.thickness, value);
    const ids = [...this.worn.keys()];
    ids.forEach((id) => this.take(id));
    ids.forEach((id) => this.put(id));
  }

  takeAll() {
    [...this.worn.keys()].forEach((id) => this.take(id));
  }

  dispose() {
    this.takeAll();
  }
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { ARMOUR_LIMITS, ARMOUR_PIECES, findPiece, pieceBones, ARMOUR_SHAPES, buildPiece, disposeArmour, ArmourSet };
} else {
  Object.assign(window, { ARMOUR_LIMITS, ARMOUR_PIECES, findPiece, pieceBones, ARMOUR_SHAPES, buildPiece, disposeArmour, ArmourSet });
}
```

Then `tests/armour.tests.js`. The first group is the facts about the real body from the section above, each as a test:

```js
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
```

Open `tests.html`: **488 passing tests**, 24 of them new.

## Step 3: The heat map (`heatmap.js`)

A small class that paints the body. `show(bone)` works out the colours with `weightOnBone` and `heatColors`, puts them on the body as vertex colours, and swaps the body's material for one that shows only those colours; `hide()` puts everything back. It remembers the body's **own** material the first time it shows, so that showing a second bone, and a third, and then hiding, still comes back to the original: a test checks it.

Create `js/heatmap.js`:

```js
// Seeing the weights. A body's weights are numbers, and numbers on 16,000 points are no use to look at; a **heat map** paints each point of the body a colour for how much one
// bone pulls on it (blue for none, red for all of it), so that the body shows, at once, which part each bone moves and how the pull fades across a joint. Choose the forearm and its
// forearm goes red, and the red fades to blue at the elbow and the wrist, which is where the forearm hands over to the upper arm and the hand. It is how people check that a
// character's skinning is right, and it is what you would look at if armour bent badly. See ../tests/heatmap.tests.js.

class HeatMap {
  // `body` is the skinned mesh, and `skin` its skin (see readSkin).
  constructor(scene, body, skin) {
    this.scene = scene;
    this.body = body;
    this.skin = skin;
    this.bone = -1;
    this.visible = false;
    this.original = null;
    this.material = null;
  }

  // Paints the body for a bone (and shows it).
  show(bone) {
    const kind = BABYLON.VertexBuffer;
    const colors = heatColors(weightOnBone(this.skin, bone));
    if (this.body.isVerticesDataPresent(kind.ColorKind)) this.body.updateVerticesData(kind.ColorKind, colors);
    else this.body.setVerticesData(kind.ColorKind, colors, true, 4);
    if (!this.visible) {
      this.original = this.body.material;
      if (!this.material) {
        // Lit by its own colours alone: lighting would make the colours darker or lighter, and the colour is the whole of the message.
        this.material = new BABYLON.StandardMaterial("heat-map-material", this.scene);
        this.material.disableLighting = true;
        this.material.emissiveColor = new BABYLON.Color3(1, 1, 1);
      }
      this.body.material = this.material;
      this.body.useVertexColors = true;
      this.visible = true;
    }
    this.bone = bone;
  }

  // Puts the body's own look back.
  hide() {
    if (!this.visible) return;
    this.body.material = this.original;
    this.body.useVertexColors = false;
    this.visible = false;
    this.bone = -1;
  }

  dispose() {
    this.hide();
    if (this.material) this.material.dispose();
    this.material = null;
  }
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { HeatMap };
} else {
  Object.assign(window, { HeatMap });
}
```

Then `tests/heatmap.tests.js`. Among them: a point that the bone moves wholly is the red of weight 1, one it does not move at all is the blue of weight 0, and there are points of every weight in between (that is what a *fade* across a joint is):

```js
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
```

Open `tests.html`: **497 passing tests**, 9 of them new.

## Step 4: The controls (`armourpanel.js`)

The panel has a checkbox for each piece (the ones the model cannot wear are greyed, with the bones that they need), under each piece worn the line that says **how well it fits** ("1,406 points, weights copied from 1,696 body points (fit: 3.6 cm on average, 8.2 cm at worst)"), a slider for the thickness, a button to take everything off, and the weights switch with its legend (a gradient made from the very colours that paint the body). When a bone is chosen in the list of bones (or by a click on a joint), the label says which, and if the weights are showing they follow to the new bone.

Like the rest of the panel, it puts every name on the page as text and never as HTML, and the test names a bone `<img src=x onerror=alert(1)>`.

Create `js/armourpanel.js`:

```js
// The armour's controls on the page: a checkbox for each piece (put it on or take it off) with how well it fits, a slider for how thick the armour is, and the switch for
// the **weights**: the body painted for how much the chosen bone pulls on each point of it. Like the rest of the panel it puts text on the page with textContent only.
// See ../tests/armourpanel.tests.js.

// The words of a piece's fit, in centimetres: how many points it has, how many body points its weights were copied from, and how far each was from the one it copied.
function fitText(stats) {
  const cm = (metres) => (metres * 100).toFixed(1);
  return `${formatCount(stats.points)} points, weights copied from ${formatCount(stats.bodyPoints)} body points (fit: ${cm(stats.meanDistance)} cm on average, ${cm(stats.maxDistance)} cm at worst)`;
}

// What the weights switch says about the bone that it would show.
function heatLabel(tree, bone) {
  return bone >= 0 && tree && tree.nodes[bone] ? `Show how ${tree.nodes[bone].short} pulls on the body (weights)` : "Show the weights of the chosen bone (choose a bone first)";
}

// The legend of the heat map as a CSS gradient, from the same colours that paint the body.
function heatGradient() {
  const stops = HEAT_STOPS.map((color, i) => `rgb(${color.map((value) => Math.round(value * 255)).join(",")}) ${Math.round((i / (HEAT_STOPS.length - 1)) * 100)}%`);
  return `linear-gradient(to right, ${stops.join(", ")})`;
}

class ArmourPanel {
  constructor(container) {
    this.container = container;
    this.armour = null;
    this.heat = null;
    this.tree = null;
    this.chosen = -1;
    this.rows = {};
  }

  // Builds the controls for what a body can wear, and for its heat map.
  show(armour, heat, tree) {
    this.armour = armour;
    this.heat = heat;
    this.tree = tree;
    this.chosen = -1;
    this.rows = {};
    const available = new Set(armour.available().map((piece) => piece.id));

    const list = el("div", null, "pieces");
    for (const piece of ARMOUR_PIECES) {
      const row = el("label", null, "piece");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.disabled = !available.has(piece.id);
      box.addEventListener("change", () => this.toggle(piece.id, box));
      const words = el("span", null, "piece-name");
      words.textContent = box.disabled ? `${piece.label} (needs: ${piece.bones.join(", ")})` : piece.label;
      const fit = el("span", null, "piece-fit");
      row.append(box, words, fit);
      list.append(row);
      this.rows[piece.id] = { box, fit };
    }

    const thickness = makeSlider(ARMOUR_LIMITS.thickness, armour.thickness, (value) => `Thickness: x${value.toFixed(1)}`, (value) => {
      armour.setThickness(value);
      this.showFits();
    });
    const none = makeButton("Take it all off", "transport", () => {
      armour.takeAll();
      this.showFits();
    });

    this.note = el("p", null, "message error");
    this.heatLabel = el("span", heatLabel(tree, -1));
    this.heatBox = document.createElement("input");
    this.heatBox.type = "checkbox";
    this.heatBox.addEventListener("change", () => this.toggleHeat());
    const heatRow = el("label", null, "option");
    heatRow.append(this.heatBox, this.heatLabel);
    const legend = el("div", null, "legend");
    legend.style.background = heatGradient();
    const legendWords = el("div", null, "legend-words");
    legendWords.append(el("span", "no pull"), el("span", "all of it"));

    const body = el("div", null, "player-controls");
    body.append(list, thickness.row, none, this.note, heatRow, legend, legendWords);
    this.container.replaceChildren(makeSection("Armour and weights", null, body, true));
    this.showFits();
  }

  // Puts a piece on or takes it off.
  toggle(id, box) {
    this.note.textContent = "";
    if (box.checked) {
      if (this.armour.put(id) === null) {
        box.checked = false;
        this.note.textContent = "This piece could not be fitted: no points of the body belong to its region.";
      }
    } else {
      this.armour.take(id);
    }
    this.showFits();
  }

  // Brings the checkboxes and the words about how well each piece fits up to what is worn.
  showFits() {
    for (const piece of ARMOUR_PIECES) {
      const row = this.rows[piece.id];
      const worn = this.armour.isWorn(piece.id);
      row.box.checked = worn;
      row.fit.textContent = worn ? fitText(this.armour.worn.get(piece.id).stats) : "";
    }
  }

  // The bone that is chosen in the list of bones: the weights follow it, if they are showing.
  setChosen(index) {
    this.chosen = index;
    if (!this.heat || !this.heatBox) return;
    this.heatLabel.textContent = heatLabel(this.tree, index);
    if (this.heatBox.checked && index >= 0) this.heat.show(index);
  }

  // Shows the weights of the chosen bone on the body, or puts the body's own look back.
  toggleHeat() {
    this.note.textContent = "";
    if (this.heatBox.checked) {
      if (this.chosen < 0) {
        this.heatBox.checked = false;
        this.note.textContent = "Choose a bone first: click a joint on the model, or a name in the list of bones.";
        return;
      }
      this.heat.show(this.chosen);
    } else {
      this.heat.hide();
    }
  }

  // Empties the panel (no model, or a model with nothing that can wear armour).
  clear(text) {
    this.armour = null;
    this.heat = null;
    this.heatBox = null;
    this.container.replaceChildren(el("p", text, "message"));
  }
}

// Plain <script> include (no bundler in this project), so export via both
// CommonJS (for the QUnit/Node test runner) and the global scope (for
// index.html) depending on which environment loads this file.
if (typeof module !== "undefined" && module.exports) {
  module.exports = { fitText, heatLabel, heatGradient, ArmourPanel };
} else {
  Object.assign(window, { fitText, heatLabel, heatGradient, ArmourPanel });
}
```

Then `tests/armourpanel.tests.js`:

```js
QUnit.module("the words of the armour panel", () => {
  QUnit.test("fitText says the points, where the weights came from, and the fit in centimetres", (assert) => {
    const text = fitText({ points: 1406, bodyPoints: 1696, meanDistance: 0.0364, maxDistance: 0.0821 });
    assert.ok(text.includes("1,406 points") && text.includes("1,696 body points") && text.includes("3.6 cm on average") && text.includes("8.2 cm at worst"), text);
  });

  QUnit.test("heatLabel names the bone that the weights are of, and asks for a bone when there is none", (assert) => {
    const tree = boneTree(fakeSkeleton([["mixamorig:Hips", null], ["mixamorig:Spine", 0]]));
    assert.ok(heatLabel(tree, 1).includes("Spine"));
    assert.ok(heatLabel(tree, -1).includes("choose a bone first"));
    assert.ok(heatLabel(tree, 99).includes("choose a bone first"));
    assert.ok(heatLabel(null, 0).includes("choose a bone first"));
  });

  QUnit.test("the legend is a gradient with a colour for each stop of the heat map, from the same colours", (assert) => {
    const gradient = heatGradient();
    assert.ok(gradient.startsWith("linear-gradient(to right,"));
    assert.strictEqual(gradient.match(/rgb\(/g).length, HEAT_STOPS.length);
    assert.ok(gradient.includes("0%") && gradient.includes("100%"));
  });
});

QUnit.module("ArmourPanel", (hooks) => {
  let engine, scene, container, body, tree, set, heat, holder, panel;
  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    body = container.meshes.find((mesh) => mesh.skeleton && mesh.getTotalVertices() > 100);
    tree = boneTree(container.skeletons[0]);
    set = new ArmourSet(scene, body, tree);
    heat = new HeatMap(scene, body, set.skin);
    holder = document.createElement("div");
    panel = new ArmourPanel(holder);
    panel.show(set, heat, tree);
  });
  hooks.afterEach(() => {
    set.dispose();
    heat.dispose();
    scene.dispose();
    engine.dispose();
  });

  const boxOf = (id) => panel.rows[id].box;
  const flip = (box, value) => {
    box.checked = value;
    box.dispatchEvent(new Event("change"));
  };

  QUnit.test("has a checkbox for each piece, all of them on offer to this model and none of them on", (assert) => {
    assert.strictEqual(holder.querySelectorAll(".piece input").length, ARMOUR_PIECES.length);
    for (const piece of ARMOUR_PIECES) {
      assert.false(boxOf(piece.id).disabled, piece.id);
      assert.false(boxOf(piece.id).checked, piece.id);
    }
  });

  QUnit.test("a piece that the model cannot wear is a checkbox that is off, and says which bones it needs", (assert) => {
    const stub = { available: () => [], isWorn: () => false, worn: new Map(), thickness: 1 };
    const other = new ArmourPanel(document.createElement("div"));
    other.show(stub, heat, tree);
    assert.true(other.rows.helmet.box.disabled);
    assert.ok(other.container.textContent.includes("needs: Head"));
  });

  QUnit.test("ticking a piece puts it on, and says how well it fits", (assert) => {
    flip(boxOf("helmet"), true);
    assert.true(set.isWorn("helmet"));
    assert.ok(panel.rows.helmet.fit.textContent.includes("body points"), panel.rows.helmet.fit.textContent);
  });

  QUnit.test("unticking a piece takes it off, and the words about its fit go", (assert) => {
    flip(boxOf("helmet"), true);
    flip(boxOf("helmet"), false);
    assert.false(set.isWorn("helmet"));
    assert.strictEqual(panel.rows.helmet.fit.textContent, "");
  });

  QUnit.test("the thickness slider changes the thickness of what is worn, and its words follow", (assert) => {
    flip(boxOf("gloveRight"), true);
    const slider = holder.querySelector('.slider input[type="range"]');
    slider.value = "2";
    slider.dispatchEvent(new Event("input"));
    assert.strictEqual(set.thickness, 2);
    assert.true(set.isWorn("gloveRight"));
    assert.strictEqual(holder.querySelector(".slider span").textContent, "Thickness: x2.0");
  });

  QUnit.test("take it all off takes off everything and unticks the boxes", (assert) => {
    flip(boxOf("helmet"), true);
    flip(boxOf("chest"), true);
    [...holder.querySelectorAll("button")].find((button) => button.textContent === "Take it all off").click();
    assert.strictEqual(set.worn.size, 0);
    assert.false(boxOf("helmet").checked);
  });

  QUnit.test("the weights switch asks for a bone first, if none is chosen, and goes back off", (assert) => {
    panel.heatBox.checked = true;
    panel.heatBox.dispatchEvent(new Event("change"));
    assert.false(panel.heatBox.checked);
    assert.false(heat.visible);
    assert.ok(panel.note.textContent.includes("Choose a bone first"));
  });

  QUnit.test("with a bone chosen, the weights switch paints the body for it, and says which bone", (assert) => {
    const bone = findBone(tree, "RightForeArm");
    panel.setChosen(bone);
    assert.ok(panel.heatLabel.textContent.includes("RightForeArm"));
    panel.heatBox.checked = true;
    panel.heatBox.dispatchEvent(new Event("change"));
    assert.true(heat.visible);
    assert.strictEqual(heat.bone, bone);
  });

  QUnit.test("while the weights are showing, choosing another bone shows its weights instead", (assert) => {
    panel.setChosen(findBone(tree, "RightForeArm"));
    panel.heatBox.checked = true;
    panel.heatBox.dispatchEvent(new Event("change"));
    panel.setChosen(findBone(tree, "Head"));
    assert.strictEqual(heat.bone, findBone(tree, "Head"));
  });

  QUnit.test("choosing a bone while the weights are off does not turn them on", (assert) => {
    panel.setChosen(findBone(tree, "Head"));
    assert.false(heat.visible);
  });

  QUnit.test("switching the weights off puts the body's own look back", (assert) => {
    const own = body.material;
    panel.setChosen(findBone(tree, "Head"));
    panel.heatBox.checked = true;
    panel.heatBox.dispatchEvent(new Event("change"));
    panel.heatBox.checked = false;
    panel.heatBox.dispatchEvent(new Event("change"));
    assert.strictEqual(body.material, own);
  });

  QUnit.test("a bone's name is shown as text and never as HTML", (assert) => {
    tree.nodes[2].short = "<img src=x onerror=alert(1)>";
    panel.setChosen(2);
    assert.strictEqual(holder.querySelector("img"), null);
    assert.ok(panel.heatLabel.textContent.includes("<img src=x"));
  });

  QUnit.test("a legend shows the colours, from no pull to all of it", (assert) => {
    assert.ok(holder.querySelector(".legend").style.background.includes("linear-gradient"));
    assert.ok(holder.querySelector(".legend-words").textContent.includes("no pull"));
  });

  QUnit.test("clear says why there is nothing to wear, and a bone chosen after it is ignored", (assert) => {
    panel.clear("No body here.");
    assert.strictEqual(holder.textContent, "No body here.");
    panel.setChosen(3);
    assert.strictEqual(holder.textContent, "No body here.");
  });
});
```

Open `tests.html`: **514 passing tests**, 17 of them new. That is all of them.

## Step 5: The page

Everything is ready, and `index.html` already has a place for the armour (a `div` with the id `armour`, under the weapons) and lists the new scripts. Two things are left: the styles, and six small changes to `js/main.js`.

Create `css/armour.css`:

```css
/* The armour: a checkbox for each piece with how well it fits, a thickness slider, and the weights switch with its legend. */
#armour {
  display: grid;
  gap: 8px;
}
.pieces {
  display: grid;
  gap: 4px;
}
.piece {
  display: grid;
  grid-template-columns: 18px 1fr;
  column-gap: 6px;
  align-items: start;
}
.piece input[type="checkbox"] {
  margin: 2px 0 0;
}
.piece-name {
  font-size: 13px;
}
.piece-fit {
  grid-column: 2;
  color: var(--ink-dim);
  font-size: 11px;
}
.piece-fit:empty {
  display: none;
}
.legend {
  height: 10px;
  border-radius: 5px;
  border: 1px solid var(--panel-edge);
}
.legend-words {
  display: flex;
  justify-content: space-between;
  color: var(--ink-dim);
  font-size: 11px;
}
#armour .player-controls > * {
  min-width: 0;
}
#armour .message:empty {
  display: none;
}
.piece,
.piece-name,
.piece-fit {
  min-width: 0;
  overflow-wrap: anywhere;
}
```

Now `js/main.js`. The line numbers are for the file as you have it now; each change adds lines, so each of the later ones is further down by the time you get to it (look for the code, which is quoted).

**1. Make the panel.** Find the line that makes `projectiles` (line 27). Add a line after it:

```js
const armourPanel = new ArmourPanel(document.getElementById("armour"));
```

**2. Keep the armour and the heat map.** Find `let loadout = null;` (line 35, now 36) and add two lines after it:

```js
let armourSet = null;
let heatMap = null;
```

**3. A chosen bone is the bone whose weights are shown.** In `chooseBone`, find `socketPanel.setChosen(index);` (line 41, now 44) and add a line after it:

```js
  armourPanel.setChosen(index);
```

**4. Let go of the old model's armour.** In `openModel`, find `if (loadout) loadout.dispose();` (line 49, now 53) and add two lines *before* it:

```js
    if (armourSet) armourSet.dispose();
    if (heatMap) heatMap.dispose();
```

**5. Armour for each model.** Find `weaponPanel.show(loadout, projectiles);` (line 72, now 78) and add this after it. It finds the model's body (the skinned mesh that can be read, with the most points: a model can have small skinned parts, such as eyes), and makes the armour and the heat map for it, or says why the model cannot wear armour:

```js
      const body = container.meshes.filter((mesh) => mesh.skeleton && skinProblems(mesh).length === 0).sort((a, b) => b.getTotalVertices() - a.getTotalVertices())[0];
      if (body) {
        armourSet = new ArmourSet(scene, body, tree);
        heatMap = new HeatMap(scene, body, armourSet.skin);
        armourPanel.show(armourSet, heatMap, tree);
      } else {
        armourSet = null;
        heatMap = null;
        armourPanel.clear("This model has no body that is skinned in a way this lab can read, so it cannot wear armour.");
      }
```

**6. A model with no skeleton wears nothing.** In the `else` below, find the line that says the model cannot hold anything (line 79, now 95):

```js
      weaponPanel.clear("This model has no skeleton, so it cannot hold anything.");
```

and add three lines after it:

```js
      armourSet = null;
      heatMap = null;
      armourPanel.clear("This model has no skeleton, so it cannot wear armour.");
```

Open `index.html` through the web server. Scroll the panel down to **Armour and weights**. Try these:

1. **Tick Helmet, Chest plate, both pauldrons, both bracers and both gloves.** Each piece appears on the right part of the body, in its own colour, and the line under it says how well it fits. The chest plate is the roughest (4.5 cm on average, 14 cm at worst: a tube round a body that is not a tube); a glove is the tightest (about 2 cm).
2. **Play a clip** (Punch_Combo, or Flying_Fist_Kick), or a sequence. **The armour bends with the body.** Pause in the middle of the kick: the glove is on the raised hand and the bracer on the raised forearm. Nothing was written to make that happen: it is the weights.
3. **Look at the hands.** The gloves cover the open hands: this is the "swap the hand" technique from the Weapons tutorial. Equip a sword in the Weapons panel: the handle disappears into the glove, with the guard just above it and the blade coming out of the top, so that it looks as though the sword is held in a fist.
4. **Change the thickness** to x3 and the pieces stand off the body like a puffy suit; x0.5 and they hug it. The fit line changes.
5. **Choose a bone** (click a joint on the model, or a name in the list: try *RightForeArm*) and tick **Show how RightForeArm pulls on the body**. The forearm is red and the colour runs through green to blue at the elbow and the wrist. Choose *RightUpLeg*, then *Head*, and see where each bone's region is.
6. **Use the weights while armour is on.** The armour is not painted: the heat map is of the body, and the armour is over it in its own colours. Play a clip while the weights are showing and watch the red region move with the arm.
7. **Open the air bender**: the armour is taken off the old model and the new one is ready. It fits too, because the three characters have the same bones. **Open the cat** (if you have it): every piece is greyed, each with the bones that it needs (`Head`, `Spine`...), because its bones have other names. Adding pieces for such a model means adding rows to the table with its bone names.

## Troubleshooting

| Problem | Likely cause |
|---------|--------------|
| A piece is invisible, or flickers in and out | `alwaysSelectAsActiveMesh` is missing: the piece's own box is where its points are before the bones move them, and Babylon.js is not drawing it |
| A piece is in the right shape but in the wrong place, or turned wrongly | The turn is not baked into the points (`bakeCurrentTransformIntoVertices`), or the three axes are not in the order `(across, along, depth)` that `Matrix.FromValues` is given in `buildPiece` |
| A piece is solid black or flat | Its normals: after baking, they have to be worked out again with `VertexData.ComputeNormals` |
| A piece does not move with the body | `skeleton`, `numBoneInfluencers` or the weights are missing: check that `matricesIndices` and `matricesWeights` were set with 4 values per point |
| A piece moves, but in the wrong place or twice as far | It is not in the same space as the body: it must have the body's `parent`, `position`, `scaling` and `rotationQuaternion` |
| The chest plate swings with the arm | `transferWeights` was given all of the body's points and not just the region's |
| The heat map is all one colour | The bone's index is wrong, or `weightOnBone` was given weights and indices of different lengths |
| The heat map does not go away | `hide` should put back the body's own material (the one that was there when `show` was first called) |
| A test of skinning gets numbers in the tens of thousands | It skinned a clone that shares its points: call `makeGeometryUnique()` on the clone first |
| `fakeSkeleton is not defined` | It is defined at the top of `tests/bones.tests.js`, which `tests.html` loads first |

## What you've built

Armour that bends: pieces made in code, fitted to the regions of a real body found from its weights, bound to the skeleton by copying the weights of the nearest points of the body, so that they follow every clip and sequence. And a picture of the weights themselves, which is how you find out why a character bends the way it does. The tests prove each fact about the body that this depended on (the units, the mirror, the box that is wrong), and one proves the bending in centimetres.

## Next

**Slots**: you now have things to hold (weapons) and things to wear (armour). The next tutorial puts them in **slots**: a head slot, a chest slot, a hands slot, a main hand and an off hand, so that "equip this" always goes to the right place. It also hides the part of the body that the armour covers, so that the body does not poke through it, and saves a whole loadout to a file you can load again.
