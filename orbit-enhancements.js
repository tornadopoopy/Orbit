
/* Orbit enhancements: free profile badges, refreshed channel creator and usability. */
KIND.media=['Media channel','Share videos, photos and files with your members.'];
KICON.media='media';
PA.media='M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM8.5 8a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM5 18l4.2-5.1 3 3.1 2.5-2.8L19 18z';
S.badgeMap={};
S.badgeLoaded=new Set();
const ORBIT_BADGES={
 verified:{icon:'✓',label:'Verified',description:'Verified by the Orbit team',color:'#3ba7f0'},
 staff:{icon:'✦',label:'Orbit Staff',description:'Part of the Orbit team',color:'#e6a2ff'},
 bug_hunter:{icon:'◆',label:'Bug Hunter',description:'Helped make Orbit better',color:'#f4b45d'},
 contributor:{icon:'★',label:'Contributor',description:'Contributed to Orbit',color:'#51d6a4'},
 event_host:{icon:'◈',label:'Event Host',description:'Organized Orbit events',color:'#f59eab'}
};
async function orbLoadBadges(ids){
 const todo=[...new Set(ids)].filter(id=>id&&!S.badgeLoaded.has(id));
 if(!todo.length)return;
 todo.forEach(id=>S.badgeLoaded.add(id));
 try{
  const r=await sb.from('profile_badges').select('user_id,badge').in('user_id',todo);
  if(r.error){todo.forEach(id=>S.badgeLoaded.delete(id));return}
  for(const id of todo)S.badgeMap[id]=[];
  for(const x of (r.data||[]))if(S.badgeMap[x.user_id]&&ORBIT_BADGES[x.badge])S.badgeMap[x.user_id].push(x.badge);
 }catch(e){todo.forEach(id=>S.badgeLoaded.delete(id))}
}
function badgeH(u){
 if(!u)return '';
 const earned=[{icon:'🚀',label:'Orbit Member',description:'A member of Orbit',color:'#799dff'}];
 if(u.created_at&&Date.parse(u.created_at)<Date.parse('2026-12-03T00:00:00Z'))earned.push({icon:'✧',label:'Early Member',description:'Joined Orbit in its early days',color:'#e5bdff'});
 if(S.servers.some(x=>x.owner_id==u.id))earned.push({icon:'♛',label:'Server Owner',description:'Owns an Orbit server you belong to',color:'#ffd477'});
 for(const k of (S.badgeMap[u.id]||[]))if(ORBIT_BADGES[k])earned.push(ORBIT_BADGES[k]);
 return '<div class="orb-badges" aria-label="Profile badges">'+earned.map(b=>'<span class="orb-badge" style="--badge-color:'+b.color+'" title="'+esc(b.label+': '+b.description)+'" aria-label="'+esc(b.label)+'"><span class="orb-badge-icon">'+b.icon+'</span><span>'+esc(b.label)+'</span></span>').join('')+'</div>';
}
function copyOrbUser(n){
 if(!navigator.clipboard?.writeText){toast('Clipboard is unavailable here');return}
 navigator.clipboard.writeText('@'+n).then(()=>toast('Username copied')).catch(()=>toast('Could not copy username'));
}
async function prf(id){
 await prof([id]);await orbLoadBadges([id]);
 const u=S.P[id];
 if(u)modal('<div class=ov onclick="event.target==this&&closeM()">'+pcard(u,id==S.uid?'<button class=btn onclick="settings(\'pr\')">✎ Edit Profile</button>':'<button class=btn onclick="startDM(\''+id+'\')">Message</button>',true)+'</div>');
}
const ORBIT_CHANNEL_TYPES=[
 {id:'text',icon:'#',name:'Text',desc:'Send messages, images, GIFs, emoji, opinions, and puns'},
 {id:'voice',icon:'🔊',name:'Voice',desc:'Hang out together with voice, video, and screen share'},
 {id:'forum',icon:'☁',name:'Forum',desc:'Create a space for organized discussions'},
 {id:'media',icon:'▣',name:'Media',desc:'Share videos, photos, and files with your members'},
 {id:'announcement',icon:'📣',name:'Announcement',desc:'Important updates for people in and out of the server'},
 {id:'stage',icon:'◉',name:'Stage',desc:'Host events, panels, and Q&As for an audience'}
];
function chModal(cid,kind){
 const cs=sortedCats(),com=isCom();
 if(kind==='category'){
  modal('<div class=ov onclick="event.target==this&&closeM()"><div class="box"><h2>Create Category</h2><form onsubmit="return mkc(event)"><input type=hidden id=ck value=category><label>Category name<input id=cn placeholder="New Category" required maxlength=30></label><div class="orb-footer"><button type=button class="btn ghost" onclick="chModal()">Back</button><button class=btn>Create Category</button></div></form></div></div>');
  $('#cn')?.focus();return;
 }
 const selected=ORBIT_CHANNEL_TYPES.some(t=>t.id===kind)?kind:'text';
 const rows=ORBIT_CHANNEL_TYPES.map(t=>{
  const blocked=(t.id==='stage'||(!com&&(t.id==='forum'||t.id==='announcement')));
  const reason=t.id==='stage'?'Stage is not supported yet':'Enable Community in Server Settings first';
  return '<label class="orb-type '+(t.id===selected?'active ':'')+(blocked?'disabled':'')+'" title="'+(blocked?reason:esc(t.desc))+'"><input type=radio name=orbit_type value="'+t.id+'" '+(selected===t.id?'checked ':'')+(blocked?'disabled ':'')+'onchange="chKd(this.value)"><span class=orb-type-icon>'+t.icon+'</span><span class=orb-type-info><strong>'+t.name+'</strong><small>'+t.desc+(blocked?' · '+reason:'')+'</small></span></label>';
 }).join('');
 modal('<div class=ov onclick="event.target==this&&closeM()"><div class="orb-channel-modal" role=dialog aria-modal=true aria-labelledby=orb-ctitle>'+
 '<div class=orb-header><div><h2 id=orb-ctitle>Create Channel</h2><p class=mut>'+(cs.find(x=>x.id===cid)?'in '+esc(cs.find(x=>x.id===cid).name):'in '+esc(S.servers.find(x=>x.id===S.sid)?.name||'server'))+'</p></div><button type=button class=orb-close onclick="closeM()" aria-label=Close>×</button></div>'+
 '<form onsubmit="return mkc(event)" id=orb-chform><input type=hidden id=ck value="'+selected+'"><div class=orb-body><h3>Channel Type</h3><div class=orb-types>'+rows+'</div>'+
 '<h3 class=orb-name-label>Channel Name</h3><div class=orb-input-row><span id=orb-prefix>#</span><input id=cn required maxlength=30 autocomplete=off placeholder="new-channel" oninput="orbChannelInput()"></div><p id=orb-name-hint class=orb-hint aria-live=polite>Names are automatically formatted for channels.</p>'+
 (cs.length?'<div class=orb-category><span class=orb-field-name>Category</span><select id=ccat onchange="orbChannelInput()"><option value="">No category</option>'+cs.map(k=>'<option value="'+k.id+'" '+(k.id===cid?'selected':'')+'>'+esc(k.name)+'</option>').join('')+'</select></div>':'')+
 '<div class=orb-privacy><div><strong>♙ Private Channel</strong><p>Only selected members and roles can view this channel.</p><small>Private channel permissions are not available yet.</small></div><label class=orb-toggle title="Private channels require server-side permission rules"><input type=checkbox disabled aria-label="Private channel (coming soon)"><span></span></label></div></div>'+
 '<div class=orb-footer><button type=button class="btn ghost" onclick="closeM()">Cancel</button><button type=submit class=btn id=orb-create>Create Channel</button></div></form>'+
 '<div class=orb-category-action><button type=button onclick="chModal(null,\'category\')">+ Create a category instead</button></div></div></div>');
 chKd(selected);
 $('#cn')?.focus();
}
function chKd(v){
 const ck=$('#ck');if(ck)ck.value=v;
 document.querySelectorAll('.orb-type').forEach(x=>x.classList.toggle('active',x.querySelector('input')?.value===v));
 const prefix=$('#orb-prefix');if(prefix)prefix.textContent=v==='voice'?'🔊':v==='forum'?'☁':v==='announcement'?'📣':v==='media'?'▣':'#';
 const i=$('#cn');if(i)i.placeholder=v==='voice'?'New Voice Channel':v==='forum'?'new-forum':v==='media'?'media-share':'new-channel';
 orbChannelInput();
}
function orbChannelInput(){
 const i=$('#cn'),btn=$('#orb-create'),hint=$('#orb-name-hint');
 if(!i||!btn||!hint)return;
 const name=i.value.trim().toLowerCase().replace(/\s+/g,'-');
 const category=$('#ccat')?.value||null;
 const dup=!!name&&S.chans.some(c=>c.name.toLowerCase()===name&&(c.category_id||null)===category);
 const valid=!!name&&name.length<=30;
 btn.disabled=!valid||dup;
 hint.textContent=dup?'A channel with this name already exists in this category.':name?'Channel will be created as '+name:'Enter a name to create this channel.';
 hint.classList.toggle('error',dup);
}
