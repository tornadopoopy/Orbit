// Deploy with: supabase functions deploy orbit-webhook --no-verify-jwt
// SECURITY: The service role key stays on the server. Never put it in GitHub Pages.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

const json=(status:number, data:Record<string,unknown>)=>new Response(JSON.stringify(data),{
 status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',
 'x-content-type-options':'nosniff'}
});
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN=/^[0-9a-f]{64}$/i;

Deno.serve(async(req)=>{
 if(req.method!=='POST')return json(405,{error:'Use POST'});
 // No CORS headers: intended for server-to-server use, not websites.
 if(Number(req.headers.get('content-length')||0)>16_384)return json(413,{error:'Payload too large'});
 const url=new URL(req.url);
 const id=url.pathname.split('/').filter(Boolean).at(-1);
 const secret=req.headers.get('x-orbit-webhook-token')||'';
 if(!id||!UUID.test(id)||!TOKEN.test(secret))return json(401,{error:'Invalid webhook credentials'});
 let payload:unknown;
 try{
  const raw=await req.text();
  if(new TextEncoder().encode(raw).length>16_384)return json(413,{error:'Payload too large'});
  payload=JSON.parse(raw);
 }catch{return json(400,{error:'Invalid JSON'})}
 if(!payload||typeof payload!=='object'||Array.isArray(payload))return json(400,{error:'JSON object required'});
 const {content,avatar_url}=payload as Record<string,unknown>;
 if(typeof content!=='string'||!content.trim()||content.length>2000)return json(400,{error:'content must be 1-2000 characters'});
 if(avatar_url!==undefined&&avatar_url!==null&&typeof avatar_url!=='string')return json(400,{error:'avatar_url must be a string'});
 const supabaseUrl=Deno.env.get('SUPABASE_URL');
 const serviceKey=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!supabaseUrl||!serviceKey)return json(503,{error:'Webhook service is not configured'});
 const supabase=createClient(supabaseUrl,serviceKey,{auth:{autoRefreshToken:false,persistSession:false}});
 const {data,error}=await supabase.rpc('orbit_webhook_deliver',{
  hook_id:id,hook_secret:secret,body:content,avatar:avatar_url||null
 });
 if(error){
  const code=String(error.code||'');
  if(code==='28000')return json(401,{error:'Invalid webhook credentials'});
  if(code==='42501')return json(403,{error:'Webhook cannot send to this channel'});
  if(code==='P0001')return json(429,{error:'Webhook rate limited'});
  if(code==='22023'||code==='P0002')return json(400,{error:error.message});
  console.error('Webhook delivery failed:',code);
  return json(500,{error:'Webhook delivery failed'});
 }
 return json(201,{id:data,ok:true});
});
