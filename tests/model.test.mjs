import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultProject,clone,totals,worldPlacement,mergeProjects,validateProject,diagnostics,budgetCSV} from '../model.js';

test('budget separates unknown, monthly, paid and outstanding amounts',()=>{
 const s=defaultProject();s.items=s.items.slice(0,4);
 Object.assign(s.items[0],{price:100,quantity:2,status:'Есть'});
 Object.assign(s.items[1],{price:50,quantity:1,recurring:true});
 Object.assign(s.items[2],{price:300,quantity:1});
 assert.deepEqual(totals(s),{oneOff:500,monthly:50,remaining:300,unknown:1,count:5});
});
test('ribbon printer follows table translation and rotation',()=>{
 const s=defaultProject(),table=s.placements.find(x=>x.id==='p-table'),printer=s.placements.find(x=>x.id==='p-citizen');
 const a=worldPlacement(s,printer);table.x+=80;table.y+=20;let b=worldPlacement(s,printer);
 assert.equal(b.x-a.x,80);assert.equal(b.y-a.y,20);
 table.rotation=90;b=worldPlacement(s,printer);assert.equal(b.rotation,90);
 assert.ok(!diagnostics(s).some(x=>x.text.includes('выходит за столешницу')));
});
test('concurrent edits to different fields merge and same-field edits conflict',()=>{
 const base=defaultProject(),local=clone(base),remote=clone(base);
 local.items[0].price=700;remote.items[1].price=300;
 let result=mergeProjects(base,local,remote);assert.equal(result.conflicts.length,0);
 assert.equal(result.document.items[0].price,700);assert.equal(result.document.items[1].price,300);
 remote.items[0].price=900;result=mergeProjects(base,local,remote);
 assert.ok(result.conflicts.includes('project.items.xerox.price'));
 assert.equal(mergeProjects(base,local,remote,true).document.items[0].price,700);
});
test('deleted objects and new objects merge without resurrecting unchanged data',()=>{
 const base=defaultProject(),local=clone(base),remote=clone(base);
 local.items=local.items.filter(x=>x.id!=='paper-rack');remote.items.push({...remote.items[3],id:'new-rack'});
 const result=mergeProjects(base,local,remote);assert.equal(result.conflicts.length,0);
 assert.ok(!result.document.items.some(x=>x.id==='paper-rack'));assert.ok(result.document.items.some(x=>x.id==='new-rack'));
});
test('import rejects orphaned equipment and invalid amounts; CSV escapes formula cells',()=>{
 const s=defaultProject();assert.doesNotThrow(()=>validateProject(s));
 s.placements[2].parentId='missing';assert.throws(()=>validateProject(s));
 s.placements[2].parentId='p-table';s.items[0].price=-10;assert.throws(()=>validateProject(s));
 s.items[0].price=null;s.items[0].name='=1+1';assert.ok(budgetCSV(s).includes("\"'=1+1\""));
 s.suppliers=[{id:'" invalid',name:'Test',category:'',phone:'',url:'',notes:''}];assert.throws(()=>validateProject(s));
});
