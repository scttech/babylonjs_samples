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
