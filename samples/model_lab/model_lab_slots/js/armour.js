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

// Makes one piece of armour for a body, and gives back { mesh, stats, covered } (`covered` is the points of the body that are under it), or null if the model cannot wear it (a bone is
// missing, or no points of the body belong to the region). `skin` is the body's skin (see readSkin), `thickness` multiplies the piece's gap from the body.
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
  const covered = coveredPoints(skin.positions, group, frame.center, [x, y, z], size, piece.shape);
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
  return { mesh: shape, stats, covered };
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
    this.worn = new Map(); // id -> { mesh, stats, covered }
    this.mask = new BodyMask(body); // hides the points of the body that the armour covers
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
    this.mask.cover(id, built.covered);
    this.worn.set(id, built);
    return built.stats;
  }

  // Takes a piece off, and throws it away.
  take(id) {
    const held = this.worn.get(id);
    if (!held) return;
    disposeArmour(held.mesh);
    this.worn.delete(id);
    this.mask.uncover(id);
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
    this.mask.dispose();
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
