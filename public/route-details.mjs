export function ranBadge(){
 const badge=document.createElement('span');badge.className='ran-badge';badge.title='Ran';badge.setAttribute('aria-hidden','true');
 badge.innerHTML='<svg viewBox="0 0 24 24" fill="none"><path d="m8 12 2.7 2.7L16.5 9" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 return badge;
}

export function initRouteDetails({request,thumbnail,onSaveStart,onSaved,onEdit,onView,onRefresh}){
 const $=id=>document.getElementById(id),dialog=$('route-dialog');
 let current=null,pending=false,error='';
 function render(){
  if(!current)return;
  const ran=current.status==='ran';
  $('route-detail-title').textContent=current.name;
  $('route-detail-facts').textContent=`${(current.distance/1609.344).toFixed(2)} mi · ${current.closed?'Loop':'Point to point'}`;
  $('route-detail-preview').replaceChildren(thumbnail(current));
  if(ran)$('route-detail-preview').append(ranBadge());
  $('route-to-run').setAttribute('aria-pressed',String(!ran));$('route-ran').setAttribute('aria-pressed',String(ran));
  $('route-status-control').setAttribute('aria-busy',String(pending));
  for(const id of ['route-to-run','route-ran','route-detail-close','route-detail-edit','route-detail-view'])$(id).disabled=pending;
  $('route-status-message').textContent=error||(pending?'Saving…':'');
  $('route-status-message').classList.toggle('error',!!error);
 }
 async function setStatus(status){
  if(!current||pending||(current.status??'to_run')===status)return;
  pending=true;error='';onSaveStart();render();let reload=false;
  try{
   const saved=await request('/api/routes/'+current.id,{method:'PATCH',body:JSON.stringify({status,revision:current.revision})});
   current=saved;onSaved(saved);
  }catch(failure){error=failure.message;reload=failure.status===409;}
  finally{pending=false;render();if(reload)onRefresh();}
 }
 $('route-to-run').onclick=()=>setStatus('to_run');$('route-ran').onclick=()=>setStatus('ran');
 $('route-detail-close').onclick=()=>dialog.close();
 $('route-detail-edit').onclick=()=>{const route=current;dialog.close();onEdit(route);};
 $('route-detail-view').onclick=()=>{const route=current;dialog.close();onView(route);};
 dialog.addEventListener('cancel',event=>{if(pending)event.preventDefault();});
 dialog.addEventListener('close',()=>{current=null;error='';});
 return {
  get busy(){return pending;},
  open(route){current=route;error='';render();if(!dialog.open)dialog.showModal();},
  refresh(routes){
   if(!current||pending)return;
   const latest=routes.find(route=>route.id===current.id);
   if(!latest){dialog.close();return;}
   current=latest;render();
  }
 };
}
