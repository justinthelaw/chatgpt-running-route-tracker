export const palette=['#426bcb','#bd595c','#4b9076','#9c68b5','#cb9045','#51555c','#161616'];
export function hsvToHex({h,s,v}){
 const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;
 const values=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
 return '#'+values.map(n=>Math.round((n+m)*255).toString(16).padStart(2,'0')).join('');
}
export function hexToHsv(hex){
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),max=Math.max(...rgb),min=Math.min(...rgb),d=max-min;
 let h=0;if(d){const i=rgb.indexOf(max);h=60*(i===0?((rgb[1]-rgb[2])/d)%6:i===1?(rgb[2]-rgb[0])/d+2:(rgb[0]-rgb[1])/d+4);}
 return {h:(h+360)%360,s:max?d/max:0,v:max};
}
export function initColorPicker(){
 const $=id=>document.getElementById(id),dialog=$('color-dialog');
 let active=null,selected='#426bcb',hsv=hexToHsv(selected);
 function paint(){
  dialog.style.setProperty('--picker-color',selected);$('color-hex').value=selected;$('color-brightness').value=Math.round(hsv.v*100);
  const theta=hsv.h*Math.PI/180;$('wheel-cursor').style.left=(50+50*hsv.s*Math.cos(theta))+'%';$('wheel-cursor').style.top=(50+50*hsv.s*Math.sin(theta))+'%';
  $('color-wheel').setAttribute('aria-valuenow',String(Math.round(hsv.h)));$('color-wheel').setAttribute('aria-valuetext',selected);
 }
 function setColor(hex,fromWheel=false){
  if(!active)return;selected=hex;if(!fromWheel)hsv=hexToHsv(hex);paint();active.onChange(hex);
 }
 function wheelPoint(event){
  const box=$('color-wheel').getBoundingClientRect(),x=event.clientX-box.left-box.width/2,y=event.clientY-box.top-box.height/2;
  hsv.h=(Math.atan2(y,x)*180/Math.PI+360)%360;hsv.s=Math.min(1,Math.hypot(x,y)/(box.width/2));
  // Picking a hue from a nearly black starting color should reveal that hue.
  if(hsv.v<.25)hsv.v=.85;setColor(hsvToHex(hsv),true);
 }
 $('color-wheel').addEventListener('pointerdown',event=>{event.preventDefault();$('color-wheel').setPointerCapture(event.pointerId);wheelPoint(event);});
 $('color-wheel').addEventListener('pointermove',event=>{if($('color-wheel').hasPointerCapture(event.pointerId))wheelPoint(event);});
 $('color-wheel').addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();hsv.h=(hsv.h+(event.key==='ArrowRight'?5:event.key==='ArrowLeft'?-5:0)+360)%360;hsv.s=Math.max(0,Math.min(1,hsv.s+(event.key==='ArrowUp'?.05:event.key==='ArrowDown'?-.05:0)));if(hsv.v<.25)hsv.v=.85;setColor(hsvToHex(hsv),true);});
 $('color-brightness').addEventListener('input',()=>{hsv.v=Number($('color-brightness').value)/100;setColor(hsvToHex(hsv),true);});
 $('color-hex').addEventListener('change',()=>{const hex=$('color-hex').value.trim();if(/^#[0-9a-f]{6}$/i.test(hex))setColor(hex.toLowerCase());else $('color-hex').value=selected;});
 for(const color of palette){const button=document.createElement('button');button.type='button';button.style.setProperty('--swatch',color);button.setAttribute('aria-label','Choose '+color);button.onclick=()=>setColor(color);$('color-swatches').append(button);}
 $('close-color').onclick=$('apply-color').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{active=null;});
 dialog.addEventListener('click',event=>{if(event.target===dialog){const box=dialog.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();}});
 return {open({color,title='Color',onChange}){active={onChange};selected=/^#[0-9a-f]{6}$/i.test(color)?color:'#161616';hsv=hexToHsv(selected);$('color-title').textContent=title;paint();dialog.showModal();}};
}
