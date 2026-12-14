// Pages serves a standalone HTML document. A fresh query bypasses an old
// home-screen URL without deleting any saves, preferences or campaign data.
const buildId=document.querySelector('meta[name="labyrinth-build"]').content;
function updateControl(){
  return /^https?:$/.test(location.protocol)?
    `<button class="refresh-game" id="refresh-game">${glyph('turn')} Update game <small>Build ${buildId}</small></button><p id="refresh-status" role="status" hidden></p>`:'';
}
function bindUpdate(){
  const button=$('refresh-game');
  if(!button)return;
  const status=$('refresh-status');
  button.onclick=async()=>{
    const dialog=$('dialog');
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),20000);
    const cancel=()=>controller.abort();
    dialog.addEventListener('close',cancel,{once:true});
    button.disabled=true;
    status.hidden=false;
    status.textContent='Checking for the latest build…';
    try{
      const url=new URL(location.href);
      url.search='';url.hash='';
      url.searchParams.set('refresh',Date.now());
      const response=await fetch(url,{cache:'no-store',signal:controller.signal,redirect:'error'});
      if(!response.ok)throw Error('Unavailable');
      const html=await response.text();
      if(!html.includes('<meta name="labyrinth-build"')||!html.trimEnd().endsWith('</html>'))throw Error('Incomplete');
      if(!dialog.open||!button.isConnected||controller.signal.aborted)return;
      if(!dialog.querySelector('.title-scene')){
        try{localStorage.setItem(key,JSON.stringify(state));}
        catch{
          status.textContent='Could not save this run. Update cancelled.';
          return;
        }
      }
      status.textContent='Reloading…';
      location.replace(url.href);
    }catch{
      status.textContent='Couldn’t reach the game. Check your connection and try again.';
    }finally{
      clearTimeout(timer);
      dialog.removeEventListener('close',cancel);
      button.disabled=false;
    }
  };
}
