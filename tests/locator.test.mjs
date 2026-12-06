import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocator } from '../public/locator.mjs';

function setup(point=null) {
 let navigation=0;
 const requests=[],focused=[],busy=[],errors=[];
 const home=createLocator({
  geolocation:{getCurrentPosition(success,error,options){requests.push({success,error,options});}},
  getNavigation:()=>navigation,getPoint:()=>point,
  focus:p=>{focused.push(p);navigation++;},showLocation:coords=>{point=[coords.latitude,coords.longitude];},
  onBusy:value=>busy.push(value),onError:error=>errors.push(error)
 });
 return {home,requests,focused,busy,errors,navigate:()=>navigation++,resolve:(i=0)=>requests[i].success({coords:{latitude:18.45,longitude:-66.05,accuracy:200000}})};
}

test('initial GPS centers on the location without widening for reported GPS uncertainty',()=>{
 const app=setup();app.home(true);app.resolve();
 assert.deepEqual(app.focused,[[18.45,-66.05]]);
 assert.deepEqual(app.busy,[true,false]);
});
test('locator taps renew a pending request after navigation instead of being ignored',()=>{
 const app=setup();app.home(true);app.navigate();app.home();app.home();app.resolve();
 assert.equal(app.requests.length,1);
 assert.deepEqual(app.focused,[[18.45,-66.05]]);
});
test('known location recenters immediately and a fresh fix updates the center',()=>{
 const app=setup([51.5,-0.1]);app.home();
 assert.deepEqual(app.focused,[[51.5,-0.1]]);
 app.resolve();
 assert.deepEqual(app.focused,[[51.5,-0.1],[18.45,-66.05]]);
});
test('later user navigation cancels pending recentering',()=>{
 const app=setup();app.home();app.navigate();app.resolve();
 assert.equal(app.focused.length,0);
 app.home();
 assert.deepEqual(app.focused,[[18.45,-66.05]],'latest GPS still updates the location marker');
});
test('GPS failure clears busy state and allows another request',()=>{
 const app=setup();app.home();app.requests[0].error({code:1});app.home();app.resolve(1);
 assert.deepEqual(app.busy,[true,false,true,false]);
 assert.deepEqual(app.errors,[{code:1}]);
 assert.deepEqual(app.focused,[[18.45,-66.05]]);
});
