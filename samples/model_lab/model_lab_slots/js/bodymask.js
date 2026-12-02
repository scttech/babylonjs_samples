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
