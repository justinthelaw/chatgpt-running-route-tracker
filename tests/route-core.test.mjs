import test from 'node:test';
import assert from 'node:assert/strict';
import { distance, radiusBounds, locationViewZoom, unwrap, routeVisible, decodePolyline, validateRoute, routeDistance } from '../public/route-core.mjs';

function viewportCorners(point,size,zoom){
 const scale=256*2**zoom,latitude=point[0]*Math.PI/180;
 const center=[(point[1]+180)/360*scale,(1-Math.asinh(Math.tan(latitude))/Math.PI)/2*scale];
 return [-1,1].flatMap(x=>[-1,1].map(y=>{
  const pixel=[center[0]+x*size[0]/2,center[1]+y*size[1]/2];
  return [Math.atan(Math.sinh(Math.PI*(1-2*pixel[1]/scale)))*180/Math.PI,pixel[0]/scale*360-180];
 }));
}
test('location viewport corners stay within one mile on phone, tablet, and desktop',()=>{
 const radius=1609.344;
 for(const point of [[18.45,-66.05],[0,0],[51.5,-0.1],[80,179.99],[-80,-179.99]]){
  for(const size of [[370,400],[345,650],[768,500],[1360,650],[1920,450]]){
   for(const zoomSnap of [.25,1]){
    const zoom=locationViewZoom(point,size,{zoomSnap});
    const farthest=Math.max(...viewportCorners(point,size,zoom).map(p=>distance(point,p)));
    assert.ok(farthest<=radius,`${point}, ${size}: ${farthest/1609.344} miles`);
    assert.ok(farthest>radius/2**zoomSnap*.99,'choose the closest supported zoom inside the radius');
   }
  }
 }
});
test('the screenshot-sized phone view is substantially closer than the old padded view',()=>{
 const point=[18.45,-66.05],size=[370,400];
 assert.equal(locationViewZoom(point,size),14.75);
 const oldRadius=Math.max(...viewportCorners(point,size,12.25).map(p=>distance(point,p)));
 assert.ok(oldRadius>5*1609.344,'old view extended past five miles at the corners');
});

test('1-mile home bounds and 10-mile route bounds fit their stated radii', () => {
 for (const p of [[0,0],[18.45,-66.05],[51.5,-0.1],[65,179.99],[-65,-179.99]]) {
  for(const miles of [1,10]){
   const b=miles===1?radiusBounds(p):radiusBounds(p,miles*1609.344);
   assert.ok(Math.abs(distance(p,[b[1][0],p[1]])-miles*1609.344)<1);
   assert.ok(Math.abs(distance(p,[p[0],b[1][1]])-miles*1609.344)<1);
   assert.ok(b[0][1]<p[1] && b[1][1]>p[1]);
  }
 }
});
test('dateline routes use the short crossing',()=>{
 const coords=unwrap([[0,179.9],[0,-179.9]],180);
 assert.ok(Math.abs(coords[1][1]-coords[0][1])<1);
 assert.ok(distance([0,179.9],[0,-179.9])<23000);
});
test('in-view cards follow path intersection, including crossing segments',()=>{
 const b=[[0,0],[1,1]];
 assert.equal(routeVisible({points:[[.5,.5]],segments:[]},b,.5),true);
 assert.equal(routeVisible({points:[],segments:[{coordinates:[[.5,-1],[.5,2]]}]},b,.5),true);
 assert.equal(routeVisible({points:[],segments:[{coordinates:[[-1,.5],[.5,2]]}]},b,.5),false);
});
test('polyline decoding rejects malformed data and decodes Google example',()=>{
 const p=decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@',5);
 assert.deepEqual(p,[[38.5,-120.2],[40.7,-120.95],[43.252,-126.453]]);
 assert.throws(()=>decodePolyline('~~~~'));
});
const good=()=>({name:'Morning loop',color:'#476bc5',points:[[18,-66],[18.001,-66]],segments:[{coordinates:[[18,-66],[18.001,-66]],mode:'walking'}],closed:false});
test('saved-route validation rejects invalid data and incomplete loops',()=>{
 assert.ok(validateRoute(good()).ok);
 for(const change of [{name:''},{color:'red'},{color:['#426bcb']},{points:[[91,0],[1,0]]},{segments:[]},{closed:true}]) assert.equal(validateRoute({...good(),...change}).ok,false);
 assert.ok(routeDistance(good())>110);
});
test('a loop uses one shared start/end location and preserves direct-mode labels',()=>{
 const r=good(); r.points.push(r.points[0]);r.segments.push({coordinates:[r.points[1],r.points[0]],mode:'direct'});r.closed=true;
 assert.ok(validateRoute(r).ok);
 assert.equal(validateRoute({...r,segments:[...r.segments,{coordinates:[[0,0],[1,1]],mode:'walking'}]}).ok,false);
});

test('connected walking segments render as one seamless run without changing saved geometry',async()=>{
 const {displayRouteRuns}=await import('../public/route-core.mjs');
 const route={segments:[{mode:'walking',coordinates:[[0,0],[0,.001]]},{mode:'walking',coordinates:[[0,.001],[.0003,.002]]}]};
 const original=structuredClone(route),runs=displayRouteRuns(route);
 assert.equal(runs.length,1);assert.ok(runs[0].coordinates.length>3);assert.deepEqual(runs[0].coordinates[0],[0,0]);assert.deepEqual(runs[0].coordinates.at(-1),[.0003,.002]);assert.deepEqual(route,original);
});
test('sharp turns, U-turns, gaps, and explicit free-draw boundaries stay intact',async()=>{
 const {displayRouteRuns}=await import('../public/route-core.mjs');
 const make=(end,mode='walking',start=[0,.001])=>({segments:[{mode:'walking',coordinates:[[0,0],[0,.001]]},{mode,coordinates:[start,end]}]});
 assert.deepEqual(displayRouteRuns(make([.001,.001]))[0].coordinates,[[0,0],[0,.001],[.001,.001]]);
 assert.deepEqual(displayRouteRuns(make([0,0]))[0].coordinates,[[0,0],[0,.001],[0,0]]);
 assert.equal(displayRouteRuns(make([0,.002],'direct')).length,2);
 assert.equal(displayRouteRuns(make([0,.004],'walking',[0,.003])).length,2);
});
test('nearby route framing clips at ten miles and includes crossings with endpoints outside',async()=>{
 const {nearbyRouteCoordinates}=await import('../public/route-core.mjs');
 const line=coordinates=>({segments:[{coordinates}]});
 const p=nearbyRouteCoordinates([line([[0,-1],[0,1]]),line([[30,30],[30,31]])],[0,0],10*1609.344);
 assert.equal(p.length,2);assert.ok(p.every(point=>Math.abs(distance([0,0],point)-10*1609.344)<1));
 assert.deepEqual(nearbyRouteCoordinates([line([[30,30],[30,31]])],[0,0]),[]);
 const dateline=nearbyRouteCoordinates([line([[0,179.8],[0,-179.8]])],[0,180]);assert.equal(dateline.length,2);assert.ok(dateline.every(point=>distance([0,180],point)<=10*1609.344+1));
});
