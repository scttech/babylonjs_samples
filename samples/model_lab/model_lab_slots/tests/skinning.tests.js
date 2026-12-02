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
