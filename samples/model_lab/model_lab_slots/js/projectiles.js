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
