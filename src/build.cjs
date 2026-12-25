const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const makeListing = require('./listing.cjs');

const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const encode = file => fs.readFileSync(path.join(__dirname, file)).toString('base64');
const script = code => code.replace(/<\/script/gi, '<\\/script');
const join = files => files.map(read).join('\n');

const app = esbuild.buildSync({
  stdin: {
    contents: join(['tree.js', 'ice.js', 'ornaments.js', 'camera.js',
                    'main.js', 'source.js', 'interact.js']),
    resolveDir: __dirname,
    loader: 'js'
  },
  minify: true,
  write: false,
  bundle: true,
  target: 'es2020',
  legalComments: 'none'
}).outputFiles[0].text;

const fontRoot = 'node_modules/@fontsource/playfair-display/';
const assets = {
  SOURCE: makeListing(read),
  AURORA: script(read('aurora.js')),
  FONT: encode(fontRoot + 'files/playfair-display-latin-500-italic.woff2'),
  AUDIO: encode('music.mp3'),
  APP: script(app),
  INTRO: script(read('intro.js')),
  CARDS: script(join(['cards.js', 'fallback.js'])),
  GESTURE: script(read('gesture.js')),
  CSS: join(['style.css', 'new.css']),
  LICENSE: join(['node_modules/three/LICENSE', fontRoot + 'LICENSE'])
};
const html = read('template.html').replace(/@@(\w+)@@/g, (_, key) => {
  if (!Object.hasOwn(assets, key)) throw new Error('Missing asset ' + key);
  return assets[key];
});
const output = path.resolve(__dirname, '../index.html');
fs.writeFileSync(output, html);
console.log(output, fs.statSync(output).size, 'bytes');
