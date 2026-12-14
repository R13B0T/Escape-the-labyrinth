#!/usr/bin/env node
// Builds the single-file, offline iPad game: Escape-the-Labyrinth.html
// Art comes from assets/<slot>.(webp|png|jpg), so replacement artwork only needs the same file names.
'use strict';
const fs=require('fs'),path=require('path');
const root=__dirname,src=path.join(root,'src');
const read=f=>fs.readFileSync(path.join(src,f),'utf8');

const types={'.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg'};
const art={};
for(const file of fs.readdirSync(path.join(root,'assets'))){
  const ext=path.extname(file).toLowerCase();
  if(!types[ext])continue;
  art[path.basename(file,ext)]=`data:${types[ext]};base64,`+fs.readFileSync(path.join(root,'assets',file)).toString('base64');
}
const missing=new Set();
// CSS and board sprites share the same embedded file, even offline.
const css=read('styles.css').replace(/url\(\{\{art:([a-z0-9-]+)\}\}\)/g,(_,name)=>{
  if(!art[name]){missing.add(name);return '';}
  return `var(--art-${name})`;
});
const uiFiles=fs.readdirSync(path.join(src,'ui')).filter(f=>f.endsWith('.js')).sort();
const ui="document.addEventListener('DOMContentLoaded',()=>{'use strict';\n"+uiFiles.map(f=>`// ---- ${f}\n`+read('ui/'+f)).join('\n')+"\n});";
// Use functions as replacements so `$` sequences in the code are left alone.
const html=read('template.html')
  .replace(/\{\{art:([a-z0-9-]+)\}\}/g,(_,name)=>art[name]??'')
  .replace('{{css}}',()=>css)
  .replace('{{artwork}}',()=>'globalThis.labyrinthArtwork='+JSON.stringify(art)+`;
for(const [slot,uri] of Object.entries(globalThis.labyrinthArtwork)){
  document.documentElement.style.setProperty('--art-'+slot,'url("'+uri+'")');
}`)
  .replace('{{engine}}',()=>read('engine.js'))
  .replace('{{ui}}',()=>ui);
const out=path.join(root,'Escape-the-Labyrinth.html');
const buildId=require('node:crypto').createHash('sha256').update(html).digest('hex').slice(0,8);
fs.writeFileSync(out,html.replace('{{buildId}}',buildId));
if(missing.size)console.warn('Missing art slots:',[...missing].join(', '));
console.log(`Built ${path.relative(root,out)} (${(html.length/1024/1024).toFixed(2)} MB, ${Object.keys(art).length} images)`);
