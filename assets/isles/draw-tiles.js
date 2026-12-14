// Run in Chromium on a blank page to regenerate the 4 x 4 tile atlas.
function stone(i,mask,hidden){
 let key=i+'-'+mask+'-'+hidden,c=document.createElement('canvas');c.width=c.height=228
 let g=c.getContext('2d');g.scale(3,3)
 if(stone[key]){g.drawImage(stone[key],0,0,76,76);return c}
 let n=i*7331+333,rand=()=>((n=Math.imul(n,16807)>>>0)/4294967296)
 function path(points,fill,stroke,w=1){g.beginPath();for(let p of points)g.lineTo(...p);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}}
 function rect(x,y,w,h,fill,r=0,stroke='',lw=1){g.beginPath();g.roundRect(x,y,w,h,r);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.lineWidth=lw;g.strokeStyle=stroke;g.stroke()}}
 function grad(x,y,u,v,...stops){let a=g.createLinearGradient(x,y,u,v);stops.forEach((b,j)=>a.addColorStop(j/(stops.length-1),b));return a}
 rect(1,5,74,71,'#153236',6);rect(1,3,74,71,grad(0,0,76,0,'#3a5650','#122125','#254143','#131f1d'),6)
 g.save();g.beginPath();g.roundRect(1,0,74,71,5);g.clip()
 if(hidden){
 rect(1,0,74,71,grad(0,0,59,76,'#346369','#1a4149','#082831'),6,'#647d6b',2)
 rect(6,5,64,61,'',4,'#08272e',2);rect(7,6,62,60,'',3,'#70907b',.65)
 for(let j=0;j<4;j++){
 path([[10,24],[10,10],[23,10],[23,15],[16,15],[16,20]],null,'#7b987872',1.3)
 g.translate(76,0);g.rotate(Math.PI/2)}
 g.translate(38,36);g.rotate(.7854);rect(-16,-16,32,32,'#0f3237',1,'#917f58',1);rect(-12,-12,24,24,'',1,'#47605b');rect(-4,-4,8,8,'#b69a60')
 }else{
 rect(0,0,76,72,grad(12,0,43,71,'#9d6a42','#ecc381','#f9d799','#d7a460','#b5854a'))
 for(let k=0;k<4;k++)for(let j=-1;j<3;j++){
 let x=j*30+k%2*15+3,y=k*18;rect(x,y,29.6,17.5,rand()>.5?'#ffecb51e':'#854b1f13',1.4,'#69461d52',.55);path([[x+1,y+1],[x+28,y+1]],null,'#fff1ca85',.8)
 }
 for(let k=0;k<4;k++){
 let r=!!(mask&(1<<k)),d=!!(mask&(1<<((k+3)%4)))
 if(!r)rect(13,0,50,20,'#61432688',2)
 if(!d)rect(0,13,20,50,'#61432688',2)
 rect(0,0,20,20,'#64432688',3)
 g.translate(76,0);g.rotate(Math.PI/2)
 }
 }
 g.restore()
 function block(x,y,w,h){
 rect(x,y+4,w,h,'#162e32',2);rect(x,y+2,w,h,'#687065',2)
 rect(x,y,w,h,grad(x,y,x+w*.6,y+h,'#b4aa83','#64786d','#3f5858','#273f43'),2,'#344a43',.6)
 path([[x+.8,y+h-3],[x+.8,y+1],[x+w-2,y+1]],null,'#e7d29fba',1.2)
 path([[x+w-2,y+3],[x+w-2,y+h-2],[x+3,y+h-2]],null,'#263331b5',.9)
 if(rand()>.52)path([[x+w*.55,y],[x+w*.4,y+4],[x+w*.52,y+6],[x+w*.3,y+9]],null,'#132729b0',.7)
 }
 if(!hidden)for(let k=0;k<4;k++){
 block(1,0,17,16)
 if(!(mask&(1<<k))){block(18.7,0,19,16);block(38,0,18.7,16)}
 else{path([[19,0],[19,15],[21,19],[21,23]],null,'#995622',1.2);path([[56,0],[56,17],[54,21]],null,'#995622',1.2)}
 g.translate(76,0);g.rotate(Math.PI/2)
 }
 g.save();g.globalCompositeOperation='source-atop'
 rect(0,0,76,76,grad(0,0,0,76,'#fff0b924','#ffffff00','#ffffff00','#000a0e30'))
 for(let k=0;k<18;k++){let x=rand()*76,y=rand()*76;path([[x,y],[x+rand()*3,y-1],[x+rand()*3,y+rand()*3]],rand()>.5?'#ffffff30':'#10050021')}
 g.restore()
 let a=g.getImageData(0,0,228,228),data=a.data
 for(let k=0;k<data.length;k+=4){let t=(rand()-.5)*26;data[k]+=t;data[k+1]+=t;data[k+2]+=t}g.putImageData(a,0,0)
 stone[key]=c;return c
}

const atlas=document.createElement('canvas')
atlas.width=atlas.height=912
const ctx=atlas.getContext('2d')
for(let i=0;i<16;i++)ctx.drawImage(stone(i,i,i===0),228*(i%4),228*Math.floor(i/4))
const download=document.createElement('a')
download.href=atlas.toDataURL('image/webp',.96)
download.download='stonework.webp'
download.click()
