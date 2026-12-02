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
