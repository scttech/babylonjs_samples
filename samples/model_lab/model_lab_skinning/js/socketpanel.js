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
