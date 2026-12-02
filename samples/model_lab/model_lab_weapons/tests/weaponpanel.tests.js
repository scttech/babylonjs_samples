QUnit.module("the words of the weapon readouts", () => {
  QUnit.test("stanceText says what a weapon is and how it is held, and says so when nothing is held", (assert) => {
    assert.strictEqual(stanceText(findWeapon("spear")), "Spear: two hands");
    assert.strictEqual(stanceText(findWeapon("shield")), "Shield: shield arm");
    assert.strictEqual(stanceText(null), "Nothing held");
  });

  QUnit.test("gapText says how far the off hand is, and what it takes to close it", (assert) => {
    const text = gapText(0.456, findWeapon("spear"));
    assert.ok(text.includes("0.46 m") && text.includes("spear") && text.includes("IK"), text);
  });

  QUnit.test("gapText says nothing when there is no gap to speak of", (assert) => {
    assert.strictEqual(gapText(null, findWeapon("spear")), null);
    assert.strictEqual(gapText(0.4, null), null);
  });
});

QUnit.module("WeaponPanel", (hooks) => {
  let engine, scene, container, tree, loadout, projectiles, holder, panel;
  hooks.beforeEach(async () => {
    engine = new BABYLON.NullEngine();
    scene = new BABYLON.Scene(engine);
    new BABYLON.ArcRotateCamera("camera", 0, 1, 5, BABYLON.Vector3.Zero(), scene);
    ({ container } = await loadModelFile(scene, "../assets/characters/fire.glb"));
    showModel(container);
    tree = boneTree(container.skeletons[0]);
    loadout = new Loadout(new SocketRig(scene, container.skeletons[0], tree, WEAPON_LIBRARY), tree);
    projectiles = new Projectiles(scene);
    holder = document.createElement("div");
    panel = new WeaponPanel(holder);
    panel.show(loadout, projectiles);
  });
  hooks.afterEach(() => {
    projectiles.clear();
    loadout.dispose();
    scene.dispose();
    engine.dispose();
  });

  const labels = (menu) => [...menu.options].map((option) => option.textContent);
  const buttonNamed = (text) => [...holder.querySelectorAll("button")].find((button) => button.textContent === text);

  QUnit.test("offers both hands, and each menu offers only the weapons that fit its slot", (assert) => {
    assert.strictEqual(holder.querySelector('select[aria-label="Which hand is the main hand"]').options.length, 2);
    assert.deepEqual(labels(panel.menus.main.menu), ["(nothing)", "Sword", "Axe", "Spear", "Rock"]);
    assert.deepEqual(labels(panel.menus.off.menu), ["(nothing)", "Sword", "Axe", "Shield", "Rock"]);
  });

  QUnit.test("each slot says which hand it is", (assert) => {
    assert.strictEqual(panel.menus.main.label.textContent, "Main (right)");
    assert.strictEqual(panel.menus.off.label.textContent, "Off (left)");
  });

  QUnit.test("choosing a weapon from a menu equips it, and the readout says how it is held", (assert) => {
    panel.menus.main.menu.value = "sword";
    panel.menus.main.menu.dispatchEvent(new Event("change"));
    assert.strictEqual(loadout.weaponIn("main").id, "sword");
    assert.strictEqual(panel.stance.textContent, "Sword: one hand");
  });

  QUnit.test("choosing (nothing) puts the weapon down", (assert) => {
    panel.choose("main", "axe");
    panel.menus.main.menu.value = "";
    panel.menus.main.menu.dispatchEvent(new Event("change"));
    assert.strictEqual(loadout.weaponIn("main"), null);
  });

  QUnit.test("a weapon that is refused says why, and the menu goes back to what is held", (assert) => {
    panel.choose("main", "spear");
    panel.menus.off.menu.value = "sword";
    panel.menus.off.menu.dispatchEvent(new Event("change"));
    assert.ok(panel.note.textContent.includes("Both hands"), panel.note.textContent);
    assert.strictEqual(panel.menus.off.menu.value, "");
    assert.strictEqual(loadout.weaponIn("off"), null);
  });

  QUnit.test("a weapon that is accepted clears the old message", (assert) => {
    panel.choose("main", "spear");
    panel.choose("off", "sword");
    panel.choose("main", "sword");
    assert.strictEqual(panel.note.textContent, "");
  });

  QUnit.test("changing which hand is the main one moves the weapons, and the labels follow", (assert) => {
    panel.choose("main", "sword");
    const hand = holder.querySelector('select[aria-label="Which hand is the main hand"]');
    hand.value = "left";
    hand.dispatchEvent(new Event("change"));
    assert.strictEqual(loadout.handedness, "left");
    assert.strictEqual(panel.menus.main.label.textContent, "Main (left)");
    assert.strictEqual(loadout.weaponIn("main").id, "sword");
  });

  QUnit.test("with a two-handed weapon, it says how far the off hand is from the second grip", (assert) => {
    panel.choose("main", "spear");
    assert.ok(panel.gap.textContent.includes("second grip"), panel.gap.textContent);
    panel.choose("main", "sword");
    assert.strictEqual(panel.gap.textContent, "");
  });

  QUnit.test("the throw button can be pressed only for a weapon that can be thrown", (assert) => {
    assert.true(panel.throwButtons.main.disabled);
    panel.choose("main", "sword");
    assert.true(panel.throwButtons.main.disabled);
    panel.choose("main", "rock");
    assert.false(panel.throwButtons.main.disabled);
  });

  QUnit.test("throwing lets go of the rock, which flies, and the hand is empty", (assert) => {
    panel.choose("main", "rock");
    panel.throwButtons.main.click();
    assert.strictEqual(loadout.weaponIn("main"), null);
    assert.strictEqual(projectiles.items.length, 1);
    assert.strictEqual(panel.menus.main.menu.value, "");
    assert.true(panel.throwButtons.main.disabled);
  });

  QUnit.test("the marks box says what the colours mean: one for each hand", (assert) => {
    const words = holder.querySelector('label.option span').textContent;
    assert.ok(words.includes("blue: main hand") && words.includes("orange: off hand"), words);
  });

  QUnit.test("the marks box shows where the hands go", (assert) => {
    panel.choose("main", "spear");
    const box = holder.querySelector('label.option input[type="checkbox"]');
    box.checked = true;
    box.dispatchEvent(new Event("change"));
    assert.true(loadout.markers);
  });

  QUnit.test("put everything down empties both hands", (assert) => {
    panel.choose("main", "sword");
    panel.choose("off", "shield");
    buttonNamed("Put everything down").click();
    assert.strictEqual(loadout.weaponIn("main"), null);
    assert.strictEqual(loadout.weaponIn("off"), null);
  });

  QUnit.test("clear says why there is nothing to hold with, and refresh then does nothing", (assert) => {
    panel.clear("No skeleton here.");
    assert.strictEqual(holder.textContent, "No skeleton here.");
    panel.refresh();
    assert.strictEqual(holder.textContent, "No skeleton here.");
  });
});
