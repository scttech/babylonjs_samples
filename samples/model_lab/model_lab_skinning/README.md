# Model Lab: Skinning

<img src="../assets/images/model_lab_logo_small.webp" alt="GLB Model Lab" width="360">

Step 7 of the [Model Lab](../README.md) series. Builds on [Model Lab: Weapons](../model_lab_weapons/README.md). A weapon follows one bone; **armour has to bend with the body**. This sample puts on a helmet, a chest plate, two pauldrons, two bracers and two gloves, each **fitted to the body** by measuring the region of the body that it covers, and **bound to the same skeleton** by copying the weights of the nearest points of the body, so that it follows every clip and sequence with no code running. Choose a bone and tick **Show how this bone pulls on the body** and the body is painted as a **heat map**: blue where the bone has no pull, red where it has all of it, fading across the joints. The gloves cover the characters' open hands, which is the "swap the hand" answer from the Weapons tutorial.

This sample is also a [step-by-step tutorial](TUTORIAL.md) that explains how it was made, with a list of the words it uses at the start. Run `node reset-tutorial.js` to return this folder to the Weapons sample, to work through the changes yourself.

The page loads model files, so it needs a **web server**: run `npx serve` in the repo root and open the sample through `http://localhost`.

**What the real body says.** One mesh, 16,428 points, up to four bones pulling on each (1,200 points have one, 7,129 two, 3,535 three and 4,564 four), and the weights of every point add up to 1. Three surprises, each with a test: the points are in **metres** though the bones are in centimetres (the inverse bind matrices carry the hundred), the right hand's points are on the **negative x** side (the body is in the same mirror as the rest of the model), and the **bounding box** Babylon.js keeps for a skinned mesh is not where the bones put the points, so each piece of armour is marked "never leave me out" (`alwaysSelectAsActiveMesh`).

**Weights are copied from the nearest body point, from the piece's own region only.** Any shape, from anywhere, can be bound to a skeleton that it was not made for this way (modelling tools call it a data transfer). It is limited to the points that the piece's bones mostly move, so that a chest plate beside an arm cannot pick up the arm's weights. The weights jump where the nearest point changes, where hand-painted weights would be smooth, and the panel reports the fit of each piece in centimetres (a glove about 2 cm on average, the chest plate about 4.5).

**Shapes are fitted with no measuring.** The region is found from the weights, a box that suits it is found from its points (the long way is the direction in which they are most spread out), a few stray points at each end are ignored (the knot of hair on top of the head), and a dome, a tube or an egg is stretched to fit.

**A test proves the armour bends.** The skinning sum is done on the processor (the graphics card's cannot be read) at two moments of a punch: the hand moves about 54 cm, the glove about 52, and they differ by under 2 cm. A trap found on the way is in the tutorial: a clone shares its points with the mesh it came from, so skinning a clone skins the original unless `makeGeometryUnique()` is called first.

## Key code

```js
function transferWeights(points, skin, candidates) {
  // for each new point: the nearest of the candidates, and its four bones and weights
}
```

## Controls

- **Tick a piece** to put it on, untick to take it off; **Thickness** changes the gap from the body; **Take it all off**
- **Choose a bone** (click a joint, or a name in the list) and tick **Show how this bone pulls on the body** for the heat map
- Play a clip or a sequence to see the armour bend; hold a weapon to see a glove around its handle
- **Space** takes a screenshot
