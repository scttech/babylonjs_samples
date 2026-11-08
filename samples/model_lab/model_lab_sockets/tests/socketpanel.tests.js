QUnit.module("the words of the space readout", () => {
  QUnit.test("scaleText says three numbers without spare zeros, and whole ones for big numbers", (assert) => {
    assert.strictEqual(scaleText({ x: 0.01, y: -0.01, z: 0.01 }), "0.01, -0.01, 0.01");
    assert.strictEqual(scaleText({ x: 100, y: 100, z: -100 }), "100, 100, -100");
    assert.strictEqual(scaleText({ x: 1, y: 1, z: 1 }), "1, 1, 1");
  });

  QUnit.test("mirrorText says whether, and what the socket does about it", (assert) => {
    assert.ok(mirrorText({ mirrored: true }).startsWith("yes"));
    assert.strictEqual(mirrorText({ mirrored: false }), "no");
  });
});

QUnit.module("SocketPanel", (hooks) => {
  let engine, scene, container, tree, rig, holder, panel;
  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    tree = boneTree(container.skeletons[0]);
    rig = new SocketRig(scene, container.skeletons[0], tree);
    holder = document.createElement("div");
    panel = new SocketPanel(holder);
    panel.show(rig, tree);
  });
  hooks.afterEach(() => {
    rig.dispose();
    scene.dispose();
    engine.dispose();
  });

  const buttonNamed = (text) => [...holder.querySelectorAll("button")].find((button) => button.textContent === text);
  const sliders = () => holder.querySelectorAll('.offset-editor input[type="range"]');

  QUnit.test("offers the common places that the model has, then every bone", (assert) => {
    const groups = holder.querySelectorAll("optgroup");
    assert.strictEqual(groups.length, 2);
    assert.strictEqual(groups[0].querySelectorAll("option").length, SOCKET_PRESETS.length);
    assert.strictEqual(groups[1].querySelectorAll("option").length, 24);
    assert.ok(groups[0].querySelector("option").textContent.includes("Right hand (RightHand)"));
  });

  QUnit.test("offers every prop", (assert) => {
    assert.strictEqual(panel.what.querySelectorAll("option").length, PROPS.length);
  });

  QUnit.test("says the space of the bone that is chosen: its world scale and that it is mirrored, and so the socket's scale", (assert) => {
    const text = panel.space.textContent;
    assert.ok(text.includes("0.01, -0.01, 0.01"), text);
    assert.ok(text.includes("yes"), text);
    assert.ok(text.includes("100, 100, -100"), text);
  });

  QUnit.test("changing the place changes the readout", (assert) => {
    panel.where.value = String(findBone(tree, "Head"));
    panel.where.dispatchEvent(new Event("change"));
    assert.ok(panel.space.textContent.includes("Mirrored"));
  });

  QUnit.test("choosing a bone in the list of bones chooses the place", (assert) => {
    const head = findBone(tree, "Head");
    panel.setChosen(head);
    assert.strictEqual(panel.where.value, String(head));
  });

  QUnit.test("choosing nothing leaves the place as it was", (assert) => {
    const before = panel.where.value;
    panel.setChosen(-1);
    assert.strictEqual(panel.where.value, before);
  });

  QUnit.test("says that nothing is attached yet", (assert) => {
    assert.ok(holder.textContent.includes("Nothing is attached yet"));
    assert.strictEqual(sliders().length, 0);
  });

  QUnit.test("attach puts the chosen prop on the chosen bone, lists it, and opens its sliders", (assert) => {
    panel.what.value = "plate";
    buttonNamed("Attach").click();
    assert.strictEqual(rig.items.length, 1);
    assert.strictEqual(rig.items[0].propId, "plate");
    assert.strictEqual(rig.items[0].boneName, "RightHand");
    assert.strictEqual(holder.querySelectorAll(".attachment").length, 1);
    assert.strictEqual(sliders().length, 7);
    assert.ok(holder.querySelector(".offset-editor h3").textContent.includes("RightHand"));
  });

  QUnit.test("a slider changes the offset of the prop, and its words follow", (assert) => {
    buttonNamed("Attach").click();
    const slider = sliders()[1];
    slider.value = "0.2";
    slider.dispatchEvent(new Event("input"));
    assert.strictEqual(rig.items[0].offset.position.y, 0.2);
    assert.ok(slider.previousSibling.textContent.includes("0.20 m"));
  });

  QUnit.test("the sliders are, in order, move x y z, turn x y z, and size", (assert) => {
    buttonNamed("Attach").click();
    const words = [...holder.querySelectorAll(".offset-editor .slider span")].map((span) => span.textContent);
    assert.ok(words[0].startsWith("Move x") && words[2].startsWith("Move z"));
    assert.ok(words[3].startsWith("Turn x") && words[5].startsWith("Turn z"));
    assert.ok(words[6].startsWith("Size"));
  });

  QUnit.test("the reset button puts the offset back", (assert) => {
    buttonNamed("Attach").click();
    rig.setOffset(rig.items[0].id, { position: { x: 0.3 } });
    buttonNamed("Reset the offset").click();
    assert.true(isRestingOffset(rig.items[0].offset));
  });

  QUnit.test("each attachment can be chosen to adjust, and its own sliders open", (assert) => {
    buttonNamed("Attach").click();
    panel.where.value = String(findBone(tree, "Head"));
    buttonNamed("Attach").click();
    assert.strictEqual(holder.querySelectorAll(".attachment").length, 2);
    assert.ok(holder.querySelector(".offset-editor h3").textContent.includes("Head"));
    holder.querySelectorAll("button.adjust")[0].click();
    assert.ok(holder.querySelector(".offset-editor h3").textContent.includes("RightHand"));
    assert.strictEqual(holder.querySelectorAll(".attachment.selected").length, 1);
  });

  QUnit.test("the menu of an attachment swaps its prop", (assert) => {
    buttonNamed("Attach").click();
    const menu = holder.querySelector(".attachment select");
    menu.value = "cube";
    menu.dispatchEvent(new Event("change"));
    assert.strictEqual(rig.items[0].propId, "cube");
  });

  QUnit.test("the remove button takes it away, and its sliders with it", (assert) => {
    buttonNamed("Attach").click();
    holder.querySelector('button[title="Take away"]').click();
    assert.strictEqual(rig.items.length, 0);
    assert.strictEqual(sliders().length, 0);
    assert.ok(holder.textContent.includes("Nothing is attached yet"));
  });

  QUnit.test("the axes box shows and hides the sockets' axes", (assert) => {
    const box = holder.querySelector('label.option input[type="checkbox"]');
    box.checked = true;
    box.dispatchEvent(new Event("change"));
    assert.true(rig.axesVisible);
  });

  QUnit.test("a bone's name is shown as text and never as HTML", (assert) => {
    tree.nodes[1].short = "<img src=x onerror=alert(1)>";
    panel.show(rig, tree);
    assert.strictEqual(holder.querySelector("img"), null);
    assert.ok(holder.textContent.includes("<img src=x"));
  });

  QUnit.test("clear says why there is nothing to attach to, and chosen bones are then ignored", (assert) => {
    panel.clear("No skeleton here.");
    assert.strictEqual(holder.textContent, "No skeleton here.");
    panel.setChosen(3);
    assert.strictEqual(holder.textContent, "No skeleton here.");
  });
});
