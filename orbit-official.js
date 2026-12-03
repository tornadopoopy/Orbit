/* Official Orbit inbox: server-authenticated announcements, not impersonated DMs. */
async function orbOfficialInbox(){
 modal('<div class=ov><div class=box style="width:min(620px,94vw)"><h2>Orbit Inbox</h2><div id=official-notices>Loading…</div><button class="btn ghost" onclick="closeM()">Close</button></div></div>');
 const r=await sb.from('orbit_notices').select('*').order('created_at',{ascending:false}).limit(100),el=$('#official-notices');if(!el)return;
 el.innerHTML=r.error?esc(r.error.message):r.data.map(n=>'<div class=sr><b>Orbit</b> <small style="background:#3b82f6;color:white;padding:2px 5px;border-radius:4px">ADMIN</small><small> '+esc(new Date(n.created_at).toLocaleString())+'</small><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(n.body)+'</p></div>').join('')||'No announcements yet.';
}
async function orbOfficialDashboard(){
 const r=await sb.rpc('orbit_is_operator');if(r.error||r.data!==true)return toast('Owner access required');
 modal('<div class=ov><div class=box style="width:min(620px,94vw)"><h2>Orbit Owner Dashboard</h2><p>Send official service announcements as Orbit · ADMIN.</p><label>Audience<select id=official-audience onchange="document.getElementById(\'official-target\').disabled=this.value===\'all\'"><option value=one>Individual user</option><option value=all>All users</option></select></label><label>Username<input id=official-target placeholder="Username without @"></label><label>Announcement<textarea id=official-body maxlength=2000 rows=6></textarea></label><button class=btn onclick="orbOfficialPublish(this)">Review and send</button><button class="btn ghost" onclick="closeM()">Cancel</button></div></div>');
}
async function orbOfficialPublish(btn){
 const all=$('#official-audience').value==='all',target=all?null:$('#official-target').value.trim().replace(/^@/,''),message=$('#official-body').value.trim();
 if(!message||(!all&&!target))return toast('Enter a message and recipient');
 if(!confirm('Send as Orbit ADMIN to '+(all?'ALL users':'@'+target)+'?\n\n'+message))return;
 btn.disabled=true;try{const r=await sb.rpc('orbit_publish_notice',{target,message});if(r.error)return toast(r.error.message);toast('Announcement published');orbOfficialInbox()}finally{btn.disabled=false}
}
const orbOfficialSettingsBase=settings;
settings=function(tab){const result=orbOfficialSettingsBase(tab);const nav=$('.set nav');if(!nav||!S.uid)return result;const uid=S.uid;const entry=document.createElement('div');entry.textContent='Orbit Inbox';entry.onclick=orbOfficialInbox;nav.append(entry);sb.rpc('orbit_is_operator').then(r=>{if(r.data===true&&S.uid===uid&&nav.isConnected){const d=document.createElement('div');d.textContent='Owner Dashboard';d.onclick=orbOfficialDashboard;nav.append(d)}});return result};
const orbOfficialRenderBase=render;
render=function(){const result=orbOfficialRenderBase();const rail=$('.rail');if(rail&&S.uid){const b=document.createElement('button');b.className='ri add';b.title='Orbit Inbox';b.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 4h18v16H3zM3 13h5l2 3h4l2-3h5"/></svg>';b.onclick=orbOfficialInbox;rail.append(b)}return result};
