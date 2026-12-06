// A second tap renews the focus request without starting another GPS lookup.
export function createLocator({geolocation,getNavigation,getPoint,focus,showLocation,onBusy,onError}) {
 let pending=false,navigationIntent;
 return function home(initial=false) {
  if(!geolocation){onError({code:0});return;}
  if(!initial&&getPoint())focus(getPoint());
  navigationIntent=getNavigation();
  if(pending)return;
  pending=true;onBusy(true);
  geolocation.getCurrentPosition(({coords})=>{
   pending=false;onBusy(false);showLocation(coords);
   // A newer search, pan, or route selection still takes precedence over a late fix.
   if(getNavigation()!==navigationIntent)return;
   focus(getPoint());
  },error=>{
   pending=false;onBusy(false);onError(error);
  },{enableHighAccuracy:true,timeout:15000,maximumAge:60000});
 };
}
