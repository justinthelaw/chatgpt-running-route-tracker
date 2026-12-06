const R = 6371008.8;
const rad = d => d * Math.PI / 180;
export const validPoint = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180;
export function distance(a, b) {
  const h = Math.sin(rad(b[0]-a[0])/2)**2 + Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(rad(b[1]-a[1])/2)**2;
  return 2*R*Math.asin(Math.sqrt(Math.min(1,h)));
}
export function radiusBounds(point, metres = 1609.344) {
  const d = metres/R, lat = rad(point[0]);
  const dx = Math.abs(lat)+d >= Math.PI/2 ? Math.PI : Math.asin(Math.sin(d)/Math.cos(lat));
  return [[Math.max(-85.0511,Math.min(85.0511,point[0]-d*180/Math.PI)),point[1]-dx*180/Math.PI],[Math.min(85.0511,Math.max(-85.0511,point[0]+d*180/Math.PI)),point[1]+dx*180/Math.PI]];
}
// Size the whole viewport, including its corners, within the location radius.
// Rounding inward prevents padding or the map's zoom steps from widening it.
export function locationViewZoom(point, size, {radius=1609.344,zoomSnap=.25,minZoom=2,maxZoom=19}={}) {
  const latitude=rad(Math.max(-85.0511,Math.min(85.0511,point[0])));
  const halfWidth=Math.max(1,size[0])/2,halfHeight=Math.max(1,size[1])/2;
  const mercatorY=Math.log(Math.tan(Math.PI/4+latitude/2));
  const estimate=Math.log2(2*Math.PI*R*Math.cos(latitude)*Math.hypot(halfWidth,halfHeight)/(256*radius));
  let zoom=Math.max(minZoom,Math.ceil(estimate/zoomSnap)*zoomSnap);
  while(zoom<maxZoom){
    const radiansPerPixel=2*Math.PI/(256*2**zoom);
    const longitude=point[1]+halfWidth*radiansPerPixel*180/Math.PI;
    const corners=[-1,1].map(sign=>[
      (2*Math.atan(Math.exp(mercatorY+sign*halfHeight*radiansPerPixel))-Math.PI/2)*180/Math.PI,
      longitude
    ]);
    if(corners.every(corner=>distance(point,corner)<=radius))break;
    zoom+=zoomSnap;
  }
  return Math.min(maxZoom,zoom);
}
export function unwrap(points, reference = points[0]?.[1] || 0) {
  let previous = reference;
  return points.map(([lat,lon]) => { const x=lon+360*Math.round((previous-lon)/360);previous=x;return [lat,x]; });
}
function intersects(a,b,bounds) {
  let t0=0,t1=1;
  const dx=b[1]-a[1],dy=b[0]-a[0];
  const p=[-dx,dx,-dy,dy],q=[a[1]-bounds[0][1],bounds[1][1]-a[1],a[0]-bounds[0][0],bounds[1][0]-a[0]];
  for(let i=0;i<4;i++) {
    if(p[i]===0) {if(q[i]<0)return false;}
    else {const t=q[i]/p[i];if(p[i]<0)t0=Math.max(t0,t);else t1=Math.min(t1,t);if(t0>t1)return false;}
  }
  return true;
}
export function routeVisible(route,bounds,reference) {
  const lines = route.segments?.length ? route.segments.map(s=>s.coordinates) : [route.points];
  return lines.some(line=>{
    const coords=unwrap(line,reference);
    return coords.some((p,i)=>i?intersects(coords[i-1],p,bounds):p[0]>=bounds[0][0]&&p[0]<=bounds[1][0]&&p[1]>=bounds[0][1]&&p[1]<=bounds[1][1]);
  });
}
export function decodePolyline(encoded, precision=6) {
  if(typeof encoded!=='string'||encoded.length>500000)throw new Error('Invalid route geometry');
  let index=0,lat=0,lon=0; const points=[],factor=10**precision;
  const read=()=>{let value=0,shift=0,b;do{if(index>=encoded.length||shift>30)throw new Error('Truncated route geometry');b=encoded.charCodeAt(index++)-63;if(b<0||b>63)throw new Error('Invalid route geometry');value|=(b&31)<<shift;shift+=5;}while(b>=32);return value&1?~(value>>1):value>>1;};
  while(index<encoded.length){lat+=read();lon+=read();points.push([lat/factor,lon/factor]);}
  return points;
}
export function routeDistance(route) {
  return route.segments.reduce((sum,s)=>sum+s.coordinates.reduce((n,p,i)=>n+(i?distance(s.coordinates[i-1],p):0),0),0);
}
export function validateRoute(r) {
  if(!r||typeof r!=='object'||typeof r.name!=='string'||!r.name.trim()||r.name.trim().length>80)return {ok:false,error:'Give your route a name (up to 80 characters).'};
  if(typeof r.color!=='string'||!/^#[0-9a-f]{6}$/i.test(r.color))return {ok:false,error:'Choose a route color.'};
  if(r.status!==undefined&&!['to_run','ran'].includes(r.status))return {ok:false,error:'Choose Ran or To Run.'};
  if(!Array.isArray(r.points)||r.points.length<2||r.points.length>200||!r.points.every(validPoint))return {ok:false,error:'A route needs 2–200 valid points.'};
  if(typeof r.closed!=='boolean'||!Array.isArray(r.segments)||r.segments.length!==r.points.length-1)return {ok:false,error:'Finish every route segment before saving.'};
  let total=0;
  for(let i=0;i<r.segments.length;i++){
    const s=r.segments[i];
    if(!s||!['walking','direct'].includes(s.mode)||!Array.isArray(s.coordinates)||s.coordinates.length<2||!s.coordinates.every(validPoint))return {ok:false,error:'Invalid route segment.'};
    total+=s.coordinates.length;
    if(total>50000)return {ok:false,error:'This route has too much detail. Split it into two routes.'};
    if(distance(s.coordinates[0],r.points[i])>30||distance(s.coordinates.at(-1),r.points[i+1])>30)return {ok:false,error:'Route segments must connect to their markers.'};
  }
  if(r.closed&&distance(r.points[0],r.points.at(-1))>3)return {ok:false,error:'Connect the route back to its start to close the loop.'};
  return {ok:true,value:{name:r.name.trim(),color:r.color.toLowerCase(),points:r.points,segments:r.segments.map(s=>({coordinates:s.coordinates,mode:s.mode})),closed:r.closed,city:typeof r.city==='string'?r.city.slice(0,120):'',distance:routeDistance(r),status:r.status??'to_run'}};
}

// Visual-only geometry: join contiguous sections before stroking so outlines
// cannot cover the previous segment. Gentle walking joins get a short fillet;
// real corners, U-turns, endpoints, free-draw lines, and stored distances stay exact.
export function displayRouteRuns(route) {
  const runs=[];
  for(const segment of route.segments){
    if(!segment.coordinates.length)continue;
    let run=runs.at(-1);
    if(run && run.mode===segment.mode && distance(run.coordinates.at(-1),segment.coordinates[0])<.5){
      run.joints.add(run.coordinates.length-1);
    }else{run={mode:segment.mode,coordinates:[],joints:new Set()};runs.push(run);}
    for(const point of segment.coordinates){if(!run.coordinates.length||distance(run.coordinates.at(-1),point)>.05)run.coordinates.push([...point]);}
  }
  return runs.map(run=>{
    const line=unwrap(run.coordinates),out=[];
    for(let i=0;i<line.length;i++){
      const b=line[i],a=line[i-1],c=line[i+1];
      if(run.mode!=='walking'||!run.joints.has(i)||!a||!c){out.push(b);continue;}
      const cos=Math.max(.001,Math.cos(rad(b[0]))),u=[(b[1]-a[1])*cos,b[0]-a[0]],v=[(c[1]-b[1])*cos,c[0]-b[0]];
      const len1=distance(a,b),len2=distance(b,c),den=Math.hypot(...u)*Math.hypot(...v);
      const angle=den?Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/den)))*180/Math.PI:0;
      if(angle<8||angle>70||len1<1||len2<1){out.push(b);continue;}
      const trim=Math.min(6,len1*.25,len2*.25);
      const before=b.map((n,j)=>n+(a[j]-n)*trim/len1),after=b.map((n,j)=>n+(c[j]-n)*trim/len2);
      for(let step=0;step<=6;step++){const t=step/6;out.push(b.map((n,j)=>(1-t)**2*before[j]+2*(1-t)*t*n+t*t*after[j]));}
    }
    return {mode:run.mode,coordinates:out};
  });
}

