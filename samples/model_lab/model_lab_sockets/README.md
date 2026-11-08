# Model Lab: Sockets

<img src="../assets/images/model_lab_logo_small.webp" alt="GLB Model Lab" width="360">

Step 5 of the [Model Lab](../README.md) series. Builds on [Model Lab: Sequencer](../model_lab_sequencer/README.md). A **socket** is a place on a bone where something can be held. Choose a bone (the right hand, the head, the back, or any bone, or click a joint on the model) and a prop (a stick, a pointer, a cube, a plate), press **Attach**, and the prop is in the hand, and **stays there** through every clip and every sequence. Seven sliders move it (in metres), turn it (in degrees) and resize it; a switch draws each socket's x, y and z axes (red, green, blue); and a readout says what space the chosen bone is in.

This sample is also a [step-by-step tutorial](TUTORIAL.md) that explains how it was made, with a list of the words it uses at the start. Run `node reset-tutorial.js` to return this folder to the Sequencer sample, to work through the changes yourself.

The page loads model files, so it needs a **web server**: run `npx serve` in the repo root and open the sample through `http://localhost`.

**A socket is three objects, one inside the next**: the bone's transform node, a *socket* that is fixed to it, a *holder* that carries the offset, and the *prop*. A parent carries its children, so nothing follows the bone: that is all that attaching is.

**The bones are in a hundredth, and in a mirror.** The characters are made in centimetres and their root is scaled to 0.01, so a prop a metre long put straight on a bone is a centimetre long. And every glTF model is loaded under a `__root__` that the loader adds, with a scale of `1, 1, -1` (glTF is right-handed and the scene is left-handed), so everything inside is mirrored. A bone's world scale reads `0.01, -0.01, 0.01` and the determinant of its world matrix is negative. The cat model, which is not scaled at all, reads `1, -1, 1`: mirrored just the same. A socket undoes both, with a scale of a hundred and a minus on z, and the tests check each part: the length of a stick before (1 cm) and after (1 m), the determinant before and after, which side a plate's knob is on, and where the mirror comes from, by climbing from a bone up through its parents to `__root__`. The panel shows the numbers for any bone of any model.

**A socket's y axis is the bone's y axis**, which in these hands points along the fingers; the hands are mirror images of each other, so a prop with the same offset is not in the same place in both.

**Places are found by name, and more than one name.** *Right hand* is `RightHand` (Mixamo) or `hand.R` (a Blender rig) and so on, from a table, so a model that was not made in Mixamo still has its common places. A model that has no bone for a place (the cat has no hands) simply does not offer it.

**Offsets are in metres, whatever the bone is scaled to**, because the holder is inside a socket that has cancelled the bone's scale. A test moves a prop 0.2 and measures 0.2 metres.

## Key code

```js
function compensation(worldScale, mirrored) {
  const part = (value) => 1 / (Math.abs(value) > 1e-9 ? Math.abs(value) : 1);
  return { x: part(worldScale.x), y: part(worldScale.y), z: (mirrored ? -1 : 1) * part(worldScale.z) };
}
```

## Controls

- Choose a place (or **click a joint**, or a name in the bones list), a prop, and **Attach**
- Click a bone's name in the list of what is attached to **adjust** it: three sliders to move, three to turn, one for size, and a reset
- **Show the sockets' axes** to see which way is which
- The menu in each row swaps the prop; `x` takes it away
- **Space** takes a screenshot
