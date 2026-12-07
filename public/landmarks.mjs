export function initLandmarks({colorPicker,map,request,notice,isDrawing,onModeChange,onNavigate}) {
  const $=id=>document.getElementById(id);
  const layer=L.layerGroup().addTo(map),dialog=$('landmark-dialog');
  let records=[],loading=false,mutating=false,epoch=0,editing=null,placing=null,error='';
  const clone=value=>structuredClone(value);
  const landmarkColor=value=>/^#[0-9a-f]{6}$/i.test(value)?value:'#161616';
  const textNode=value=>{const el=document.createElement('span');el.textContent=value;return el;};
  const setError=message=>{error=message;$('landmark-error').textContent=message;$('landmark-error').hidden=!message;};
  function renderMarkers(){
    layer.clearLayers();
    for(const landmark of records){
      const point=[...landmark.point];point[1]+=360*Math.round((map.getCenter().lng-point[1])/360);
      L.marker(point,{title:landmark.name,autoPanOnFocus:false,bubblingMouseEvents:false,icon:L.divIcon({className:'landmark-pin',html:'<span class="hotel-dot" style="background:'+landmarkColor(landmark.color)+'"></span>',iconSize:[46,46],iconAnchor:[23,23]})})
        .addTo(layer).bindTooltip(textNode(landmark.name)).on('click',()=>{if(!isDrawing()&&!placing&&!mutating)openEditor(landmark);});
    }
  }
  function renderList(){
    $('landmark-list').replaceChildren();
    if(!records.length){const empty=document.createElement('li');empty.className='landmark-empty';empty.textContent=loading?'Loading landmarks…':error?'Landmarks could not be loaded.':'No landmarks yet.';$('landmark-list').append(empty);}
    for(const landmark of records){
      const item=document.createElement('li'),focus=document.createElement('button'),edit=document.createElement('button');
      focus.type=edit.type='button';const dot=document.createElement('span');dot.className='landmark-button-dot';dot.style.background=landmarkColor(landmark.color);dot.setAttribute('aria-hidden','true');focus.append(dot,textNode(landmark.name));
      focus.setAttribute('aria-label','Show '+landmark.name+' on the map');
      focus.onclick=()=>{if(mutating)return;onNavigate();dialog.close();map.setView(landmark.point,Math.max(map.getZoom(),16));};
      edit.className='text-button';edit.textContent='Edit';edit.setAttribute('aria-label','Edit '+landmark.name);edit.onclick=()=>openEditor(landmark);
      item.append(focus,edit);$('landmark-list').append(item);
    }
  }
  async function refresh(){
    if(loading||mutating)return;loading=true;const ticket=epoch;renderList();
    try{const data=await request('/api/landmarks');if(ticket===epoch){records=data.landmarks;if(!editing)setError('');}}
    catch(e){if(ticket===epoch&&!editing)setError(e.message);}
    finally{loading=false;renderList();renderMarkers();if(ticket!==epoch&&!mutating)refresh();}
  }
  function openList(){
    if(mutating||isDrawing()||placing)return;
    editing=null;$('landmark-title').textContent='Shared landmarks';$('landmark-list-view').hidden=false;$('landmark-form').hidden=true;setError('');renderList();
    if(!dialog.open)dialog.showModal();refresh();
  }
  function openEditor(landmark){
    if(mutating||isDrawing())return;
    onNavigate();editing={...clone(landmark),color:landmarkColor(landmark.color)};$('landmark-color').style.setProperty('--route',editing.color);setError('');$('landmark-title').textContent=editing.revision?'Edit landmark':'New landmark';$('landmark-list-view').hidden=true;$('landmark-form').hidden=false;
    $('landmark-name').value=editing.name;$('landmark-coordinates').textContent=editing.point.map(n=>n.toFixed(5)+'°').join(', ');$('landmark-remove').hidden=!editing.revision;
    if(!dialog.open)dialog.showModal();$('landmark-name').focus();
  }
  function setBusy(value){
    mutating=value;
    for(const id of ['landmark-name','landmark-save','landmark-remove','landmark-move','landmark-back','landmark-close','landmark-color'])$(id).disabled=value;
    $('landmark-save').textContent=value?'Saving…':'Save landmark';
    $('landmark-form').setAttribute('aria-busy',String(value));
  }
  function endPlacement(){
    placing=null;$('landmark-placement').hidden=true;$('center-crosshair').hidden=true;document.body.classList.remove('placing-landmark');onModeChange();
  }
  function startPlacement(landmark=null){
    if(mutating||isDrawing())return;
    onNavigate();placing=landmark?clone(landmark):{id:crypto.randomUUID(),name:'',point:null,color:'#161616'};
    dialog.close();$('landmark-placement').hidden=false;$('center-crosshair').hidden=false;document.body.classList.add('placing-landmark');onModeChange();
    notice('Tap a spot on the map, then name your landmark.');
  }
  function place(point){
    if(!placing||mutating)return;
    const p=L.latLng(point).wrap(),next={...placing,point:[Math.max(-85.0511,Math.min(85.0511,p.lat)),p.lng]};
    endPlacement();openEditor(next);
  }
  async function save(event){
    event.preventDefault();if(!editing||mutating)return;
    editing.name=$('landmark-name').value.trim();if(!editing.name){$('landmark-name').reportValidity();return;}
    const payload=clone(editing);setError('');setBusy(true);epoch++;
    try{
      const saved=await request(payload.revision?'/api/landmarks/'+payload.id:'/api/landmarks',{method:payload.revision?'PUT':'POST',body:JSON.stringify(payload)});
      epoch++;records=records.filter(r=>r.id!==saved.id);records.unshift(saved);editing=null;dialog.close();renderMarkers();notice('Landmark saved for both of you.');
    }catch(e){setError(e.message);}
    finally{setBusy(false);refresh();}
  }
  async function remove(){
    if(!editing?.revision||mutating||!confirm(`Remove “${editing.name}” for both of you?`))return;
    const target=clone(editing);setError('');setBusy(true);epoch++;
    try{
      await request('/api/landmarks/'+target.id,{method:'DELETE',body:JSON.stringify({revision:target.revision})});
      epoch++;records=records.filter(r=>r.id!==target.id);editing=null;dialog.close();renderMarkers();notice('Landmark removed.');
    }catch(e){setError(e.message);}
    finally{setBusy(false);refresh();}
  }
  $('landmarks-open').onclick=openList;$('landmark-add').onclick=()=>startPlacement();
  $('landmark-close').onclick=()=>{if(!mutating){editing=null;dialog.close();}};
  $('landmark-back').onclick=()=>{editing=null;openList();};
  $('landmark-move').onclick=()=>{if(editing){editing.name=$('landmark-name').value;startPlacement(editing);}};
  $('landmark-use-center').onclick=()=>place(map.getCenter());
  $('landmark-cancel-placement').onclick=()=>{const previous=placing;endPlacement();if(previous?.point)openEditor(previous);else openList();};
  $('landmark-color').onclick=()=>{if(!editing||mutating)return;const target=editing;colorPicker.open({color:editing.color,title:'Landmark color',onChange:color=>{if(editing!==target||mutating)return;editing.color=color;$('landmark-color').style.setProperty('--route',color);}});};
  $('landmark-form').addEventListener('submit',save);$('landmark-remove').onclick=remove;
  dialog.addEventListener('cancel',event=>{if(mutating)event.preventDefault();else editing=null;});
  map.on('moveend',renderMarkers);
  window.addEventListener('focus',refresh);setInterval(()=>{if(!document.hidden)refresh();},60000);
  refresh();
  return {get isPlacing(){return !!placing;},get busy(){return mutating;},place};
}
