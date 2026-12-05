const dieSymbols='⚀⚁⚂⚃⚄⚅';
function dieFace(roll,label){
  return `<span class="rolled" data-roll="${roll}" aria-label="${label} ${roll}"><span aria-hidden="true">${dieSymbols[roll-1]}</span><span class="die-label">${label} <strong>${roll}</strong></span></span>`;
}
