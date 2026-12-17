import test from 'node:test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
test('beta auth rejects wrong code and admin secrets; accepts valid login',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'mv-api-'));const port=18787;
 const child=spawn(process.execPath,['server/index.js'],{env:{...process.env,PORT:String(port),MV_ACCOUNT_FILE:join(dir,'accounts.json'),MV_BETA_CODE:'test-code-not-production',MV_ADMIN_PASSWORD:'test-admin-not-production'}});
 try{
  await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('server timed out')),5000);child.stdout.once('data',()=>{clearTimeout(t);resolve()});child.once('error',reject)});
  const post=async(path,body)=>fetch('http://127.0.0.1:'+port+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const user={name:'Synthetic Test',email:'test@example.com',phone:'5550100',code:'wrong',password:'test-password-long'};
  assert.equal((await post('signup',user)).status,403);
  assert.equal((await post('signup',{...user,code:'test-code-not-production'})).status,201);
  assert.equal((await post('signup',{...user,code:'test-code-not-production'})).status,409);
  assert.equal((await post('login',{email:user.email,password:'incorrect'})).status,401);
  assert.equal((await post('login',user)).status,200);
  assert.equal((await post('admin/users',{password:'incorrect'})).status,401);
  const r=await post('admin/users',{password:'test-admin-not-production'});assert.equal(r.status,200);const j=await r.json();assert(!JSON.stringify(j).includes('test-password-long'));assert(!JSON.stringify(j).includes('"hash"'));
 }finally{child.kill();await rm(dir,{recursive:true,force:true})}
});
