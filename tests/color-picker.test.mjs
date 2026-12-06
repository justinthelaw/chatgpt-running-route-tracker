import test from 'node:test';
import assert from 'node:assert/strict';
import { initColorPicker, hexToHsv, hsvToHex } from '../public/color-picker.mjs';

test('color conversion preserves route, landmark, black, white and gray colors',()=>{
 for(const color of ['#426bcb','#bd595c','#4b9076','#161616','#000000','#ffffff','#888888'])assert.equal(hsvToHex(hexToHsv(color)),color);
});
test('the shared picker changes only its current route or landmark target',t=>{
 const original=globalThis.document;
 class Element {
  value='';listeners=new Map();style={setProperty(){}};
  addEventListener(name,fn){this.listeners.set(name,fn);}
  setAttribute(){} append(){} showModal(){this.open=true;}
  close(){this.open=false;this.listeners.get('close')?.();}
 }
 const elements=new Map();
 globalThis.document={getElementById(id){if(!elements.has(id))elements.set(id,new Element());return elements.get(id);},createElement(){return new Element();}};
 t.after(()=>{if(original===undefined)delete globalThis.document;else globalThis.document=original;});
 const picker=initColorPicker(),changes={route:[],landmark:[]};
 picker.open({color:'#426bcb',title:'Route color',onChange:color=>changes.route.push(color)});
 assert.deepEqual(changes,{route:[],landmark:[]},'opening must not dirty either editor');
 const hex=elements.get('color-hex');hex.value='#bd595c';hex.listeners.get('change')();elements.get('color-dialog').close();
 picker.open({color:'#161616',title:'Landmark color',onChange:color=>changes.landmark.push(color)});
 hex.value='#4b9076';hex.listeners.get('change')();elements.get('color-dialog').close();
 hex.value='#ffffff';hex.listeners.get('change')();
 assert.deepEqual(changes,{route:['#bd595c'],landmark:['#4b9076']});
});
