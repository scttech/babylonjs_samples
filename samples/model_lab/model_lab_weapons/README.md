# Model Lab: Weapons

<img src="../assets/images/model_lab_logo_small.webp" alt="GLB Model Lab" width="360">

Step 6 of the [Model Lab](../README.md) series. Builds on [Model Lab: Sockets](../model_lab_sockets/README.md). A **weapon** is a shape *and* a way of being held, kept together in a table: a sword, an axe, a spear, a shield and a rock, each with a **grip** (where the hand goes and which way it points), a **stance** (one hand, two hands, shield arm, carried) and whether it can be thrown. Choose one for the main hand or the off hand from menus that offer only what fits; a weapon that does not fit is refused with a sentence that says why. **Change which hand is the main one** and the weapons move to the other hands with their grips **mirrored**. A **spear takes both hands**, and the panel says how far the off hand is from its second grip. **Throw a rock** and it leaves the hand from where it is and arcs away.

This sample is also a [step-by-step tutorial](TUTORIAL.md) that explains how it was made, with a list of the words it uses at the start. Run `node reset-tutorial.js` to return this folder to the Sockets sample, to work through the changes yourself.

The page loads model files, so it needs a **web server**: run `npx serve` in the repo root and open the sample through `http://localhost`.

**A weapon says how it is held.** The grip, the second grip and the stance are data with the weapon, in a table, so that "equip the spear" is one lookup and the rules (a spear takes both hands, a shield goes on the off arm) are checked in one place. Tests check the table itself: every grip is within the limits of an offset, and a second grip exists exactly when a weapon needs two hands.

**The characters have open hands, and no finger bones to close them.** The tutorial sets out what games do (grip poses on finger bones, swapping in a fist or a glove, hiding the gap with chunky handles, grip data, stance animations, IK for the second hand, an event that lets go of a thrown thing) and which of them apply here. This sample uses thick handles that fill the palm (a test checks it) and measures the gap that an animation or IK would close; a glove comes with the armour tutorials.

**The left-hand grip is a mirror, and the formula was found by trying everything.** The two hands' axes were measured: the left's y and z are the right's mirrored, and its x is the opposite of the mirrored x. That gives position `(-x, y, z)` and rotation `(rx, -ry, -rz)`. A test tries all **64** ways of reversing the signs on a grip that turns about every axis, measures how far four points of the sword land from the mirror image of the right-hand sword, and finds that the formula is the best by a clear margin. The model's hands are mirrors only to within a few degrees, so a sword tip is still about 5 cm from the exact mirror point (10 cm without mirroring), and the tests say exactly that.

**A rig can be given a library.** The rig of the last sample built its props from one table. It now takes anything that can say whether it has a thing and make it, so the weapons use the same sockets. It defaults to the props, and a test shows that nothing that used it changed.

**A thrown thing is detached without a jump.** `detach` takes a prop out of its socket with `setParent(null)`, which keeps its place in the world; `Projectiles` then runs gravity, velocity and a floor, with a closed-form check (`p + v t + g t²/2`) against stepping in small steps.

**Vehicles are the same idea turned round.** The tutorial ends with a sketch of how the same pattern works for a character on a motorcycle: data about the seat, the grips and the pegs on the vehicle, the character attached to the vehicle (the other way round), a sitting pose, and IK to reach the handlebars of different bikes. It is expanded, with grip poses on finger bones, in a later advanced tutorial that needs models with more articulation.

## Key code

```js
function mirrorOffset(offset) {
  return {
    position: { x: -offset.position.x, y: offset.position.y, z: offset.position.z },
    rotation: { x: offset.rotation.x, y: -offset.rotation.y, z: -offset.rotation.z },
    scale: offset.scale,
  };
}
```

## Controls

- **Right-handed / Left-handed** picks the main hand; the menus for the **main hand** and the **off hand** offer what fits
- **Throw** lets go of a rock, an axe or a spear
- **Show where the hands go**: a mark for each hand, **blue for the main hand and orange for the off hand** (with a spear, orange is where the off hand should be)
- **Put everything down** empties both hands
- **Space** takes a screenshot
