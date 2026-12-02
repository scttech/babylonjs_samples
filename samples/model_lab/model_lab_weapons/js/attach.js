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
  // `skeleton` and `tree` are the model's (see bones.js). `library` is where the things to put in sockets come from: anything with `has(id)` and `build(id, scene)`.
  constructor(scene, skeleton, tree, library = PROP_LIBRARY) {
    this.scene = scene;
    this.library = library;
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
    if (!node || !this.library.has(propId)) return null;
    const id = this.nextId++;
    const scale = describeSpace(node).socket;
    const socket = new BABYLON.TransformNode(`socket-${id}`, this.scene);
    socket.parent = node;
    socket.scaling.set(scale.x, scale.y, scale.z);
    const holder = new BABYLON.TransformNode(`socket-holder-${id}`, this.scene);
    holder.parent = socket;
    const prop = this.library.build(propId, this.scene);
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
    const prop = item && this.library.has(propId) ? this.library.build(propId, this.scene) : null;
    if (!prop) return false;
    disposeProp(item.prop);
    prop.parent = item.holder;
    item.prop = prop;
    item.propId = propId;
    return true;
  }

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
