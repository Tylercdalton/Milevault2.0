import test from 'node:test';import assert from 'node:assert/strict';import {createBackup,mergeBackup} from '../src/backup.js';
const fake=(d={})=>({getItem:k=>d[k]??null,setItem:(k,v)=>{d[k]=v},removeItem:k=>delete d[k]});
const a={id:'1',date:'2026-07-02',category:'Business',miles:2},b={...a,id:'2'};
test('backup merge preserves existing records and adds new ids',()=>{const storage=fake({mv_owner:'a',mv_trips:JSON.stringify([a])});const backup=createBackup(fake({mv_owner:'a',mv_trips:JSON.stringify([{...a,miles:999},b])}));const count=mergeBackup(backup,storage);assert.equal(count.trips,2);assert.equal(JSON.parse(storage.getItem('mv_trips'))[0].miles,2)});
test('backup rejects invalid trip and wrong owner',()=>{const storage=fake({mv_owner:'a'});const v=createBackup(fake({mv_owner:'b',mv_trips:JSON.stringify([a])}));assert.throws(()=>mergeBackup(v,storage),/different vault/);v.owner='a';v.data.mv_trips=[{...a,miles:-1}];assert.throws(()=>mergeBackup(v,storage),/invalid/);});
