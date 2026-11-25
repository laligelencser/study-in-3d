# Open Heart Lab

An interactive 3D heart for lower secondary biology (ages 12 to 15): turn it, cut it open, slow the heartbeat,
follow the blood, then take a click-the-part quiz.

- `src/geo.js` builds the whole heart in code (signed-distance shapes meshed with surface nets). No model file.
- `src/app.js` is the scene, heartbeat, blood cells, labels, tour and quiz (three.js r128 from cdnjs).
- `node build.js` joins `src/` into `index.html` (standalone) and `dist/artifact.html` (for publishing).
- `node tools/test-geo.js` checks the anatomy: closed mesh, two separate circuits, valves seal, paths stay in blood.

Serve the folder with any static server and open `index.html`.
