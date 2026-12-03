/* Text-channel threads for Orbit Chat */
var orbThreadBaseRender=render;
var orbThreadBaseMsg=msgH;
var orbThreadBaseCtx=ctxMsg;
var orbThreadBaseChSet=chSet;
var orbThreadCache={},orbThreadLoadSerial=0;
function orbThreadIsText(c){return !!c&&c.server_id&&c.kind==='text'&&!c.orbit_private}
function orbThreadCanCreate(c){
 var sv=orbRoleServer();return !!c&&orbThreadIsText(c)&&!c.read_only&&
  (can('manage_messages')||can('create_public_threads')||(sv?.orbit_everyone_permissions||ORB_DEFAULT_PERMS).includes('create_public_threads'));
}
function orbThreadCanReply(c){
 var sv=orbRoleServer();return !c.orbit_archived&&
  (can('manage_messages')||can('send_messages_in_threads')||(sv?.orbit_everyone_permissions||ORB_DEFAULT_PERMS).includes('send_messages_in_threads'));
}
async function orbThreadLoad(parent){
 if(!parent||S.sid==='home')return [];
 var serial=++orbThreadLoadSerial;
 var q=await sb.from('channels').select('*').eq('parent_id',parent).eq('kind','thread').order('created_at',{ascending:false});
 if(q.error){toast(q.error.message);return []}
 if(S.sid==='home'||serial!==orbThreadLoadSerial)return [];
 orbThreadCache[parent]=q.data||[];
 for(var t of q.data||[]){
  var j=S.threads.findIndex(function(c){return c.id===t.id});
  if(j>=0)S.threads[j]=t;else S.threads.push(t);
  var k=S.allCh.findIndex(function(c){return c.id===t.id});
  if(k>=0)S.allCh[k]=t;else S.allCh.push(t);
 }
 return q.data||[];
}
function orbThreadButton(c){
 if(!orbThreadIsText(c))return '';
 return '<button class=orb-thread-btn onclick="orbThreadBrowse('+esc(JSON.stringify(c.id))+')" title="Browse threads">'+ic('frm',17)+' Threads</button>';
}
function orbThreadBrowse(parent){
 var c=chOf(parent);if(!orbThreadIsText(c))return;
 modal('<div class=ov onclick="event.target===this&&closeM()"><div class=box style="width:min(620px,94vw);max-height:85vh;overflow:auto"><h2>Threads in #'+esc(c.name)+'</h2><p class=mut>Keep separate discussions inside this channel.</p><div class=orb-thread-list id=orb-thread-results><p class=mut>Loading threads…</p></div><div class=btnrow>'+ (orbThreadCanCreate(c)?'<button class=btn onclick="orbThreadNew('+esc(JSON.stringify(parent))+')">Create Thread</button>':'')+'<button class="btn ghost" onclick="closeM()">Close</button></div></div></div>');
 orbThreadRefresh(parent);
}
async function orbThreadRefresh(parent){
 var list=await orbThreadLoad(parent),el=$('#orb-thread-results');if(!el)return;
 el.innerHTML=list.map(function(t){
  return '<div class=orb-thread-item onclick="closeM();opn('+esc(JSON.stringify(t.id))+')">'+ic('frm',20)+'<div class=orb-thread-text><b>'+esc(t.name)+'</b><small>'+new Date(t.created_at).toLocaleString()+'</small></div>'+(t.orbit_archived?'<span class=orb-thread-badge>Archived</span>':'')+'</div>';
 }).join('')||'<p class=mut>No threads in this channel yet.</p>';
}
function orbThreadNew(parent,mid){
 var c=chOf(parent);if(!orbThreadCanCreate(c))return toast('You cannot create threads in this channel');
 var text=mid!=null?'Continue the discussion about message '+mid+'.':'';
 modal('<div class=ov onclick="event.target===this&&closeM()"><div class=box style="width:min(480px,94vw)"><h2>Create a Thread</h2><p class=mut>Start a new discussion in #'+esc(c.name)+'</p><form onsubmit="return orbThreadCreate(event,'+esc(JSON.stringify(parent))+')"><label>Thread name<input id=orb-thread-title maxlength=100 required placeholder="What is this discussion about?"></label><label>First message<textarea id=orb-thread-body maxlength=2000 rows=5 required placeholder="Write the first message…">'+esc(text)+'</textarea></label><div class=btnrow><button class=btn>Create Thread</button><button type=button class="btn ghost" onclick="orbThreadBrowse('+esc(JSON.stringify(parent))+')">Cancel</button></div></form></div></div>');
 $('#orb-thread-title')?.focus();
}
async function orbThreadCreate(e,parent){
 e.preventDefault();var title=$('#orb-thread-title')?.value.trim(),body=$('#orb-thread-body')?.value.trim();
 if(!title||!body)return false;
 var r=await sb.rpc('create_orbit_thread',{parent,title,body});
 if(r.error){toast(r.error.message);return false}
 var c=await sb.from('channels').select('*').eq('id',r.data).single();
 if(c.data){S.threads.push(c.data);S.allCh.push(c.data)}
 closeM();await opn(r.data);return false;
}
function orbThreadManage(id){
 var c=chOf(id),p=chOf(c?.parent_id);if(c?.kind!=='thread'||p?.kind!=='text')return;
 var author=S.msgs[0]?.user_id;
 if(!(author===S.uid||can('manage_messages')||can('manage_threads')))return toast('You cannot manage this thread');
 modal('<div class=ov onclick="event.target===this&&closeM()"><div class=box><h2>Manage Thread</h2><p>'+esc(c.name)+'</p><button class=btn onclick="orbThreadArchive('+esc(JSON.stringify(id))+','+(!c.orbit_archived)+')">'+(c.orbit_archived?'Unarchive':'Archive')+'</button><button class="btn red" onclick="orbThreadDelete('+esc(JSON.stringify(id))+')">Delete Thread</button><button class="btn ghost" onclick="closeM()">Cancel</button></div></div>');
}
async function orbThreadArchive(id,yes){
 var r=await sb.rpc('orbit_archive_thread',{tid:id,should_archive:yes});
 if(r.error)return toast(r.error.message);
 var c=chOf(id);if(c)c.orbit_archived=yes;closeM();render();toast(yes?'Thread archived':'Thread reopened');
}
async function orbThreadDelete(id){
 var c=chOf(id);if(!c||!confirm('Delete this thread and its messages permanently?'))return;
 var r=await sb.rpc('orbit_delete_text_thread',{tid:id});
 if(r.error)return toast(r.error.message);
 S.threads=S.threads.filter(function(t){return t.id!==id});
 S.allCh=S.allCh.filter(function(t){return t.id!==id});
 closeM();await opn(c.parent_id);
}
function orbThreadDecorate(){
 if(S.sid==='home'||!S.cid)return;
 var c=chOf(S.cid),hd=$('.main .hd');
 if(!hd)return;
 if(orbThreadIsText(c)){
  var b=document.createElement('span');b.innerHTML=orbThreadButton(c);hd.append(b);
  if(orbThreadCanCreate(c)){
   var btn=document.createElement('button');btn.className='orb-thread-btn';btn.innerHTML=ic('plus',16)+' New Thread';btn.onclick=function(){orbThreadNew(c.id)};hd.append(btn);
  }
 }
 if(c?.kind==='thread'&&chOf(c.parent_id)?.kind==='text'){
  if(c.orbit_archived){
   var badge=document.createElement('span');badge.className='orb-thread-badge';badge.textContent='Archived';hd.append(badge);
   var bar=$('.main form.bar');if(bar)bar.style.display='none';
  }
  var manage=document.createElement('button');manage.className='orb-thread-btn';manage.textContent='Thread Settings';manage.onclick=function(){orbThreadManage(c.id)};hd.append(manage);
 }
}
render=function(){var result=orbThreadBaseRender();orbThreadDecorate();return result};
ctxMsg=function(e,id){
 var c=chOf(S.cid);
 if(!orbThreadCanCreate(c))return orbThreadBaseCtx(e,id);
 var orig=ctxMenu;ctxMenu=function(ev,items){return orig(ev,[...items,{t:'Create Thread',f:'orbThreadNew('+JSON.stringify(c.id)+','+JSON.stringify(id)+')'}])};
 try{return orbThreadBaseCtx(e,id)}finally{ctxMenu=orig}
};
chSet=function(id,tab){orbThreadBaseChSet(id,tab);var c=chOf(id);if(orbThreadIsText(c)){
  var section=$('.set section');if(section&&tab==='ov'){
   var btn=document.createElement('button');btn.className='btn ghost';btn.textContent='Browse Threads';btn.onclick=function(){orbThreadBrowse(id)};section.append(btn);
  }
 }};
