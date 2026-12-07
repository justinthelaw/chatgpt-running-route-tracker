import { siteConfig } from './site-config.mjs';
import { initColorPicker, palette } from './color-picker.mjs';
import { initLandmarks } from './landmarks.mjs';
import { createLocator } from './locator.mjs';
import { initRouteDetails } from './route-details.mjs';
import { initRouteGallery } from './route-gallery.mjs';
import { distance, radiusBounds, locationViewZoom, unwrap, routeDistance, validateRoute, displayRouteRuns, nearbyRouteCoordinates } from './route-core.mjs';
const $=id=>document.getElementById(id), MILE=1609.344;
const copy=value=>structuredClone(value);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const isLight = hex => {const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return .299*r+.587*g+.114*b>185;};

let routes=[],selectedId=null,draft=null,dirty=false,mode='walking',loading=false,saving=false,deleting=false,libraryEpoch=0,libraryError='';
let queue=[],processing=false,generation=0,pathController=null,locationMarker,locationAccuracy,locationPoint=null;
let navigation=0,city='Worldwide',cityTimer,cityRequest=0,toastTimer,searchRequest=0;
const draftKey='running-routes-draft-v1';
// Leaflet drops camera changes during an active CSS zoom, including locator taps.
const map=L.map('map',{zoomControl:false,zoomAnimation:false,scrollWheelZoom:true,doubleClickZoom:false,zoomSnap:.25,minZoom:2,maxZoom:19,worldCopyJump:true}).setView([20,0],2);
map.attributionControl.setPrefix(false);
L.control.scale({position:'bottomleft',metric:false,maxWidth:85}).addTo(map);
const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,keepBuffer:2,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · <a href="https://valhalla.github.io/valhalla/" target="_blank" rel="noopener">Valhalla</a> · <a href="https://github.com/komoot/photon" target="_blank" rel="noopener">Photon</a>'}).addTo(map);
let tileFailures=0;
tiles.on('tileerror',()=>{tileFailures++;if(tileFailures>3)$('map-tile-error').hidden=false;});
tiles.on('tileload',()=>{tileFailures=0;$('map-tile-error').hidden=true;});
const savedLayers=L.layerGroup().addTo(map),draftLayers=L.layerGroup().addTo(map),pendingLayers=L.layerGroup().addTo(map);
function icon(html,className='route-marker',size=44){return L.divIcon({html,className,iconSize:[size,size],iconAnchor:[size/2,size/2]});}