// Clip route legs to a nearby circle before fitting the view. A long crossing
// still counts when both original vertices lie outside the radius.
export function nearbyRouteCoordinates(routes,center,maxMetres=10*1609.344){
  const cos=Math.max(.001,Math.cos(rad(center[0]))),points=[];
  const xy=p=>[R*rad(p[1]-center[1])*cos,R*rad(p[0]-center[0])];
  const bounded=p=>{
    let result=p;
    for(let i=0;i<3;i++){const d=distance(center,result);if(d<=maxMetres)break;const f=maxMetres/d;result=result.map((n,j)=>center[j]+(n-center[j])*f);}
    return result;
  };
  for(const route of routes){
    const lines=route.segments?.length?route.segments.map(s=>s.coordinates):[route.points||[]];
    for(const line of lines){
      const coords=unwrap(line,center[1]);
      if(coords.length===1&&distance(center,coords[0])<=maxMetres)points.push(coords[0]);
      for(let i=1;i<coords.length;i++){
        const a=coords[i-1],b=coords[i],p=xy(a),q=xy(b),d=[q[0]-p[0],q[1]-p[1]],aa=d[0]**2+d[1]**2;
        if(!aa){if(distance(center,a)<=maxMetres)points.push(a);continue;}
        const bb=2*(p[0]*d[0]+p[1]*d[1]),cc=p[0]**2+p[1]**2-maxMetres**2,disc=bb**2-4*aa*cc;
        if(disc<0)continue;
        const root=Math.sqrt(disc),lo=Math.max(0,(-bb-root)/(2*aa)),hi=Math.min(1,(-bb+root)/(2*aa));
        if(lo>hi)continue;
        for(const t of [lo,hi])points.push(bounded(a.map((n,j)=>n+(b[j]-n)*t)));
      }
    }
  }
  return points;
}
