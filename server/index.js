// Same-origin account API. Trip data is never accepted by this API.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {randomBytes,randomUUID,scryptSync,timingSafeEqual} from 'node:crypto';
const port=Number(process.env.PORT||8787);
const dbPath=path.resolve(process.env.MV_ACCOUNT_FILE||'private/accounts.json');
const root=path.resolve('dist');
const secret=process.env.MV_BETA_CODE,admin=process.env.MV_ADMIN_PASSWORD;
const limits=new Map();
function accounts(){try{return JSON.parse(fs.readFileSync(dbPath,'utf8'));}catch(e){if(e.code==='ENOENT')return [];throw e;}}
function save(users){fs.mkdirSync(path.dirname(dbPath),{recursive:true,mode:0o700});fs.writeFileSync(dbPath+'.tmp',JSON.stringify(users),{mode:0o600});fs.renameSync(dbPath+'.tmp',dbPath);}
const equal=(a,b)=>{const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||''));return x.length===y.length&&timingSafeEqual(x,y);};
const hash=(pwd,salt)=>scryptSync(pwd,salt,64).toString('hex');
const safe=u=>({name:u.name,email:u.email,phone:u.phone,referralCode:u.referral_code,joinedAt:u.created_at});
const publicAdmin=u=>({id:u.id,name:u.name,email:u.email,phone:u.phone,tier:u.tier,referral_code:u.referral_code,created_at:u.created_at});
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));}
function fail(status,message){throw Object.assign(new Error(message),{status});}
async function body(req){let text='';for await(const chunk of req){text+=chunk;if(text.length>12000)fail(413,'Request too large.');}try{return JSON.parse(text);}catch{fail(400,'Invalid request.');}}
async function api(req,res,url){
 if(req.method!=='POST')return json(res,405,{error:'Method not allowed.'});
 // Prefer Sec-Fetch-Site: comparing Origin to Host breaks behind published proxies.
 // Missing header = non-browser clients (tests, curl). Browsers send same-origin|none|cross-site.
 const site=String(req.headers['sec-fetch-site']||'');
 if(site==='cross-site'||site==='same-site')return json(res,403,{error:'Origin not allowed.'});
 const addr=req.socket.remoteAddress;const t=Date.now();for(const [k,v] of limits)if(t-v.time>60000)limits.delete(k);
 const rate=limits.get(addr)||{time:t,count:0};if(++rate.count>20)return json(res,429,{error:'Too many attempts. Try again in a minute.'});limits.set(addr,rate);
 const b=await body(req), users=accounts();
 const email=typeof b.email==='string'?b.email.trim().toLowerCase():'';
 const password=typeof b.password==='string'?b.password:'';
 if(password.length>128)fail(400,'Password too long.');
 if(url.pathname==='/api/signup'){
  if(!secret)fail(503,'Beta registration is not configured.');
  if(!equal(b.code,secret))fail(403,'Invalid beta code.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<10||!String(b.name||'').trim()||!String(b.phone||'').trim())fail(400,'Complete all fields and use a password of at least 10 characters.');
  if(users.some(u=>u.email===email))fail(409,'Account already exists. Sign in instead.');
  const salt=randomBytes(16).toString('hex'),u={id:randomUUID(),name:String(b.name).slice(0,100),email,phone:String(b.phone).slice(0,40),tier:'free',referral_code:randomBytes(5).toString('hex').toUpperCase(),created_at:new Date().toISOString(),salt,hash:hash(password,salt)};
  users.push(u);save(users);return json(res,201,safe(u));
 }
 if(url.pathname==='/api/login'){
  const u=users.find(u=>u.email===email);
  const h=hash(password,u?.salt||'missing-account');
  if(!u||!equal(h,u.hash))fail(401,'Email or password is incorrect.');
  return json(res,200,safe(u));
 }
 if(url.pathname.startsWith('/api/admin/')){
  if(!admin)fail(503,'Admin is not configured.');
  if(!equal(password,admin))fail(401,'Incorrect admin password.');
  if(url.pathname==='/api/admin/users')return json(res,200,users.map(publicAdmin));
  if(url.pathname==='/api/admin/tier'){
    const u=users.find(u=>u.id===b.id);if(!u||!['free','pro'].includes(b.tier))fail(400,'Invalid account or tier.');
    u.tier=b.tier;save(users);return json(res,200,{ok:true});
  }
 }
 fail(404,'Not found.');
}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname.startsWith('/api/'))return await api(req,res,url);
  if(!['GET','HEAD'].includes(req.method))return json(res,405,{error:'Method not allowed.'});
  const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return json(res,404,{error:'Not found.'});
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':file.includes('/assets/')?'public,max-age=31536000,immutable':'no-cache','X-Content-Type-Options':'nosniff'});if(req.method==='HEAD')return res.end();fs.createReadStream(file).pipe(res);
 }catch(e){json(res,e.status||500,{error:e.status?e.message:'Account service unavailable.'});}
}).listen(port,'0.0.0.0',()=>console.log('MileVault listening on '+port));
