const actionGuide={
 escape:['gate','Leave the labyrinth','1 AP','Stand on the open gate and spend 1 AP to get this explorer out. Each explorer leaves individually.'],
 move:['move','Move','1 AP','Follow a connected passage into the adjacent revealed tile.'],
 reveal:['reveal','Reveal','1 AP','Uncover the next tile through an exit. Your explorer stays put.'],
 force:['force','Force a crossing','3 AP','Get through a blocked edge once. Bank AP across turns toward the same crossing.'],
 brace:['brace','Brace a passage','1 AP each','Any explorer can start. While a teammate shares your tile, select the blocked adjacent tile and pay 1 AP. A different explorer on either end of that edge can select the other tile and pay 1 AP to finish. Finishing reveals the destination and opens both directions through future rotations. Crossing costs 1 AP. A collapse at either end breaks the passage.'],
 place:['token','Place a token','1 AP','Spend one of your tokens on your current pedestal. Use two different owners unless one explorer holds both remaining tokens for the final pedestal.'],
 secure:['secure','Place tokens together','1–3 AP','Stand with a teammate on a pedestal. Pay 1 AP for each token placed and 1 extra AP to clear any Minotaur. You can bank AP for this action.'],
 recall:['recall','Recall a token','1 AP','From Items, recall one of your tokens from anywhere. A secured pedestal becomes unsecured. Its other token stays in place. An open gate stays open.'],
 search:['search','Search','1 AP','Search your corridor once per game, even if the search fails. Draw on 2, 4, or 6. The Treasure Hunter draws on 3–6.'],
 rescue:['heal','Rescue','2 AP','Restore a downed teammate sharing your tile to 2 health. Another hit to a downed explorer can lose that explorer.'],
 guide:['guide','Guide a teammate','1 AP','Control Freak selects a teammate on the same or an adjacent tile, then a connected destination beside them. Pay when they move.'],
 heal:['heal','Heal','1 AP','Medic restores 2 health on the same or an adjacent tile, or 1 down a straight connected corridor. Can revive a downed explorer.'],
 hack:['turn','Hack','1 AP','Once per turn, Hacker rotates their tile or a revealed adjacent tile by 90° or 180° clockwise.'],
 shore:['shore','Shore up','Free','Engineer protects their tile and all surrounding tiles, including diagonals, from the maze’s rotations and collapse until their next turn. The teal border marks the area.'],
 sense:['sense','Second sight','Free','Cursed reveals one adjacent hidden tile through a wall each turn.'],
 curse:['turn','Choose a curse rotation','Free','After Cursed enters a tile, choose which way to turn it 90° before continuing.'],
 hunter:['repel','Hunter’s repellent','1 AP','Roll 3–6 to drive off a Minotaur on your tile or next to you. The large one moves away and a roaming one leaves the board. The power is reusable.']
};
const itemGlyphs={Pick:'force',Torch:'torch',Repellent:'repel',Medpac:'heal','Rotate Tile':'turn',[curse]:'token'};
const itemCards={
 Pick:{slot:'item-pick',type:'Excavation tool'},
 Torch:{slot:'item-torch',type:'Light source'},
 Repellent:{slot:'item-repellent',type:'Ward'},
 Medpac:{slot:'item-medpac',type:'Medicine'},
 'Rotate Tile':{slot:'item-rotate',type:'Maze tool'},
 [curse]:{slot:'item-idol',type:'Cursed relic'}
};
const itemGuide={
 Pick:'Open a permanent passage into an adjacent revealed tile and cross it for 1 AP. It stays open through rotations and breaks if either endpoint collapses.',
 Torch:'Reveal any hidden tile without moving. A trap on it stays hidden until an explorer steps on it.',
 Repellent:'Drive off a Minotaur on your tile or next to you. The large one moves away and a roaming one leaves the board.',
 Medpac:'Restore 2 health to everyone on your tile, including downed explorers, up to 5 health.',
 'Rotate Tile':'Turn your tile or a revealed adjacent tile 90° or 180° clockwise.',
 [curse]:'Triggers when found. Start your next turn with 1 fewer AP, to a minimum of 1, then discard the curse.'
};
const actionIcons={...Object.fromEntries(Object.entries(actionGuide).map(([type,[icon]])=>[type,icon])),
 'guide-to':'guide',cancel:'close',pick:'force',torch:'torch','rotate-item':'turn',medpac:'heal',repellent:'repel'};