function notice(message,error=false,duration=6500){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;$('toast').classList.toggle('error',error);if(duration)toastTimer=setTimeout(()=>$('toast').hidden=true,duration);}
async function request(path,options={}){
 for(let attempt=0;attempt<2;attempt++){
  const signal=options.signal?AbortSignal.any([options.signal,AbortSignal.timeout(26000)]):AbortSignal.timeout(26000);
  let response;try{response=await fetch(path,{...options,signal,headers:{...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}});}catch(error){if(options.signal?.aborted)throw error;throw new Error('Connection interrupted. Your draft is kept; try again.', {cause:error});}
  if(response.status===429&&attempt===0){await new Promise(resolve=>setTimeout(resolve,1400));if(options.signal?.aborted)throw new DOMException('Cancelled','AbortError');continue;}
  let data;try{data=await response.json();}catch{throw new Error('Please reopen the site and sign in to use shared routes.');}
  if(!response.ok){const error=new Error(data.error||'Unable to complete this request.');error.status=response.status;throw error;}
  return data;
 }
}
const colorPicker=initColorPicker();
const landmarkUI=initLandmarks({colorPicker,map,request,notice,isDrawing:()=>!!draft,onModeChange:()=>renderSaved(),onNavigate:()=>navigation++});
const routeGallery=initRouteGallery({isLight,metersPerMile:MILE,onSelect:selectRoute,onEdit:beginRoute,onDelete:deleteRoute});
const routeDetails=initRouteDetails({request,thumbnail:routeGallery.thumbnail,
 onSaveStart:()=>libraryEpoch++,
 onSaved:saved=>{libraryEpoch++;routes=routes.map(route=>route.id===saved.id?saved:route);renderCards();},
 onEdit:route=>beginRoute(route),
 onView:route=>{fitRoute(route);$('map').scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'center'});},
 onRefresh:()=>refreshRoutes(true)
});
function touch(){dirty=true;persistDraft();}
function persistDraft(){try{if(draft)localStorage.setItem(draftKey,JSON.stringify(draft));else localStorage.removeItem(draftKey);}catch{if(draft)notice('Device draft storage is full. Save your route before leaving.',true);}}
function clearPending(){generation++;pathController?.abort();pathController=null;queue=[];processing=false;pendingLayers.clearLayers();}
function canLeave(){return !draft||(!dirty&&!queue.length)||confirm('Discard your unsaved route changes?');}
function beginRoute(saved=null){
 if(saving||deleting||landmarkUI.busy||landmarkUI.isPlacing){notice('Finish or cancel the current action first.');return false;}if(!canLeave())return false;clearPending();selectedId=saved?.id||null;draft=saved?copy(saved):{id:crypto.randomUUID(),name:'',color:palette[routes.length%palette.length],points:[],segments:[],closed:false,city};dirty=false;mode='walking';
 $('route-name').value=draft.name;document.documentElement.style.setProperty('--route',draft.color);$('editor').hidden=false;$('new-route').hidden=true;$('draw-tip').hidden=false;$('center-point').hidden=false;$('center-crosshair').hidden=false;document.body.classList.add('drawing');
 $('save-copy').hidden=true;renderAll();updateEditor();persistDraft();if(saved)fitRoute(saved);else notice('Tap your start, then tap along the route. Paths connect automatically.');return true;
}
function finishEditor(){clearPending();draft=null;dirty=false;persistDraft();$('editor').hidden=true;$('new-route').hidden=false;$('draw-tip').hidden=true;$('center-point').hidden=true;$('center-crosshair').hidden=true;document.body.classList.remove('drawing');renderAll();}
function normalize(point){const p=L.latLng(point).wrap();return [Math.max(-85.0511,Math.min(85.0511,p.lat)),p.lng];}
function addPoint(point,closing=false){
 if(!draft||saving||deleting)return;
 point=normalize(point);
 if(draft.closed){notice('Reopen the loop to add more points.');return;}
 if(draft.points.length+queue.length>=200){notice('This route has reached 200 points. Save it and start another.',true);return;}
 if(!draft.points.length){draft.points.push(point);touch();renderDraft();updateEditor();return;}
 if(!closing&&draft.points.length>=2&&!queue.length){const startPx=map.latLngToContainerPoint(unwrap([draft.points[0]],map.getCenter().lng)[0]);const targetPx=map.latLngToContainerPoint(point);if(startPx.distanceTo(targetPx)<17){point=draft.points[0];closing=true;}}
 if(queue.some(p=>p.closing))return;
 const previous=queue.at(-1)?.point||draft.points.at(-1);
 if(distance(previous,point)<2){notice('Tap a little farther along the route.');return;}
 queue.push({point,closing,mode});renderPending();updateEditor();processPoints();
}
async function processPoints(){
 if(processing||!queue.length||!draft)return;processing=true;const token=generation;
 while(queue.length&&draft&&token===generation){
  const next=queue[0],from=draft.points.at(-1);pathController=new AbortController();updateEditor();
  try{
   const segment=next.mode==='direct'?{coordinates:[from,next.point],mode:'direct'}:await request('/api/route-path',{method:'POST',body:JSON.stringify({from,to:next.point}),signal:pathController.signal});
   if(token!==generation||!draft)return;
   const coords=segment.coordinates;
   if(draft.segments.length===0)draft.points[0]=coords[0];
   else if(distance(from,coords[0])>30)throw new Error('That path does not connect to the last point. Try a closer point.');
   coords[0]=draft.points.at(-1);
   if(next.closing){if(distance(coords.at(-1),draft.points[0])>30)throw new Error('Unable to connect to the start. Try a nearer point first.');coords[coords.length-1]=draft.points[0];}
   draft.segments.push({coordinates:coords,mode:segment.mode});draft.points.push(coords.at(-1));draft.closed=next.closing;queue.shift();touch();renderDraft();renderPending();updateEditor();
  }catch(error){if(token!==generation)return;queue=[];renderPending();notice(error.message||'No path found. Try a nearby point or Free draw.',true,10000);break;}
 }
 if(token===generation){processing=false;pathController=null;updateEditor();}
}
function undo(){if(!draft||saving||deleting)return;if(queue.length){clearPending();notice('Pending points removed.');}else if(draft.points.length){draft.points.pop();draft.segments.pop();draft.closed=false;touch();}renderDraft();updateEditor();}
function closeLoop(){if(!draft||processing||saving||deleting)return;if(draft.closed){undo();return;}if(draft.points.length>1)addPoint(draft.points[0],true);}
function updateEditor(){
 if(!draft)return;
 const busy=queue.length>0||processing;
 $('draft-distance').textContent=(routeDistance(draft)/MILE).toFixed(2);
 $('route-kind').textContent=draft.closed?'Start / End · Loop':'Start → End';
 $('draft-status').textContent=busy?`Finding paths${queue.length>1?' · '+queue.length+' points queued':'…'}`:draft.points.length?`${draft.points.length-(draft.closed?1:0)} points${draft.segments.some(s=>s.mode==='direct')?' · Includes free-drawn segments':''}`:'Tap the map to begin.';
 $('draw-tip').textContent=busy?'Connecting your points… Keep tapping to extend.':draft.closed?'Loop connected. Name it, pick a color, and save.':draft.points.length?'Tap to extend · Tap S to close the loop':'Tap the map to place your start';
 $('undo').disabled=saving||deleting||!draft.points.length;$('undo').textContent=busy?'× Cancel pending':'↶ Undo';
 $('close-loop').disabled=saving||deleting||busy||draft.points.length<2;$('close-loop').textContent=draft.closed?'Reopen loop':'Close loop';
 $('save-route').disabled=saving||deleting||busy||draft.segments.length<1;
 $('save-route').textContent=saving?'Saving…':draft.revision?'Save changes':'Save route';
 $('save-route').setAttribute('aria-busy',String(saving));$('cancel-edit').disabled=saving||deleting;$('route-name').disabled=saving||deleting;$('route-color').disabled=saving||deleting;$('save-copy').disabled=saving||deleting||busy;
 $('mode-walking').setAttribute('aria-pressed',String(mode==='walking'));$('mode-direct').setAttribute('aria-pressed',String(mode==='direct'));
 document.documentElement.style.setProperty('--route',draft.color);
}
function pathLayers(route,layer,selected=false,clickable=false){
 const runs=displayRouteRuns(route).map(run=>({...run,coordinates:unwrap(run.coordinates,map.getCenter().lng)}));
 const shape={lineCap:'round',lineJoin:'round',smoothFactor:0,interactive:false};
 // Paint every outline first; a later section must not erase an earlier stroke.
 for(const run of runs)L.polyline(run.coordinates,{...shape,color:isLight(route.color)?'#777':'white',weight:selected?8:7,opacity:.9,dashArray:run.mode==='direct'?'7 6':null}).addTo(layer);
 for(const run of runs)L.polyline(run.coordinates,{...shape,color:route.color,weight:selected?5:4,opacity: draft && !selected ? .6 : 1,dashArray:run.mode==='direct'?'7 6':null}).addTo(layer);
 if(clickable)for(const run of runs)L.polyline(run.coordinates,{weight:20,opacity:0,bubblingMouseEvents:false,smoothFactor:0}).on('click',()=>selectRoute(route.id)).addTo(layer);
}
function marker(point,route,kind,label,layer,onClick){
 const wrapped=unwrap([point],map.getCenter().lng)[0];
 const m=L.marker(wrapped,{title:label,bubblingMouseEvents:false,keyboard:!!onClick,interactive:!!onClick,zIndexOffset:kind==='waypoint'?600:900,icon:icon(`<span class="marker-art ${kind}" style="--route:${route.color};${kind!=='end'&&isLight(route.color)?'color:#222;text-shadow:none':''}">${kind==='waypoint'?label:kind==='loop'?'S/E':kind==='end'?'E':'S'}</span>`)}).addTo(layer);
 if(onClick)m.on('click',onClick);m.bindTooltip(kind==='loop'?'Start and end':kind==='end'?'End':kind==='waypoint'?'Route point '+label:'Start');
 return m;
}
function renderDraft(){draftLayers.clearLayers();if(!draft)return;pathLayers(draft,draftLayers,true);if(!draft.points.length)return;
 marker(draft.points[0],draft,draft.closed?'loop':'start','Start',draftLayers,()=>{if(draft.points.length>1&&!draft.closed)closeLoop();});
 for(let i=1;i<draft.points.length;i++){if(draft.closed&&i===draft.points.length-1)continue;const end=i===draft.points.length-1;marker(draft.points[i],draft,end?'end':'waypoint',end?'End':String(i+1),draftLayers);}
}
function renderPending(){pendingLayers.clearLayers();if(!draft||!queue.length)return;const coords=unwrap([draft.points.at(-1),...queue.map(q=>q.point)],map.getCenter().lng);L.polyline(coords,{color:draft.color,weight:2,dashArray:'3 7',opacity:.55,interactive:false}).addTo(pendingLayers);for(const p of coords.slice(1))L.marker(p,{interactive:false,icon:icon('', 'pending-marker',10)}).addTo(pendingLayers);}
function renderSaved(){savedLayers.clearLayers();for(const route of routes){if(route.id===draft?.id)continue;pathLayers(route,savedLayers,route.id===selectedId,!draft&&!landmarkUI.isPlacing);marker(route.points[0],route,route.closed?'loop':'start',route.name+' start',savedLayers,draft||landmarkUI.isPlacing?undefined:()=>selectRoute(route.id));if(!route.closed)marker(route.points.at(-1),route,'end',route.name+' end',savedLayers,draft||landmarkUI.isPlacing?undefined:()=>selectRoute(route.id));}}
function renderAll(){renderSaved();renderDraft();renderPending();renderCards();}
function fitRoute(route){const all=route.segments.flatMap(s=>s.coordinates);if(!all.length)return;navigation++;map.fitBounds(unwrap(all,map.getCenter().lng),{paddingTopLeft:[42,85],paddingBottomRight:[68,90],maxZoom:17,animate:!motion.matches});}
function selectRoute(id){if(draft){notice('Save or cancel your route edits before opening a route.');return;}selectedId=id;const route=routes.find(r=>r.id===id);if(route){fitRoute(route);renderSaved();renderCards();routeDetails.open(route);}}
function fitAll(){const all=routes.filter(r=>r.id!==draft?.id).flatMap(r=>r.segments.flatMap(s=>s.coordinates));if(draft?.points.length)all.push(...draft.points);if(!all.length){home();return;}navigation++;map.fitBounds(unwrap(all,map.getCenter().lng),{paddingTopLeft:[42,85],paddingBottomRight:[68,90],maxZoom:17,animate:!motion.matches});}
function fitNearbyRoutes(){
 const center=locationPoint||normalize(map.getCenter()),radius=10*MILE;
 const candidates=routes.filter(route=>route.id!==draft?.id);if(draft)candidates.push(draft);
 const coordinates=nearbyRouteCoordinates(candidates,center,radius);
 navigation++;
 if(!coordinates.length){map.fitBounds(radiusBounds(center,radius),{padding:[22,24],animate:!motion.matches});notice('No routes within 10 miles. Showing the nearby area.');return;}
 const bounds=L.latLngBounds(unwrap(coordinates,center[1]));
 const fitZoom=map.getBoundsZoom(bounds,false,L.point(110,175));
 const widestZoom=map.getBoundsZoom(L.latLngBounds(radiusBounds(center,radius)),false,L.point(44,48));
 map.setView(bounds.getCenter(),Math.min(17,Math.max(widestZoom,fitZoom)),{animate:!motion.matches});
 notice('Nearby routes · within 10 miles'+(locationPoint?' of you.':' of this map area.'));
}
function renderCards(){
 const bounds=map.getBounds();
 routeGallery.render({routes,selectedId,loading,libraryError,
  bounds:[[bounds.getSouth(),bounds.getWest()],[bounds.getNorth(),bounds.getEast()]],
  centerLongitude:map.getCenter().lng
 });
 routeDetails.refresh(routes);
}
async function refreshRoutes(showError=false){
 if(loading||saving||deleting||routeDetails.busy)return;loading=true;const epoch=libraryEpoch;$('refresh-routes').setAttribute('aria-busy','true');
 try{const data=await request('/api/routes');if(epoch===libraryEpoch){routes=data.routes;libraryError='';}}
 catch(error){if(epoch===libraryEpoch){libraryError=error.message;if(showError)notice(error.message,true);}}
 finally{loading=false;$('refresh-routes').setAttribute('aria-busy','false');renderSaved();renderCards();if(epoch!==libraryEpoch&&!saving&&!deleting&&!routeDetails.busy)refreshRoutes();}
}
async function saveRoute(asCopy=false){
 if(!draft||saving||deleting||queue.length)return;
 draft.name=$('route-name').value.trim()||`${draft.city&&draft.city!=='Worldwide'?draft.city+' ':''}Run ${routes.length+1}`;draft.city=draft.city||city;
 const result=validateRoute(draft);if(!result.ok){notice(result.error,true);return;}
 saving=true;libraryEpoch++;updateEditor();
 const payload=copy(draft);if(asCopy){draft.copyId ||= crypto.randomUUID();payload.id=draft.copyId;delete payload.revision;persistDraft();}
 try{
  const saved=await request(payload.revision?'/api/routes/'+payload.id:'/api/routes',{method:payload.revision?'PUT':'POST',body:JSON.stringify(payload)});
  libraryEpoch++;libraryError='';routes=routes.filter(r=>r.id!==saved.id);routes.unshift(saved);selectedId=saved.id;saving=false;finishEditor();notice('Route saved for both of you.');
 }catch(error){
  saving=false;
  if(error.status===409){
   // Keep the copy ID for ambiguous failures, but release it after a confirmed conflict.
   if(asCopy)delete draft.copyId;
   $('save-copy').hidden=false;refreshRoutes();
  }
  notice(error.message,true,12000);touch();updateEditor();
 }
}
async function deleteRoute(route){
 if(saving||deleting||!confirm(`Delete “${route.name}” for both of you?`))return;
 deleting=true;libraryEpoch++;updateEditor();
 try{await request('/api/routes/'+route.id,{method:'DELETE',body:JSON.stringify({revision:route.revision})});libraryEpoch++;routes=routes.filter(r=>r.id!==route.id);if(draft?.id===route.id)finishEditor();if(selectedId===route.id)selectedId=null;renderAll();notice('Route deleted.');}
 catch(error){notice(error.message,true);}
 finally{deleting=false;updateEditor();refreshRoutes();}
}
function focusLocation(point){
 navigation++;map.invalidateSize({pan:false});
 const size=map.getSize();
 const zoom=locationViewZoom(point,[size.x,size.y],{zoomSnap:L.Browser.any3d?map.options.zoomSnap:1,minZoom:map.getMinZoom(),maxZoom:map.getMaxZoom()});
 map.setView(point,zoom,{animate:false});
}
function showLocation(coords){
 locationPoint=[coords.latitude,coords.longitude];
 if(locationMarker){locationMarker.setLatLng(locationPoint);locationAccuracy.setLatLng(locationPoint).setRadius(Math.max(coords.accuracy,5));}
 else{
  locationAccuracy=L.circle(locationPoint,{radius:Math.max(coords.accuracy,5),color:'#666',weight:1,fillOpacity:.07,interactive:false}).addTo(map);
  const marker = document.createElement('div');
  const point = document.createElement('span');
  point.className = 'location-point';
  const avatar = document.createElement('img');
  avatar.className = 'location-avatar';
  avatar.src = siteConfig.locationMarker.image;
  avatar.width = avatar.height = 42;
  avatar.alt = siteConfig.locationMarker.name;
  marker.append(point, avatar);
  const label = document.createElement('span');
  label.textContent = `You are here · ${siteConfig.locationMarker.name}`;
  locationMarker = L.marker(locationPoint, {
   title: `Your location · ${siteConfig.locationMarker.name}`, zIndexOffset: 1300,
   icon: L.divIcon({ className: 'location-pin', html: marker, iconSize: [46,46], iconAnchor: [23,23] }),
  }).addTo(map).bindTooltip(label, { direction: 'bottom', offset: [0,24] });
 }
 try{localStorage.setItem('running-routes-last-home',JSON.stringify(locationPoint));}catch{}
}
const home=createLocator({
 geolocation:navigator.geolocation,getNavigation:()=>navigation,getPoint:()=>locationPoint,
 focus:focusLocation,showLocation,
 onBusy:busy=>$('my-location').setAttribute('aria-busy',String(busy)),
 onError:error=>{
  const message=error.code===0?'Location is unavailable in this browser. Search for a city or address.':error.code===1?'Location access is off. Enable it in your browser, or search for a place.':'Could not find your location. Search for a place or try Home again.';
  notice(message,true,11000);if(map.getZoom()<4)$('map-city').textContent='Worldwide';
 }
});
function scheduleCity(){
 const ticket=++cityRequest;clearTimeout(cityTimer);
 if(map.getZoom()<4){city='Worldwide';$('map-city').textContent=city;return;}
 const point=normalize(map.getCenter());
 cityTimer=setTimeout(async()=>{
  try{const data=await request(`/api/places?lat=${point[0].toFixed(3)}&lon=${point[1].toFixed(3)}`);if(ticket!==cityRequest)return;const place=data.places?.[0];city=(map.getZoom()<7?place?.country:place?.city)||place?.country||'Map area';$('map-city').textContent=city;}
  catch{if(ticket===cityRequest){city='Map area';$('map-city').textContent=`${point[0].toFixed(2)}°, ${point[1].toFixed(2)}°`;}}
 },900);
}
$('search-form').addEventListener('submit',async event=>{
 event.preventDefault();const q=$('place-search').value.trim();if(q.length<2)return;
 const ticket=++searchRequest;navigation++;$('search-submit').disabled=true;$('search-results').hidden=false;$('search-results').textContent='Searching…';
 try{
  // A coordinate query works even when the place-search service is unavailable.
  const match=q.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  let places;
  if(match&&Math.abs(Number(match[1]))<=85&&Math.abs(Number(match[2]))<=180)places=[{title:'Map coordinates',label:q,city:'Map area',point:[Number(match[1]),Number(match[2])]}];
  else places=(await request('/api/places?q='+encodeURIComponent(q))).places;
  if(ticket!==searchRequest)return;$('search-results').replaceChildren();
  if(!places.length){const p=document.createElement('p');p.textContent='No places found. Try a nearby city or a fuller address.';$('search-results').append(p);}
  for(const place of places){const button=document.createElement('button');button.type='button';const strong=document.createElement('strong');strong.textContent=place.title;const small=document.createElement('small');small.textContent=place.label;button.append(strong,small);button.onclick=()=>{navigation++;focusLocation(place.point);city=place.city;$('map-city').textContent=city;$('place-search').value=place.title;$('search-results').hidden=true;$('place-search').blur();};$('search-results').append(button);}
 }catch(error){if(ticket===searchRequest)$('search-results').textContent=error.message;}finally{if(ticket===searchRequest)$('search-submit').disabled=false;}
});
$('place-search').addEventListener('input',()=>{searchRequest++;$('search-submit').disabled=false;$('search-results').hidden=true;});
document.addEventListener('pointerdown',event=>{if(!event.target.closest('.search-wrap'))$('search-results').hidden=true;});
$('route-color').onclick=()=>{
 if(!draft||saving||deleting)return;
 colorPicker.open({color:draft.color,title:'Route color',onChange:color=>{if(!draft||saving||deleting)return;draft.color=color;touch();document.documentElement.style.setProperty('--route',color);renderDraft();}});
};
$('new-route').onclick=$('empty-new-route').onclick=()=>{const started=beginRoute();if(started&&draft&&!draft.points.length&&map.getZoom()>=4&&map.getZoom()<14){navigation++;map.setZoom(15);}};
$('route-name').addEventListener('input',()=>{if(draft){draft.name=$('route-name').value;touch();}});
$('mode-walking').onclick=()=>{mode='walking';updateEditor();};$('mode-direct').onclick=()=>{mode='direct';updateEditor();notice('Free draw connects taps directly. These sections are shown dashed.');};
$('undo').onclick=undo;$('close-loop').onclick=closeLoop;$('cancel-edit').onclick=()=>{if(canLeave())finishEditor();};$('save-route').onclick=()=>saveRoute();$('save-copy').onclick=()=>saveRoute(true);
$('center-point').onclick=()=>addPoint(map.getCenter());$('my-location').onclick=()=>home();$('fit-routes').onclick=fitNearbyRoutes;$('show-all').onclick=fitAll;$('zoom-in').onclick=()=>{navigation++;map.zoomIn();};$('zoom-out').onclick=()=>{navigation++;map.zoomOut();};$('refresh-routes').onclick=()=>refreshRoutes(true);
map.on('click',event=>{if(landmarkUI.isPlacing)landmarkUI.place(event.latlng);else if(draft)addPoint(event.latlng);});map.on('dragstart zoomstart',()=>navigation++);
map.on('moveend',()=>{renderSaved();renderDraft();renderPending();renderCards();scheduleCity();});
function updateZoomVisuals(){
 const zoom=map.getZoom();
 $('map').style.setProperty('--marker-scale',String(Math.max(.6,Math.min(1,1-(zoom-11)*.05))));
 $('map').style.setProperty('--location-avatar-scale',String(Math.max(.55,Math.min(1,.55+(zoom-10)*.05))));
 $('map').style.setProperty('--landmark-scale',String(Math.max(.8,Math.min(1,1-(zoom-11)*.025))));
 $('zoom-in').disabled=zoom>=19;$('zoom-out').disabled=zoom<=2;
}
map.on('zoom',updateZoomVisuals);updateZoomVisuals();
document.addEventListener('keydown',event=>{if(event.key==='Escape')$('search-results').hidden=true;if((event.ctrlKey||event.metaKey)&&event.key==='z'&&!event.target.matches('input,textarea')&&draft){event.preventDefault();undo();}});
window.addEventListener('beforeunload',event=>{if(dirty||queue.length){persistDraft();event.preventDefault();event.returnValue='';}});
window.addEventListener('focus',()=>refreshRoutes());setInterval(()=>{if(!document.hidden)refreshRoutes();},60000);
new ResizeObserver(()=>map.invalidateSize({pan:false})).observe($('map'));
try{const previous=JSON.parse(localStorage.getItem('running-routes-last-home'));if(Array.isArray(previous)&&previous.length===2&&previous.every(Number.isFinite))focusLocation(previous);}catch{}
try{const recovered=JSON.parse(localStorage.getItem(draftKey));if(recovered&&Array.isArray(recovered.points)&&Array.isArray(recovered.segments)&&/^#[0-9a-f]{6}$/i.test(recovered.color)&&recovered.points.length){beginRoute(recovered);dirty=true;notice('Your unsaved draft is restored.');}}catch{}
// Restore drafts synchronously before controls can receive input during a network wait.
// Browser permission governs location; late fixes never override a newer search or pan.
home(true);
refreshRoutes();
