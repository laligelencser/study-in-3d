# Study in 3D

Interactive 3D study models in one page, to show the idea of learning a subject by handling a model of it.

- **Open Heart Lab** (biology, ages 12 to 15): turn the heart, cut it open, slow the heartbeat, follow the blood, click-the-part quiz.
- **The immune system** (biology, ages 12 to 15): a see-through whole body shows which organs take part (bone marrow, lymph nodes, spleen, thymus, blood, the thermostat in the brain), and a close-up shows the cells at work. Germs get in through a wound in the hand (two bacteria) or with the air (a bacterium and a virus that hides inside the cells of the airways). Three lines of defence: big eaters in the tissue, neutrophils from the blood, and antibodies and killer T cells made to fit one germ. A second infection, or one after a vaccine, is over before there is a fever.
- **Tilted Earth Lab** (geography, ages 10 to 13): move the date, the tilt and a pin on the globe to find out why we have seasons; challenges are answered by changing the model.
- **States of Matter Lab** (physics, ages 10 to 14): heat or cool a box of water molecules and watch ice melt and water boil, with a live heating curve.
- **Moving Plates Lab** (geography, ages 11 to 14): push two plates together, pull them apart or slide them past each other, and watch fold mountains, volcanoes, trenches and new sea floor form over millions of years.

Files:

- `src/lang.js` is the language layer: the page is written in English and shown in Hungarian by default (Magyar / English switch). Add or fix translations there; texts with numbers inside go in `RULES`.
- `src/shell.js` switches between subjects (`#heart`, `#immune`, `#seasons`, `#matter`, `#plates` in the address). Every subject opens in the model-first look; `#<subject>-classic` is the earlier page with the dock and side panel.
- `src/fxkit.js` holds the shared parts of the model-first look: the model fills the window, controls sit on the model, one short caption is tied to what is chosen, a few whole-model switches live in one menu, and tasks are done on the model (a wrong try is told why not). Each subject's look is `src/focus.js` (heart) or `src/focus-<subject>.js` + `.css`, with its Hungarian texts added through `LANG.add`.
- `src/geo.js` builds the heart in code (signed-distance shapes meshed with surface nets); `src/app.js` is the heart scene, tour and quiz.
- `src/seasons.js` is the Earth and Sun model, the warmth layer (a simple sunshine-based temperature model, same for every longitude) and the Tilt the Earth game (Game tab: only the tilt is yours, the year runs by itself); `src/land.js` holds simplified Natural Earth coastlines (made by `tools/make-land.js`).
- `src/matter.js` is the States of Matter Lab (`#matter`): water molecules in a closed box on a heater. A heating curve for 1 g of water sets the temperature and how much is ice, water and steam; the molecules follow (ice on a lattice, water and steam as simple particles).
- `src/immune-sim.js` is the immune model with no drawing in it: germs that divide, resident macrophages, neutrophils called by an alarm signal, dendritic cells that carry a piece of the germ to the lymph node, B cells with one catcher shape each, clones, antibodies and memory; and for the virus, lining cells that are taken over and killer T cells that destroy them. Four germs, two ways in (wound or airways), one place at a time. `src/immune.js` draws the close-up (skin with a wound or the lining of the airways with mucus and cilia, tissue, a blood vessel, a lymph node); `src/immune-body.js` draws the whole body from the same model (organs, blood and lymph vessels, and dots for signals, cells and antibodies on their way); `src/focus-immune.js` is its page: this subject exists in the model-first look only (`#immune`). `node tools/test-immune.js` checks the story the model tells over 24 random bodies, at the time step of the page: a first infection brings fever and takes about nine days, a second one or one after a vaccine is gone in a day or three without fever.
- `src/plates.js` is the Moving Plates Lab (`#plates`): a block of crust and mantle with two plates, each ocean or continent, moving together, apart or past each other. Everything is a function of how far the plates have moved (speed x time), so the time slider works both ways. The ground is a height field; the cut face is drawn on a canvas and used as a texture. Scale: 200 km per unit along the ground, 4 km per unit of height.
- `node build.js` joins `src/` into `index.html` (standalone) and `dist/artifact.html` (for publishing). three.js r128 comes from cdnjs.
- `src/pump.js` is the blood-flow model behind the heart game (Be the Heart, the Play tab); `src/game.js` is its levels, HUD and controls.
- `node tools/test-pump.js` runs scripted players through the four game levels, to balance star thresholds without playing.
- `node tools/test-geo.js` checks the heart anatomy: closed mesh, two separate circuits, valves seal, paths stay in blood.

Serve the folder with any static server and open `index.html`.