function searchStatus(tile){
 if(player().pos!==selected)return '';
 if(!player().hp)return 'Revive this explorer to search.';
 if(tile.kind!=='floor')return 'You can search corridor tiles.';
 if(tile.searched)return 'Searched';
 return '';
}
function abilityDialog(){
 const p=player(),id=state.active;
 showDialog(`<div class="sheet-heading"><h2>${roles[p.role][0]}</h2><button class="icon-btn" id="close-ability" aria-label="Close ability">${glyph('close')}</button></div>
 <div class="role-guide"><section>${portrait(p.role,color(id))}<div><strong>${escapeHtml(p.name)}</strong><p>${roles[p.role][1]}</p><p>${roleDirections[p.role]}</p></div></section></div>
 <div class="buttons"><button class="quiet" id="all-roles">All characters</button><button class="gold" id="return-ability" autofocus>Back to map</button></div>`);
 $('dialog').classList.add('guide-sheet');
 $('close-ability').onclick=$('return-ability').onclick=()=>$('dialog').close();
 $('all-roles').onclick=()=>fieldGuide('roles');
}
function fieldGuide(tab='actions',priority=[]){
 const tabs=[['actions','Actions'],['roles','Characters'],['items','Items'],['rules','Rules']];
 const tabButtons=tabs.map(([id,label])=>`<button class="quiet ${tab===id?'is-selected':''}" data-guide="${id}" aria-pressed="${tab===id}">${label}</button>`).join('');
 let content;
 if(tab==='actions'){
   const preferred=new Set(priority);
   const entries=Object.entries(actionGuide).sort(([a],[b])=>Number(preferred.has(b))-Number(preferred.has(a)));
   content=`<p class="hint">Bracing opens a blocked passage permanently. Shore Up is the Engineer’s ability to protect nearby tiles from rotations and collapse.</p><div class="guide-grid">${entries.map(([, [icon,label,cost,description]])=>`<article><span class="guide-icon" aria-hidden="true">${glyph(icon)}</span><div><h3>${label} <small>${cost}</small></h3><p>${description}</p></div></article>`).join('')}</div>`;
 }else if(tab==='roles'){
   content=`<div class="guide-grid">${roles.map(([role,power],id)=>`<article>${portrait(id,'var(--gold)')}<div><h3>${role}</h3><p>${power}</p><p class="hint">${roleDirections[id]}</p></div></article>`).join('')}</div>`;
 }else if(tab==='items'){
   content=`<div class="guide-grid">${Object.entries(itemGuide).map(([item,description])=>`<article><span class="guide-icon" aria-hidden="true"><img class="guide-relic" src="${art(itemCards[item].slot)}" alt=""></span><div><h3>${item} <small>${item===curse?'On draw':'1 AP · single use'}</small></h3><p>${description}</p></div></article>`).join('')}</div>`;
 }else{rulesDialog();return;}
 showDialog(`<div class="sheet-heading"><h2>Field guide</h2><button class="icon-btn" id="close-field-guide" aria-label="Close field guide" autofocus>${glyph('close')}</button></div><div class="guide-tabs">${tabButtons}</div>${content}`);
 $('dialog').classList.add('guide-sheet');
 $('close-field-guide').onclick=()=>$('dialog').close();
 $('dialog-content').querySelectorAll('[data-guide]').forEach(button=>{button.onclick=()=>fieldGuide(button.dataset.guide);});
}
