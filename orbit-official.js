/* Official Orbit inbox: server-authenticated announcements, not impersonated DMs. */
async function orbOfficialInbox(){
 modal('<div class=ov><div class=box style="width:min(620px,94vw)"><h2>Orbit Inbox</h2><div id=official-notices>Loading…</div><button class="btn ghost" onclick="closeM()">Close</button></div></div>');
 const r=await sb.from('orbit_notices').select('*').order('created_at',{ascending:false}).limit(100),el=$('#official-notices');if(!el)return;
 el.innerHTML=r.error?esc(r.error.message):r.data.map(n=>'<div class=sr><b>Orbit</b> <small style="background:#3b82f6;color:white;padding:2px 5px;border-radius:4px">ADMIN</small><small> '+esc(new Date(n.created_at).toLocaleString())+'</small><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(n.body)+'</p></div>').join('')||'No announcements yet.';
}
async function orbOfficialDashboard(){
 const r=await sb.rpc('orbit_is_operator');if(r.error||r.data!==true)return toast(r.error?.message||'Owner access required');
 modal('<div class=ov><div class=box style="width:min(620px,94vw)"><h2>Orbit Owner Dashboard</h2><p>Send official service announcements as Orbit · OFFICIAL.</p><label>Audience<select id=official-audience onchange="document.getElementById(\'official-target\').disabled=this.value===\'all\'"><option value=one>Individual user</option><option value=all>All users</option></select></label><label>Username<input id=official-target placeholder="Username without @"></label><label>Announcement<textarea id=official-body maxlength=2000 rows=6></textarea></label><button class=btn onclick="orbOfficialPublish(this)">Review and send</button><button class="btn ghost" onclick="closeM()">Cancel</button></div></div>');
}
async function orbOfficialPublish(btn){
 const all=$('#official-audience').value==='all',target=all?null:$('#official-target').value.trim().replace(/^@/,''),message=$('#official-body').value.trim();
 if(!message||(!all&&!target))return toast('Enter a message and recipient');
 if(!confirm('Send as Orbit OFFICIAL to '+(all?'ALL users':'@'+target)+'?\n\n'+message))return;
 btn.disabled=true;try{const r=await sb.rpc('orbit_publish_notice',{target,message});if(r.error)return toast(r.error.message);toast('Announcement published');closeM();orbOfficialRefresh()}finally{btn.disabled=false}
}
const orbOfficialSettingsBase=settings;
settings=function(tab){const result=orbOfficialSettingsBase(tab);const nav=$('.set nav');if(!nav||!S.uid)return result;const uid=S.uid;const d=document.createElement('div');d.textContent='Owner Dashboard';d.onclick=orbOfficialDashboard;if(S.me?.username?.toLowerCase()==='tornado')nav.prepend(d);else sb.rpc('orbit_is_operator').then(r=>{if(r.data===true&&S.uid===uid&&nav.isConnected)nav.prepend(d)});return result};
let orbOfficialActive=false,orbOfficialRows=[],orbOfficialUid=null;
const orbOfficialBadge='<small style="background:#5865f2;color:white;padding:2px 5px;border-radius:4px;font-weight:700">✓ OFFICIAL</small>';
function orbOfficialRow(){const list=$('#dml');if(!list||!S.uid)return;let row=list.querySelector('[data-official-dm]');const closed=LS('orbit:'+S.uid+':official-closed')||'';if(!orbOfficialRows.length||orbOfficialRows[0].created_at<=closed){row?.remove();return}if(!row){row=document.createElement('div');row.dataset.officialDm='1';row.className='ch';row.onclick=orbOfficialOpen;list.prepend(row)}const seen=LS('orbit:'+S.uid+':official-seen')||'';const unread=orbOfficialRows.filter(n=>n.created_at>seen).length;row.className='ch '+(orbOfficialActive?'on':'')+(unread?' unr':'');row.innerHTML='<span style="width:32px;height:32px;flex-shrink:0;border-radius:50%;overflow:hidden">'+LOGO+'</span><span style="min-width:0"><span>Orbit '+orbOfficialBadge+'</span><small style="display:block">Official Orbit Message</small></span>'+(unread?'<span class=bdg>'+unread+'</span>':'')+'<i class=cx title="Close DM" onclick="event.stopPropagation();orbOfficialClose()">✕</i>'}
function orbOfficialPaint(){const main=$('.main');if(!main||!orbOfficialActive||S.sid!=='home')return;main.innerHTML='<div class=hd>Orbit '+orbOfficialBadge+' <small class=mut>@Orbit</small></div><div id=msgs>'+orbOfficialRows.slice().reverse().map(n=>'<div class=msg><span style="width:40px;height:40px;flex-shrink:0;border-radius:50%;overflow:hidden">'+LOGO+'</span><div><b>Orbit</b> '+orbOfficialBadge+' <small>'+esc(new Date(n.created_at).toLocaleString())+'</small><div class=ct style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(n.body)+'</div></div></div>').join('')+'</div><div class=lockb>Official Orbit messages · This conversation is read-only.</div>';if(orbOfficialRows.length)LS('orbit:'+S.uid+':official-seen',orbOfficialRows[0].created_at);orbOfficialRow();const m=$('#msgs');if(m)m.scrollTop=m.scrollHeight}
async function orbOfficialRefresh(){if(!S.uid)return;const uid=S.uid;if(orbOfficialUid!==uid){orbOfficialUid=uid;orbOfficialRows=[];orbOfficialActive=false}const r=await sb.from('orbit_notices').select('*').order('created_at',{ascending:false}).limit(100);if(S.uid!==uid||r.error)return;orbOfficialRows=r.data||[];orbOfficialRow();if(orbOfficialActive)orbOfficialPaint()}
function orbOfficialClose(){if(orbOfficialRows.length)LS('orbit:'+S.uid+':official-closed',orbOfficialRows[0].created_at);const active=orbOfficialActive;orbOfficialActive=false;if(active){S.cid=null;S.hv='friends';render()}else orbOfficialRow()}
async function orbOfficialOpen(){if(S.sid!=='home')await go('home');S.cid=null;orbOfficialActive=true;orbOfficialPaint();await orbOfficialRefresh()}
const orbOfficialGo=go,orbOfficialOpn=opn;
go=async function(id){orbOfficialActive=false;return orbOfficialGo(id)};
opn=async function(id){orbOfficialActive=false;return orbOfficialOpn(id)};
const orbOfficialRenderBase=render;
render=function(){const result=orbOfficialRenderBase();orbOfficialRow();if(orbOfficialActive&&S.sid==='home'&&!S.cid)orbOfficialPaint();return result};
document.addEventListener('click',e=>{if(e.target.closest?.('.sl .ch:not([data-official-dm]),.rail .ri'))orbOfficialActive=false},true);
setInterval(orbOfficialRefresh,15000);
const orbOfficialBoot=boot;boot=async function(){await orbOfficialBoot();await orbOfficialRefresh()};
const orbOfficialObserver=new MutationObserver(()=>{const list=$('#dml');if(list&&!list.querySelector('[data-official-dm]')&&orbOfficialRows.length&&orbOfficialRows[0].created_at>(LS('orbit:'+S.uid+':official-closed')||''))orbOfficialRow()});orbOfficialObserver.observe(document.body,{childList:true,subtree:true});
