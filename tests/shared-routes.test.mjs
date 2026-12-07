import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { siteConfig } from '../public/site-config.mjs';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

async function startWorker(t, outboundService) {
  const root = resolve('dist/server');
  const config = JSON.parse(await readFile(resolve(root, 'wrangler.json'), 'utf8'));
  const files = (await readdir(root, { recursive: true }))
    .filter(file => /\.m?js$/.test(file) && file !== 'index.js');
  const modules = ['index.js', ...files].map(file => ({ type: 'ESModule', path: resolve(root, file) }));
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules, modulesRoot: root, compatibilityDate: config.compatibility_date,
    compatibilityFlags: config.compatibility_flags, d1Databases: ['DB'], outboundService, cf: false,
    assets: { directory: 'dist/client', binding: 'ASSETS', routerConfig: { has_user_worker: true } },
  }));
  t.after(() => mf.dispose());
  const database = await mf.getD1Database('DB');
  for (const file of (await readdir('drizzle')).filter(file => file.endsWith('.sql')).sort()) {
    const sql = await readFile(resolve('drizzle', file), 'utf8');
    for (const statement of sql.split('--> statement-breakpoint')) await database.prepare(statement).run();
  }
  return { mf, database };
}

test('authorized collaborators share CRUD, stale edits are rejected, and deletion persists', async t => {
  const { mf, database } = await startWorker(t);
  const call=async(user,path,method='GET',data,origin)=>{
   const headers={...(user?{'oai-authenticated-user-id':user}:{}),...(data!==undefined?{'Content-Type':'application/json'}:{}),...(origin?{Origin:origin}:{})};
   const r=await mf.dispatchFetch('https://routes.test'+path,{method,headers,...(data!==undefined?{body:JSON.stringify(data)}:{})});
   const body=await r.text();let parsed;try{parsed=JSON.parse(body);}catch{parsed=body.slice(0,300);}
   return {status:r.status,data:parsed};
  };
  assert.equal((await call(null,'/api/routes')).status,401);
  assert.deepEqual((await call('owner-example','/api/routes')).data.routes,[]);
  const route={id:'test-shared-route-123',name:'Morning Run',color:'#426bcb',points:[[10.001,20.004],[10.002,20.004]],segments:[{coordinates:[[10.001,20.004],[10.002,20.004]],mode:'walking'}],closed:false,city:'Example City'};
  assert.equal((await call('owner-example','/api/routes','POST',route,'https://other.test')).status,403);
  const created=await call('owner-example','/api/routes','POST',route);assert.equal(created.status,201,JSON.stringify(created));assert.equal(created.data.revision,1);
  assert.equal(created.data.status,'to_run');
  await database.prepare("UPDATE routes SET data=json_remove(data,'$.status') WHERE id=?").bind(route.id).run();
  assert.equal((await call('owner-example','/api/routes','POST',route)).status,200,'create retries are idempotent');
  const shared=await call('editor-example','/api/routes');assert.equal(shared.data.routes.length,1);assert.equal(shared.data.routes[0].name,'Morning Run');
  assert.equal(shared.data.routes[0].status,'to_run','older saved routes default to To Run');
  const edited=await call('editor-example','/api/routes/'+route.id,'PUT',{...route,name:'Our Morning Run',revision:1});assert.equal(edited.status,200,JSON.stringify(edited));assert.equal(edited.data.revision,2);
  assert.equal((await call('owner-example','/api/routes/'+route.id,'PUT',{...route,name:'Stale edit',revision:1})).status,409);
  assert.equal((await call('owner-example','/api/routes/'+route.id,'DELETE',{revision:1})).status,409);
  const reread=await call('owner-example','/api/routes');assert.equal(reread.data.routes[0].name,'Our Morning Run');
  const statusPath='/api/routes/'+route.id;
  assert.equal((await call(null,statusPath,'PATCH',{status:'ran',revision:2})).status,401);
  assert.equal((await call('owner-example',statusPath,'PATCH',{status:'ran',revision:2},'https://other.test')).status,403);
  assert.equal((await call('owner-example',statusPath,'PATCH',{status:'done',revision:2})).status,400);
  assert.equal((await call('owner-example',statusPath,'PATCH',{status:'ran'})).status,400);
  assert.equal((await call('owner-example',statusPath,'PATCH',{status:'ran',revision:2,note:'é'.repeat(2200)})).status,413);
  assert.equal((await call('owner-example',statusPath,'PATCH',null)).status,400);
  const crossSite=await mf.dispatchFetch('https://routes.test'+statusPath,{
   method:'PATCH',headers:{'oai-authenticated-user-id':'owner-example','Content-Type':'application/json','Sec-Fetch-Site':'cross-site'},
   body:JSON.stringify({status:'ran',revision:2}),
  });
  assert.equal(crossSite.status,403);
  const wrongType=await mf.dispatchFetch('https://routes.test'+statusPath,{
   method:'PATCH',headers:{'oai-authenticated-user-id':'owner-example','Content-Type':'text/plain; type=application/json'},
   body:JSON.stringify({status:'ran',revision:2}),
  });
  assert.equal(wrongType.status,415);
  const ran=await call('owner-example',statusPath,'PATCH',{status:'ran',revision:2,points:[[0,0],[0,1]]});
  assert.equal(ran.status,200);assert.equal(ran.data.status,'ran');assert.equal(ran.data.revision,3);
  assert.deepEqual(ran.data.points,route.points,'a status update must never change the path');
  assert.deepEqual(ran.data.segments,route.segments);assert.equal(ran.data.distance,edited.data.distance);
  assert.equal((await call('editor-example','/api/routes')).data.routes[0].status,'ran','completion is shared and survives a fresh read');
  assert.equal((await call('editor-example',statusPath,'PATCH',{status:'to_run',revision:2})).status,409);
  assert.equal((await call('editor-example',statusPath,'PUT',{...route,status:'to_run',revision:2})).status,409);
  const legacyEdit=await call('editor-example',statusPath,'PUT',{...route,name:'Renamed completed run',revision:3});
  assert.equal(legacyEdit.status,200);assert.equal(legacyEdit.data.status,'ran','editing from an older client preserves completion');
  const toRun=await call('editor-example',statusPath,'PATCH',{status:'to_run',revision:4});
  assert.equal(toRun.status,200);assert.equal(toRun.data.status,'to_run');assert.equal(toRun.data.revision,5);
  assert.equal((await call('owner-example','/api/routes')).data.routes[0].status,'to_run');
  assert.equal((await call('editor-example',statusPath,'DELETE',{revision:5})).status,200);
  assert.deepEqual((await call('owner-example','/api/routes')).data.routes,[]);
  assert.equal((await call('owner-example','/api/routes','POST',route)).status,409,
    'a retry after a collaborator deletes the route must not recreate it');
  assert.deepEqual((await call('editor-example','/api/routes')).data.routes,[]);
  assert.equal((await call('editor-example',statusPath,'PUT',{...route,revision:6})).status,409);
  assert.equal((await call('editor-example',statusPath,'PATCH',{status:'ran',revision:6})).status,409);
  assert.equal((await call('editor-example',statusPath,'DELETE',{revision:6})).status,409);
  const tombstone=await database.prepare('SELECT data,created_by,updated_by,created_at,updated_at,deleted_at FROM routes WHERE id=?').bind(route.id).first();
  assert.ok(tombstone.deleted_at > 0);
  assert.deepEqual(JSON.parse(tombstone.data),{});
  assert.deepEqual([tombstone.created_by,tombstone.updated_by,tombstone.created_at,tombstone.updated_at],['','',0,0]);
  assert.equal((await call('owner-example','/api/routes','POST',{...route,id:'test-new-copy-123'})).status,201,
    'the same route can be saved as a new copy with a fresh ID');
  assert.equal((await call('owner-example','/api/routes','POST',{...route,color:'not-a-color'})).status,400);
  assert.equal((await call('owner-example','/api/routes','POST',{...route,status:'done'})).status,400);
  assert.equal((await call('owner-example','/api/route-path','POST',{from:[0,0],to:[0,120]})).status,400);
  assert.equal((await call(null,'/api/landmarks')).status,401);
  assert.deepEqual((await call('owner-example','/api/landmarks')).data.landmarks,[],'a fresh Site has no seeded landmarks');
  const landmark={id:'test-landmark-123',name:'Coffee stop',point:[10.002,20.004],color:'#bd595c'};
  assert.equal((await call('owner-example','/api/landmarks','POST',landmark)).status,201);
  assert.equal((await call('owner-example','/api/landmarks','POST',landmark)).status,200,'retry must not duplicate');
  assert.equal((await call('editor-example','/api/landmarks')).data.landmarks[0].name,'Coffee stop');assert.equal((await call('editor-example','/api/landmarks')).data.landmarks[0].color,'#bd595c');
  const updatedLandmark=await call('editor-example','/api/landmarks/'+landmark.id,'PUT',{...landmark,name:'Our coffee stop',point:[10.003,20.004],color:'#4b9076',revision:1});assert.equal(updatedLandmark.status,200);assert.equal(updatedLandmark.data.revision,2);assert.equal(updatedLandmark.data.color,'#4b9076');
  assert.equal((await call('owner-example','/api/landmarks/'+landmark.id,'PUT',{...landmark,revision:1})).status,409);
  assert.equal((await call('owner-example','/api/landmarks/'+landmark.id,'DELETE',{revision:1})).status,409);
  assert.equal((await call('owner-example','/api/landmarks/'+landmark.id,'DELETE',{revision:2})).status,200);
  assert.deepEqual((await call('editor-example','/api/landmarks')).data.landmarks,[]);
  assert.equal((await call('owner-example','/api/landmarks','POST',{...landmark,point:[100,0]})).status,400);
  assert.equal((await call('owner-example','/api/landmarks','POST',{...landmark,color:'red'})).status,400);
  const legacy={id:'legacy-landmark-123',name:'Old pin',point:[18,-66]};
  assert.equal((await call('owner-example','/api/landmarks','POST',legacy)).data.color,'#161616');
  await call('owner-example','/api/landmarks/'+legacy.id,'PUT',{...legacy,color:'#426bcb',revision:1});
  const legacyRename=await call('editor-example','/api/landmarks/'+legacy.id,'PUT',{...legacy,name:'Renamed by old client',revision:2});assert.equal(legacyRename.data.color,'#426bcb');
  const page=await mf.dispatchFetch('https://routes.test/');const html=await page.text();assert.equal(page.status,200);assert.ok(html.includes(`<title>${siteConfig.title.replaceAll("'", '&#39;')}</title>`));assert.ok(!html.includes('<footer'));
  assert.match(page.headers.get('content-security-policy') || '',/script-src 'self'/);
  assert.equal(page.headers.get('x-content-type-options'),'nosniff');
  assert.match(page.headers.get('permissions-policy') || '',/geolocation=\(self\)/);
  for(const path of ['/map.mjs','/route-gallery.mjs','/route-details.mjs','/locator.mjs','/landmarks.mjs','/color-picker.mjs','/map.css','/vendor/leaflet.js','/site-config.mjs',siteConfig.locationMarker.image])assert.equal((await mf.dispatchFetch('https://routes.test'+path)).status,200,path);
});

