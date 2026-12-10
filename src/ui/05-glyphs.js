const glyphNames='move,reveal,force,brace,token,secure,recall,search,heal,guide,turn,shore,sense,repel,torch,close,menu,party,book,log,gate,trap,warp,left,right,sound,bolt,skull,mark'.split(',');
function glyph(name){
  const index=glyphNames.indexOf(name);
  if(index<0)return '';
  return `<span class="glyph" aria-hidden="true" style="--gx:${index%6*20}%;--gy:${Math.floor(index/6)*25}%"></span>`;
}
