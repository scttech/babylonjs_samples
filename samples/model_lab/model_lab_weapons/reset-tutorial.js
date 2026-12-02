// Resets this folder to the starting point of TUTORIAL.md so you can work
// through it again from the beginning.
//
//   node reset-tutorial.js          (asks for confirmation first)
//   node reset-tutorial.js --yes    (skips the confirmation)
//
// "The beginning" is the finished ../model_lab_sockets sample, with an empty placeholder for every
// new file the tutorial has you write. This overwrites your work in css/, js/ and tests/.
// It leaves index.html and tests.html (which already list the new files), TUTORIAL.md,
// README.md, and this script alone.
//
// Needs Node.js 16.7 or newer. No packages to install.

const fs = require("fs");
const path = require("path");
const readline = require("readline");

const here = __dirname;
const previous = path.join(here, "..", "model_lab_sockets");

// What the reset replaces, taken from the sample before this one. Everything else in this folder is left alone.
const RESET_PATHS = ["css", "js", "tests"];

// Files you write during the tutorial, restored as placeholders.
const PLACEHOLDERS = {
  "js/weapons.js": "// TODO: see TUTORIAL.md, Step 1.\n",
  "tests/weapons.tests.js": "// TODO: see TUTORIAL.md, Step 1.\n",
  "js/weaponmodels.js": "// TODO: see TUTORIAL.md, Step 2.\n",
  "tests/weaponmodels.tests.js": "// TODO: see TUTORIAL.md, Step 2.\n",
  "tests/library.tests.js": "// TODO: see TUTORIAL.md, Step 3.\n",
  "js/projectiles.js": "// TODO: see TUTORIAL.md, Step 4.\n",
  "tests/projectiles.tests.js": "// TODO: see TUTORIAL.md, Step 4.\n",
  "js/loadout.js": "// TODO: see TUTORIAL.md, Step 5.\n",
  "tests/loadout.tests.js": "// TODO: see TUTORIAL.md, Step 5.\n",
  "js/weaponpanel.js": "// TODO: see TUTORIAL.md, Step 6.\n",
  "tests/weaponpanel.tests.js": "// TODO: see TUTORIAL.md, Step 6.\n",
  "css/weapons.css": "/* TODO: see TUTORIAL.md, Step 7. */\n",
};

const confirm = (question) =>
  new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => {
      rl.close();
      resolve(/^y(es)?$/i.test(answer.trim()));
    });
  });

const reset = () => {
  for (const name of RESET_PATHS) {
    fs.rmSync(path.join(here, name), { recursive: true, force: true });
    fs.cpSync(path.join(previous, name), path.join(here, name), { recursive: true });
  }
  for (const [name, contents] of Object.entries(PLACEHOLDERS)) {
    const file = path.join(here, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, contents);
  }
};

const main = async () => {
  if (!fs.existsSync(previous)) {
    console.log("This tutorial starts from the finished model_lab_sockets sample, which should be next to this folder, and is not.");
    return;
  }
  if (!process.argv.includes("--yes")) {
    console.log("This will overwrite css/, js/ and tests/ in this folder");
    console.log("with the tutorial's starting point. Your changes there will be lost.");
    if (!(await confirm("Continue? (y/N) "))) {
      console.log("Cancelled. Nothing was changed.");
      return;
    }
  }

  reset();
  console.log("Done. Open TUTORIAL.md and start at Step 1.");
};

main();