test('place search and walking directions reuse cached upstream responses', async t => {
  const from = [10.001, 20.004];
  const to = [10.002, 20.004];
  const requests = [];
  const { mf } = await startWorker(t, request => {
    const url = new URL(request.url);
    requests.push(url);
    if (url.hostname === 'photon.komoot.io' && url.pathname === '/api/') {
      return Response.json({ features: [{
        geometry: { coordinates: [from[1], from[0]] },
        properties: { name: 'Park', city: 'Example City', country: 'Example Region' },
      }] });
    }
    if (url.hostname === 'valhalla1.openstreetmap.de' && url.pathname === '/route') {
      return Response.json({ trip: { legs: [{ shape: 'oelaR_i}ce@o}@?' }] } });
    }
    return new Response(null, { status: 404 });
  });
  const headers = { 'oai-authenticated-user-id': 'test-runner' };
  for (let attempt = 0; attempt < 2; attempt++) {
    const places = await mf.dispatchFetch('https://routes.test/api/places?q=Park', { headers });
    const result = await places.json();
    assert.equal(places.status, 200, JSON.stringify({ result, requests }));
    const [place] = result.places;
    assert.deepEqual(place.point, from);
    assert.equal(place.label, 'Park, Example City, Example Region');

    const path = await mf.dispatchFetch('https://routes.test/api/route-path', {
      method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to }),
    });
    const segment = await path.json();
    assert.equal(path.status, 200, JSON.stringify({ segment, requests }));
    assert.deepEqual(segment, { mode: 'walking', coordinates: [from, to] });
  }
  assert.equal(requests.length, 2);
  assert.equal(requests[0].searchParams.get('q'), 'Park');
  const walk = JSON.parse(requests[1].searchParams.get('json'));
  assert.equal(walk.costing, 'pedestrian');
  assert.deepEqual(walk.locations, [from, to].map(([lat, lon]) => ({ lat, lon })));
});

test('reverse geocoding rejects an upstream redirect without following it', async t => {
  const requests = [];
  const { mf } = await startWorker(t, request => {
    requests.push(new URL(request.url));
    return Response.redirect('https://example.test/other-location', 302);
  });
  const result = await mf.dispatchFetch('https://routes.test/api/places?lat=10.001&lon=20.004', {
    headers: { 'oai-authenticated-user-id': 'test-runner' },
  });
  assert.equal(result.status, 502);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].origin, 'https://photon.komoot.io');
  assert.equal(requests[0].pathname, '/reverse');
  assert.equal(requests[0].searchParams.get('lat'), '10.00');
  assert.equal(requests[0].searchParams.get('lon'), '20.00');
});
