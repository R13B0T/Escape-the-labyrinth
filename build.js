// Single offline file for GitHub Pages, the Home Screen and downloads.
'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto');
const read = (name, enc = 'utf8') => fs.readFileSync(path.join(__dirname, name), enc);
const folder = 'src/isles/';
const scripts = fs
  .readdirSync(path.join(__dirname, folder))
  .filter((f) => f.endsWith('.js'))
  .sort();
const files = {
  styles: read(folder + 'styles.css'),
  engine: read('src/engine.js'),
  scripts: scripts.map((f) => '// ' + f + '\n' + read(folder + f)).join('\n'),
  licenses: read('assets/isles/cinzel.txt') + '\n' + read('assets/isles/dmsans.txt'),
};
const html = read(folder + 'index.html')
  .replace(/@(styles|engine|scripts|licenses)@/g, (_, n) => files[n])
  .replace(/@([a-z-]+\.mp3)@/g, (_, file) => read('assets/music/' + file, 'base64'))
  .replace(/@([a-z0-9-]+\.(webp|ttf|png))@/g, (_, file, ext) => {
    const dir =
      file.startsWith('item-') || ['app-icon.png', 'treasures.webp', 'minotaur.webp'].includes(file)
        ? 'assets/'
        : 'assets/isles/';
    return 'data:' + (ext === 'ttf' ? 'font/ttf' : 'image/' + ext) + ';base64,' + read(dir + file, 'base64');
  });
const id = crypto.createHash('sha256').update(html).digest('hex').slice(0, 8);
fs.writeFileSync(path.join(__dirname, 'Escape-the-Labyrinth.html'), html.replace('@version@', id));
console.log('Built', id);
