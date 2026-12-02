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
