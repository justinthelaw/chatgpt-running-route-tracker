import test from 'node:test';
import assert from 'node:assert/strict';
import { initRouteDetails } from '../public/route-details.mjs';

function setup(t,request){
 class Element{
  children=[];attributes=new Map();listeners=new Map();classList={toggle(){}};
  setAttribute(name,value){this.attributes.set(name,value);}
  append(child){this.children.push(child);}
  replaceChildren(...children){this.children=children;}
  addEventListener(name,fn){this.listeners.set(name,fn);}
  showModal(){this.open=true;}
  close(){this.open=false;this.listeners.get('close')?.();}
 }
 const previous=globalThis.document,elements=new Map();
 globalThis.document={getElementById(id){if(!elements.has(id))elements.set(id,new Element());return elements.get(id);},createElement(){return new Element();}};
 t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;});
 const saved=[],refreshes=[],starts=[];
 const ui=initRouteDetails({request,thumbnail:()=>new Element(),onSaveStart:()=>starts.push(true),onSaved:route=>saved.push(route),onRefresh:()=>refreshes.push(true),onView(){},onEdit(){}});
 const route={id:'route-status-test',revision:1,name:'Morning run',distance:1609.344,closed:true};
 ui.open(route);
 return {ui,route,saved,refreshes,starts,get:id=>elements.get(id),badges:()=>elements.get('route-detail-preview').children.filter(child=>child.className==='ran-badge')};
}
test('Ran and To Run wait for persistence, update the badge, and prevent duplicate writes',async t=>{
 const requests=[];let resolve;
 const app=setup(t,(path,options)=>{requests.push({path,options});return new Promise(done=>{resolve=done;});});
 assert.equal(app.get('route-to-run').attributes.get('aria-pressed'),'true');
 assert.equal(app.badges().length,0);
 const pending=app.get('route-ran').onclick();
 await app.get('route-ran').onclick();
 assert.equal(requests.length,1);assert.equal(app.ui.busy,true);assert.equal(app.get('route-to-run').disabled,true);
 assert.equal(app.badges().length,0,'do not claim Ran before the save succeeds');
 assert.deepEqual(JSON.parse(requests[0].options.body),{status:'ran',revision:1});
 resolve({...app.route,status:'ran',revision:2});await pending;
 assert.equal(app.ui.busy,false);assert.equal(app.badges().length,1);
 assert.equal(app.get('route-ran').attributes.get('aria-pressed'),'true');assert.equal(app.saved[0].status,'ran');
 const reset=app.get('route-to-run').onclick();
 assert.deepEqual(JSON.parse(requests[1].options.body),{status:'to_run',revision:2});
 resolve({...app.route,status:'to_run',revision:3});await reset;
 assert.equal(app.badges().length,0);assert.equal(app.get('route-to-run').attributes.get('aria-pressed'),'true');
});
test('failed status updates leave the current state intact and refresh conflicts',async t=>{
 const app=setup(t,async()=>{throw Object.assign(new Error('Route changed. Try again.'),{status:409});});
 await app.get('route-ran').onclick();
 assert.equal(app.badges().length,0);assert.equal(app.saved.length,0);assert.equal(app.refreshes.length,1);
 assert.equal(app.get('route-status-message').textContent,'Route changed. Try again.');
 assert.equal(app.get('route-ran').disabled,false);
 app.ui.refresh([{...app.route,status:'ran',revision:2}]);
 assert.equal(app.badges().length,1,'a shared update is reflected in an open route');
 app.ui.refresh([]);assert.equal(app.get('route-dialog').open,false,'a deleted route cannot stay open');
});
