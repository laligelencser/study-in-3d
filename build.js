// Joins src/ into one page.  node build.js
//   index.html          runs on its own (open through any static server)
//   dist/artifact.html  the same page without the doctype/meta lines, for publishing as an artifact
const fs = require('fs'), path = require('path');
const r = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const has = f => fs.existsSync(path.join(__dirname, 'src', f));
// the model-first look of a subject: focus-<name>.css, focus-<name>.js (texts are added inside it with LANG.add)
const LOOKS = ['seasons', 'matter', 'plates', 'immune'];
const lookCss = LOOKS.filter(n => has('focus-' + n + '.css')).map(n => r('focus-' + n + '.css')).join('\n');
const lookJs = n => (has('focus-' + n + '.js') ? ['<script>', r('focus-' + n + '.js'), '</script>'] : []);
const page = [
  '<title>Study in 3D</title>',
  '<meta name="claude:viewport-fit-sides" content="cover">',
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700&display=swap">',
  '<style>', r('style.css'), lookCss, '</style>',
  r('body.html'),
  '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>',
  '<script>', r('lang.js'), '</script>',
  '<script>', r('shell.js'), '</script>',
  '<script>', r('fxkit.js'), '</script>',
  '<script>', r('geo.js'), '</script>',
  '<script>', r('pump.js'), '</script>',
  '<script>', r('app.js'), '</script>',
  '<script>', r('game.js'), '</script>',
  '<script>', r('focus.js'), '</script>',
  '<script>', r('land.js'), '</script>',
  '<script>', r('seasons.js'), '</script>', ...lookJs('seasons'),
  '<script>', r('matter.js'), '</script>', ...lookJs('matter'),
  '<script>', r('plates.js'), '</script>', ...lookJs('plates'),
  '<script>', r('immune-sim.js'), '</script>',
  '<script>', r('immune-body.js'), '</script>',
  '<script>', r('immune.js'), '</script>', ...lookJs('immune'), ''
].join('\n');
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'artifact.html'), page);
fs.writeFileSync(path.join(__dirname, 'index.html'),
  '<!doctype html>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' + page);
console.log('built index.html and dist/artifact.html (' + Math.round(page.length / 1024) + ' KB)');
