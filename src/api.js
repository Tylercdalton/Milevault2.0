async function request(path,data){
 const res=await fetch(import.meta.env.BASE_URL+'api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 const body=await res.json().catch(()=>({error:'Account server unavailable. Try again online.'}));
 if(!res.ok)throw Error(body.error||'Request failed');
 return body;
}
export const register=(profile,code,password)=>request('signup',{...profile,code,password});
export const login=(email,password)=>request('login',{email,password});
export const adminUsers=password=>request('admin/users',{password});
export const adminTier=(password,id,tier)=>request('admin/tier',{password,id,tier});
