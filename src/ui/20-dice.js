const pipMasks=[0,16,257,273,325,341,365];
function dieFace(roll,label){
 return `<span class="rolled" data-roll="${roll}" aria-label="${escapeHtml(label)} ${roll}"><span class="die-shadow" aria-hidden="true"></span><span class="die-block" aria-hidden="true">${Array.from({length:9},(_,i)=>`<i class="${pipMasks[roll]&(1<<i)?'pip-on':''}"></i>`).join('')}</span><span class="die-label">${escapeHtml(label)} <strong>${roll}</strong></span></span>`;
}
function paintDie(node,value){
 const block=node.querySelector('.die-block');
 [...block.children].forEach((pip,i)=>pip.classList.toggle('pip-on',Boolean(pipMasks[value]&(1<<i))));
 node.querySelector('strong').textContent=value;
}
