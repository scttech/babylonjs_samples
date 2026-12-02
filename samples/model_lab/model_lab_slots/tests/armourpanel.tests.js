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
