# Model Lab: Slots

<img src="../assets/images/model_lab_logo_small.webp" alt="GLB Model Lab" width="360">

Step 8 of the [Model Lab](../README.md) series. Builds on [Model Lab: Skinning](../model_lab_skinning/README.md). The character can hold things, wear things and now carry things, and this sample puts all of it in **slots**: head, chest, shoulders, forearms, hands, back, main hand and off hand. Each slot has a menu that offers only what belongs in it, and "equip this" has one answer whether the item is a helmet, a spear or a quiver. The **body is hidden under the armour** (the triangles that the armour covers are not drawn), and a whole outfit can be **saved to a file and loaded again**, on this character or another, without trusting the file.

This sample is also a [step-by-step tutorial](TUTORIAL.md) that explains how it was made, with a list of the words it uses at the start. Run `node reset-tutorial.js` to return this folder to the Skinning sample, to work through the changes yourself.

The page loads model files, so it needs a **web server**: run `npx serve` in the repo root and open the sample through `http://localhost`.

**One question, three answers.** The weapons (a `Loadout`), the armour (an `ArmourSet`) and the gear (a rig of sockets on the spine) each keep what they know. `Equipment` is a facade over them: it copies nothing, it asks them, so a change in the armour panel shows in the slots panel and the other way round. Two tables say what goes where: the slots, and the items (built from the tables of armour, gear and weapons that already exist, so no list is written twice).

**Hiding is by triangle.** A mesh is points and a list of triangles; you cannot take a point away, only stop drawing the triangles that use it. A triangle goes only if **all three** of its corners are covered (the helmet: 434 triangles, where "any one corner" would take 553 and leave a gap at the rim). A covered triangle is made degenerate (three times the same point) and not removed, so the list and the sub-meshes stay as they were. Only the points of the piece's **own region** are looked at: of the points inside the chest plate's tube, 106 of 635 are upper arms that the arm bones move by 0.59 on average, and hiding those would leave a hole in a raised arm. The helmet is a dome that stops a tenth below its middle, so the face is not under it. With all eight pieces on, 2,626 of the body's 10,366 triangles are hidden; the saving in speed is small (a flat triangle is still sent to the graphics card), and what it buys is that the body does not show through.

**Which way is back.** A socket on the spine has its own axes: x along the shoulders, y up, and z pointing **backward** (0, 0, -1) while the character faces +z. So a pack's offset is +0.16 m along z. A test measures it: 10 to 30 cm behind the spine.

**A saved file is not trusted.** `checkLoadout` takes anything and answers what it could use and a sentence for each thing it could not. A file that is wrong as a whole (not JSON, not a loadout, of a newer version, too long) loads nothing; a file that is wrong in one place loads everything else. Names such as `__proto__` and `constructor` find nothing, because slots are looked up by searching a table, and everything from the file is shown with `textContent`.

## Key code

```js
equip(slotId, itemId) {
  const reason = this.refusal(slotId, itemId);
  if (reason) return { ok: false, reason };
  // ... put it in the system that owns it: the loadout, the armour set, or the gear rig
}
```

## Controls

- **Menus under Slots**: choose an item for a slot; choose *(nothing)* to take it off
- **Hide the body under the armour**: on or off, and how many triangles it is hiding
- **Save loadout** writes `loadout.json`; **Load loadout...** reads one (and tells you what it left out)
- **Take everything off**
- **Space** takes a screenshot
