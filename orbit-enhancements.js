
/* Orbit enhancements: free profile badges, refreshed channel creator and usability. */
KIND.media=['Media channel','Share videos, photos and files with your members.'];
KICON.media='media';
PA.media='M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM8.5 8a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM5 18l4.2-5.1 3 3.1 2.5-2.8L19 18z';
S.badgeMap={}; S.verifiedOwners=new Set();
S.badgeLoaded=new Set();
const ORBIT_BADGES={
 founder:{label:'Orbit Founder',color:'#ffb54d'},developer:{label:'Developer',color:'#64c8ff'},community_helper:{label:'Community Helper',color:'#f58ab4'},artist:{label:'Artist',color:'#b68aff'},translator:{label:'Translator',color:'#75d6bb'},
 verified:{icon:'✓',label:'Verified',description:'Verified by the Orbit team',color:'#3ba7f0'},
 staff:{icon:'✦',label:'Orbit Staff',description:'Part of the Orbit team',color:'#e6a2ff'},
 bug_hunter:{icon:'◆',label:'Bug Hunter',description:'Helped make Orbit better',color:'#f4b45d'},
 contributor:{icon:'★',label:'Contributor',description:'Contributed to Orbit',color:'#51d6a4'},
 event_host:{icon:'◈',label:'Event Host',description:'Organized Orbit events',color:'#f59eab'}
};
async function orbLoadBadges(ids){
 try{const verified=await sb.rpc('verified_server_owners',{ids:[...new Set(ids)]}); if(!verified.error){ids.forEach(id=>S.verifiedOwners.delete(id));for(const row of verified.data||[])S.verifiedOwners.add(row.user_id);}else console.warn('Verified badge lookup:',verified.error.message)}catch(e){console.warn(e)}
 try{const q=await sb.from('servers').select('owner_id,verified').in('owner_id',ids).eq('verified',true);if(!q.error)for(const x of q.data||[])S.verifiedOwners.add(x.owner_id)}catch(e){console.warn(e)}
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
 if(S.verifiedOwners.has(u.id)||S.servers.some(x=>x.owner_id===u.id&&x.verified===true))earned.push({label:'Verified Server Owner',color:'#42d6a0'});
 for(const k of (S.badgeMap[u.id]||[]))if(ORBIT_BADGES[k])earned.push(ORBIT_BADGES[k]);
 const paths={'Orbit Member':'M12 2c4 3 6 8 5 13H7C6 10 8 5 12 2z M7 12l-4 5 4-1 M17 12l4 5-4-1 M10 17h4l-2 5z','Early Member':'M12 2l10 10-10 10L2 12z','Server Owner':'M2 5l5 5 5-7 5 7 5-5-3 14H5z','Verified':'M12 2l3 3 4 1 1 4 2 2-2 3-1 4-4 1-3 2-3-2-4-1-1-4-2-3 2-2 1-4 4-1z','Orbit Staff':'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z','Bug Hunter':'M8 6l-2-3 2-1 3 4h2l3-4 2 1-2 3 3 4h3v2h-3v3h3v2h-4a6 6 0 0 1-12 0H2v-2h3v-3H2v-2h3z','Contributor':'M12 2l3 6 7 1-5 5 1 8-6-4-6 4 1-8-5-5 7-1z','Event Host':'M3 4h18v17H3z M7 2v5 M17 2v5'};
 const item=b=>b.label==='Orbit Staff'?'<span class="orb-badge" tabindex="0" data-tooltip="Orbit Staff" aria-label="Orbit Staff"><img width="19" height="19" style="object-fit:contain" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAdBAMAAAA5sHO0AAAAJFBMVEU5WPhHVPhUVPc/P/8AAABIVfpFU/VGUvZHVPlHVfhGU/VGUvfIjHK5AAAADHRSTlMLjwkEAPswTNCxbRgVFHvzAAAA90lEQVR42qWRsUoDQRRFz8xb0CYYC+0UTaVgJkGwVUGx3tZG8gXihyRiZ2uzHyFIWGzESksRSUYwhYK4WoSwTCTFzGa1FF8zcLjDu4en9vk9mv8DqfnXNXb0W5GQO1h7uXpNC2C2M8bg2gGIjZ54Bm7TAOCA7yq4cw9GKQoGQPcENOgN1ArLgGuFLfP1L/0O0Ao9PqJ8ccTCUPeLpr1uhnqMlwDl9Vcz5qyLpi6SsXlBVMoZ5PP0h61YGpUbWwKDNO/d8RSIxXRifEQDR4ghwUekhvTZShgfPvTywlbWgYTZ8EU1986APK4Tml6bKsDM5W5Z/S93mQD+FkE5k7ZICgAAAABJRU5ErkJggg=="></span>':'<span class="orb-badge" tabindex="0" style="--badge-color:'+b.color+'" data-tooltip="'+esc(b.label)+'" aria-label="'+esc(b.label)+'"><svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="currentColor" d="'+(paths[b.label]||({'Verified Server Owner':'M2 4h20v16H2z','Orbit Founder':'M12 1l3 7 8 1-6 5 2 9-7-5-7 5 2-9-6-5 8-1z','Developer':'M8 4L0 12l8 8 2-2-6-6 6-6z M16 4l8 8-8 8-2-2 6-6-6-6z','Community Helper':'M12 21L2 11C-2 3 8 0 12 7c4-7 14-4 10 4z','Artist':'M12 2a10 10 0 1 0 0 20l2-4 5-2 3-5A10 10 0 0 0 12 2z','Translator':'M2 3h14v13H8l-6 5z M17 8h5v13h-5z'}[b.label])||paths.Contributor)+'"/>'+((b.label==='Verified'||b.label==='Verified Server Owner')?'<path d="m7 12 3 3 7-7" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>':'')+'</svg></span>';
 return '<div class="orb-badges" aria-label="Profile badges">'+earned.map(item).join('')+'</div>';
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
function orbChannelIcon(kind){const paths={"text":"<path d=\"M10 3 6 21M18 3l-4 18M4 9h17M2 15h17\"/>","voice":"<path d=\"M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14\"/>","forum":"<path d=\"M4 4h13v10H9l-5 4zM20 8h1v12l-4-3h-5\"/>","media":"<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><circle cx=\"8\" cy=\"9\" r=\"1.5\"/><path d=\"m4 17 5-5 4 4 3-3 5 5\"/>","announcement":"<path d=\"M3 9h5l12-5v16L8 15H3zM8 15l2 6h4l-2-5\"/>","stage":"<circle cx=\"12\" cy=\"8\" r=\"3\"/><path d=\"M7 20v-3a5 5 0 0 1 10 0v3M5 4a8 8 0 0 0 0 8M19 4a8 8 0 0 1 0 8M2 2a12 12 0 0 0 0 12M22 2a12 12 0 0 1 0 12\"/>"};return '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;flex:none">'+(paths[kind]||paths.text)+'</svg>'}
const ORBIT_CHANNEL_TYPES=[
 {id:'text',name:'Text',desc:'Send messages, images, GIFs, emoji, opinions, and puns'},
 {id:'voice',name:'Voice',desc:'Hang out together with voice, video, and screen share'},
 {id:'forum',name:'Forum',desc:'Create a space for organized discussions'},
 {id:'media',name:'Media',desc:'Share videos, photos, and files with your members'},
 {id:'announcement',name:'Announcement',desc:'Important updates for people in and out of the server'},
 {id:'stage',name:'Stage',desc:'Host events, panels, and Q&As for an audience'}
];
function chModal(cid,kind){
 const cs=sortedCats(),com=isCom();
 if(kind==='category'){
  modal('<div class=ov onclick="event.target==this&&closeM()"><div class="box"><h2>Create Category</h2><form onsubmit="return mkc(event)"><input type=hidden id=ck value=category><label>Category name<input id=cn placeholder="New Category" required maxlength=30></label><div class="orb-footer"><button type=button class="btn ghost" onclick="chModal()">Back</button><button class=btn>Create Category</button></div></form></div></div>');
  $('#cn')?.focus();return;
 }
 const selected=ORBIT_CHANNEL_TYPES.some(t=>t.id===kind)?kind:'text';
 const rows=ORBIT_CHANNEL_TYPES.map(t=>{
  const blocked=((!com&&(t.id==='forum'||t.id==='announcement')));
  const reason=t.id==='stage'?'Stage is not supported yet':'Enable Community in Server Settings first';
  return '<label class="orb-type '+(t.id===selected?'active ':'')+(blocked?'disabled':'')+'" title="'+(blocked?reason:esc(t.desc))+'"><input type=radio name=orbit_type value="'+t.id+'" '+(selected===t.id?'checked ':'')+(blocked?'disabled ':'')+'onchange="chKd(this.value)"><span class=orb-type-icon>'+orbChannelIcon(t.id)+'</span><span class=orb-type-info><strong>'+t.name+'</strong><small>'+t.desc+(blocked?' · '+reason:'')+'</small></span></label>';
 }).join('');
 modal('<div class=ov onclick="event.target==this&&closeM()"><div class="orb-channel-modal" role=dialog aria-modal=true aria-labelledby=orb-ctitle>'+
 '<div class=orb-header><div><h2 id=orb-ctitle>Create Channel</h2><p class=mut>'+(cs.find(x=>x.id===cid)?'in '+esc(cs.find(x=>x.id===cid).name):'in '+esc(S.servers.find(x=>x.id===S.sid)?.name||'server'))+'</p></div><button type=button class=orb-close onclick="closeM()" aria-label=Close>×</button></div>'+
 '<form onsubmit="return mkc(event)" id=orb-chform><input type=hidden id=ck value="'+selected+'"><div class=orb-body><h3>Channel Type</h3><div class=orb-types>'+rows+'</div>'+
 '<h3 class=orb-name-label>Channel Name</h3><div class=orb-input-row><span id=orb-prefix>'+orbChannelIcon(selected)+'</span><input id=cn required maxlength=30 autocomplete=off placeholder="new-channel" oninput="orbChannelInput()"></div><p id=orb-name-hint class=orb-hint aria-live=polite>Names are automatically formatted for channels.</p>'+
 (cs.length?'<div class=orb-category><span class=orb-field-name>Category</span><select id=ccat onchange="orbChannelInput()"><option value="">No category</option>'+cs.map(k=>'<option value="'+k.id+'" '+(k.id===cid?'selected':'')+'>'+esc(k.name)+'</option>').join('')+'</select></div>':'')+
 '<div class=orb-privacy><div><strong><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg> Private Channel</strong><p>Only selected members and roles can view this channel.</p><small id=orb-private-hint>Available for text channels.</small></div><label class=orb-toggle><input id=orb-private-create type=checkbox aria-label="Private channel" onchange="orbPrivateCreateToggle()"><span></span></label></div><div id=orb-private-choices hidden><h3>Allowed roles</h3><div class=sres>'+S.roles.map(r=>'<label><input type=checkbox data-create-role value="'+esc(r.id)+'"> '+esc(r.name)+'</label>').join('')+'</div><h3>Allowed members</h3><div class=sres>'+S.mem.map(u=>'<label><input type=checkbox data-create-member value="'+esc(u)+'"> '+esc(dn(S.P[u])||u)+'</label>').join('')+'</div></div></div>'+
 '<div class=orb-footer><button type=button class="btn ghost" onclick="closeM()">Cancel</button><button type=submit class=btn id=orb-create>Create Channel</button></div></form>'+
 '<div class=orb-category-action><button type=button onclick="chModal(null,\'category\')">+ Create a category instead</button></div></div></div>');
 chKd(selected);
 $('#cn')?.focus();
}
function chKd(v){
 const ck=$('#ck');if(ck)ck.value=v;const priv=$('#orb-private-create');if(priv){priv.disabled=v!=='text';if(priv.disabled)priv.checked=false;orbPrivateCreateToggle()}
 document.querySelectorAll('.orb-type').forEach(x=>x.classList.toggle('active',x.querySelector('input')?.value===v));
 const prefix=$('#orb-prefix');if(prefix)prefix.innerHTML=orbChannelIcon(v);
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

KIND.stage=['Stage channel','Host live audio discussions with speakers and an audience.'];
KICON.stage='stage';
PA.stage='M12 2a10 10 0 0 0-7 17l2-2a7 7 0 1 1 10 0l2 2A10 10 0 0 0 12 2zm0 5a5 5 0 0 0-3 9l2-2a2 2 0 1 1 2 0l2 2a5 5 0 0 0-3-9zm-1 10h2v5h-2z';
const oldJoinVC=joinVC,oldVCMain=vcMain,oldEndCall=endCall,oldAudio=applyAudio,oldCallUI=callUI,oldCam=togCam,oldScr=togScr,oldSound=sbPlay,oldReceiveSound=onSnd;
function stageSpeaker(c,id=S.uid){return !!c?.stageRows?.find(x=>x.user_id===id)?.speaker}
async function stageRefresh(c){
 if(S.call!==c||c.stageBusy)return;
 c.stageBusy=true;
 try{
 const r=await sb.from('stage_members').select('user_id,speaker,requested').eq('channel_id',c.room);
 if(S.call!==c)return;
 c.stageRows=r.error?[]:r.data||[];
 if(!stageSpeaker(c)){S.muted=true;oldAudio()}
 stageDraw(c);callUI();
 }finally{c.stageBusy=false}
}
async function stageAction(action,target=S.uid){
 const c=S.call;if(!c?.stage)return;
 const r=await sb.rpc('stage_action',{room:c.room,target,action});
 if(r.error)return toast(r.error.message);
 await stageRefresh(c);
}
joinVC=async function(id){
 if(chOf(id)?.kind!=='stage')return oldJoinVC(id);
 if(S.call)endCall(true);
 const r=await sb.rpc('stage_action',{room:id,target:S.uid,action:'join'});
 if(r.error){alert('Could not join Stage: '+r.error.message+'\nRun the latest Stage SQL migration in Supabase.');return;}
 S.muted=true;
 try{await oldJoinVC(id)}catch(e){await sb.rpc('stage_action',{room:id,target:S.uid,action:'leave'});alert('Stage connection failed: '+e.message);return}
 const c=S.call;
 if(!c||c.room!==id){await sb.rpc('stage_action',{room:id,target:S.uid,action:'leave'});return}
 c.stage=true;c.stageRows=[];c.stageTimer=setInterval(()=>stageRefresh(c),2000);
 await stageRefresh(c);rr();
};
endCall=function(q){const c=S.call;if(c?.stage){clearInterval(c.stageTimer);sb.rpc('stage_action',{room:c.room,target:S.uid,action:'leave'}).then(()=>{});}return oldEndCall(q)};
applyAudio=function(){if(S.call?.stage&&!stageSpeaker(S.call))S.muted=true;return oldAudio()};
togCam=function(){if(S.call?.stage)return toast('Stage channels are audio only');return oldCam()};
function stageCanShare(c){return !!c&&(S.servers.some(x=>x.id===c.vsid&&x.owner_id===S.uid)||(S.sid===c.vsid&&(can('manage_channels')||can('manage_messages')||can('kick'))))}
togScr=function(){const c=S.call;if(c?.stage&&!c.scr&&!stageCanShare(c))return toast('Only Stage moderators and owners can share their screen');return oldScr()};
sbPlay=function(i){if(S.call?.stage)return;return oldSound(i)};
onSnd=function(p){if(S.call?.stage)return;return oldReceiveSound(p)};

vcMain=function(){
 const ch=chOf(S.vcv),html=oldVCMain();
 if(ch?.kind!=='stage')return html;
 return html.replace('Join Voice','Join Stage').replace('<div id=cps></div>','<div id=cps></div><div id=orb-stage class=orb-stage></div>');
};
function stageDraw(c){
 const el=$('#orb-stage');if(!el||S.vcv!==c.room)return;
 const ids=[...new Set([S.uid,...Object.keys(c.ch.presenceState())])],rows=ids.map(id=>c.stageRows?.find(x=>x.user_id===id)||{user_id:id}),me=rows.find(x=>x.user_id===S.uid),mod=S.sid===c.vsid&&can('manage_channels');
 const card=x=>'<div class=orb-stage-person>'+av(S.P[x.user_id],32)+'<b>'+esc(dn(S.P[x.user_id])||'Member')+'</b><small class=mut>'+(x.speaker?'Speaker':x.requested?'✋ Wants to speak':'Audience')+'</small>'+(mod&&x.user_id!==S.uid?'<button class="btn ghost" onclick="stageAction(\''+(x.speaker?'demote':'promote')+'\',\''+x.user_id+'\')">'+(x.speaker?'Move to audience':'Allow to speak')+'</button>':'')+'</div>';
 el.innerHTML='<div class=orb-stage-controls>'+(me?.speaker?'<button class="btn ghost" onclick="stageAction(\'audience\')">Move to audience</button>':'<button class=btn onclick="stageAction(\''+(me?.requested?'cancel':'request')+'\')">'+(me?.requested?'Cancel request':'✋ Request to speak')+'</button>')+'</div><h2>Speakers</h2><div class=orb-stage-grid>'+rows.filter(x=>x.speaker).map(card).join('')+'</div><h2>Audience</h2><div class=orb-stage-grid>'+rows.filter(x=>!x.speaker).map(card).join('')+'</div>';
};
callUI=function(){
 oldCallUI();
 const c=S.call;if(!c?.stage)return;
 const el=S.cpEl;if(el){
 el.querySelectorAll('.tile video').forEach(v=>{const id=v.closest('.tile')?.dataset.u;if(!v.closest('.tile')?.classList.contains('scr')&&!stageSpeaker(c,id))v.muted=true});
 el.querySelectorAll('button[onclick="togCam()"],button[onclick="sbOpen()"]').forEach(b=>b.remove());
 el.querySelectorAll('button[onclick="togScr()"]').forEach(b=>{b.disabled=!c.scr&&!stageCanShare(c);});
 const mic=el.querySelector('button[onclick="togMute()"]');if(mic){mic.disabled=!stageSpeaker(c);if(mic.disabled)mic.title='Request to speak first'}
 }
 stageDraw(c);
};
const stageOriginalJoinRoom=joinRoom;
joinRoom=async function(...args){if(S.cpEl)S.cpEl.style.display='';return stageOriginalJoinRoom(...args)};

/* Personal saved messages and per-channel drafts, stored on this device. */
function orbPersonal(k){return 'orbit:'+S.uid+':'+k}
function orbSaved(){return LS(orbPersonal('saved'))||[]}
function orbSaveMessage(id){
 const m=S.msgs.find(x=>String(x.id)===String(id));if(!m)return;
 const list=orbSaved(),has=list.some(x=>String(x.id)===String(id));
 LS(orbPersonal('saved'),has?list.filter(x=>String(x.id)!==String(id)):[{id:m.id,cid:S.cid,sid:S.sid,author:dn(S.P[m.user_id]),text:(m.content||'(attachment)').slice(0,500),at:m.created_at},...list].slice(0,250));
 toast(has?'Removed from saved messages':'Message saved');
}
function orbSavedOpen(){
 const list=orbSaved();
 modal('<div class=ov onclick="event.target==this&&closeM()"><div class=box style="width:min(560px,94vw)"><h2>Saved messages</h2><p class=mut>Private to this account on this device.</p><div class=sres>'+ (list.map((m,i)=>'<div class=sr><b>'+esc(m.author||'Unknown')+'</b><div class=tx>'+esc(m.text)+'</div><button class="btn ghost" onclick="orbSavedJump('+i+')">Jump to message</button> <button class="btn ghost" onclick="orbSavedRemove('+i+')">Remove</button></div>').join('')||'<p class=mut>Right-click a message to save it here.</p>')+'</div><button class="btn ghost" onclick="closeM()">Close</button></div></div>');
}
function orbSavedRemove(i){const list=orbSaved();list.splice(i,1);LS(orbPersonal('saved'),list);settings('orb-favorites')}
async function orbSavedJump(i){const m=orbSaved()[i];if(!m)return;closeM();if(S.sid!==m.sid)await go(m.sid);await opn(m.cid);if(S.cid===m.cid)await jumpTo(m.id);else toast('Channel unavailable')}
const orbOldCtx=ctxMsg;
ctxMsg=function(e,id){
 if(e.target.closest('a,video,input,textarea'))return;
 const orig=ctxMenu;
 ctxMenu=function(ev,items){return orig(ev,[...items,{t:orbSaved().some(x=>String(x.id)===String(id))?'Remove saved message':'Save message',f:'orbSaveMessage('+JSON.stringify(id)+')'},{t:'View saved messages',f:'orbSavedOpen()'}])};
 try{return orbOldCtx(e,id)}finally{ctxMenu=orig}
};
const orbOldInp=inp,orbOldRender=render,orbOldSend=send;
function orbDraftKey(cid){return orbPersonal('draft:'+cid)}
inp=function(el){if(S.uid&&S.cid)LS(orbDraftKey(S.cid),el.value);return orbOldInp(el)};
render=function(){const result=orbOldRender();const el=$('#in');if(el&&S.uid&&S.cid&&!el.value){el.value=LS(orbDraftKey(S.cid))||'';el.style.height='auto';el.style.height=Math.min(el.scrollHeight,200)+'px'}
 return result};
send=async function(e){const cid=S.cid,el=$('#in'),before=el?.value;const result=await orbOldSend(e);if(cid&&before&&el&&!el.value)LS(orbDraftKey(cid),'');return result};

/* Command picker and personal server organization. */
const orbCommands=[['/shrug','Shrug emoticon'],['/tableflip','Flip a table'],['/unflip','Reset the table'],['/me','Action text'],['/poll','Create a poll']];
function orbSlashDraw(){const el=$('#in');let box=$('#orb-slash');if(!el||!/^\/\w*$/.test(el.value)){box?.remove();return}if(!box){box=document.createElement('div');box.id='orb-slash';el.parentElement.insertBefore(box,el)}const rows=orbCommands.filter(x=>x[0].startsWith(el.value.toLowerCase()));box.innerHTML=rows.map(x=>'<button type=button data-cmd="'+x[0]+'"><b>'+x[0]+'</b> — '+x[1]+'</button>').join('');box.querySelectorAll('button').forEach(b=>b.onclick=()=>{el.value=b.dataset.cmd+' ';box.remove();el.focus();inp(el)})}
const orbOrgInp=inp,orbOrgKey=inKey;
inp=function(el){orbOrgInp(el);orbSlashDraw()};
inKey=function(e){const b=$('#orb-slash button');if(b&&e.key==='Tab'){e.preventDefault();b.click();return}if(e.key==='Escape'&&$('#orb-slash')){$('#orb-slash').remove();return}return orbOrgKey(e)};
function orbFolders(){return LS('orbit:'+S.uid+':folders')||[]}
function orbFolderSave(f){LS('orbit:'+S.uid+':folders',f);render()}
function orbFolderDelete(i){const all=orbFolders();if(!all[i]||!confirm('Delete folder? All servers will remain in your sidebar.'))return;all.splice(i,1);orbFolderSave(all)}
function orbFolderEdit(id){const f=orbFolders(),name=prompt('Folder name (blank to remove from folder)','Games');if(name===null)return;f.forEach(x=>x.ids=x.ids.filter(y=>y!==id));if(name.trim()){let x=f.find(x=>x.name===name.trim());if(!x){x={name:name.trim().slice(0,30),ids:[],closed:false};f.push(x)}x.ids.push(id)}orbFolderSave(f.filter(x=>x.ids.length))}
const orbOrgCtx=ctxSrv;
ctxSrv=function(e,id){const orig=ctxMenu;ctxMenu=function(ev,items){return orig(ev,[...items,{t:'Move to folder',f:'orbFolderEdit('+JSON.stringify(id)+')'}])};try{return orbOrgCtx(e,id)}finally{ctxMenu=orig}};
const orbOrgRender=render;
render=function(){const result=orbOrgRender();const rail=$('.rail');if(!rail||!S.uid)return result;const nodes=[...rail.querySelectorAll('.rw')];orbFolders().forEach((f,i)=>{const members=nodes.filter(n=>f.ids.some(id=>n.querySelector('.ri')?.getAttribute('onclick')==="go('"+id+"')"));if(!members.length)return;const wrap=document.createElement('div');wrap.className='orb-folder';const b=document.createElement('button');b.type='button';b.className='ri add';b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7h7l2 2h9v11H3z"/></svg>';b.title=f.name;b.oncontextmenu=e=>ctxMenu(e,[{t:'Delete Folder',f:'orbFolderDelete('+i+')',red:1}]);b.onclick=()=>{const all=orbFolders();all[i].closed=!all[i].closed;orbFolderSave(all)};members[0].before(wrap);wrap.append(b);members.forEach(n=>{wrap.append(n);n.hidden=!!f.closed})});return result};

/* Server management: audit trail, starter templates and personal onboarding. */
async function orbAudit(){
 const sid=S.sid;if(!can('manage_server'))return toast('Manage Server permission required');
 modal('<div class=ov onclick="event.target==this&&closeM()"><div class=box style="width:min(650px,94vw)"><h2>Audit Log</h2><div id=orb-audit class=sres>Loading…</div><button class="btn ghost" onclick="closeM()">Close</button></div></div>');
 const r=await sb.from('orbit_audit').select('*').eq('server_id',sid).order('id',{ascending:false}).limit(100);if(r.error){if($('#orb-audit'))$('#orb-audit').textContent=r.error.message;return}
 await prof(r.data.map(x=>x.actor));const el=$('#orb-audit');if(el)el.innerHTML=r.data.map(x=>'<div class=sr><b>'+esc(dn(S.P[x.actor])||'System')+'</b> · '+esc(x.action)+'<div>'+esc(x.target||'')+'</div><small>'+esc(new Date(x.created_at).toLocaleString())+'</small></div>').join('')||'No changes recorded yet.';
}
const orbTemplates={Gaming:[['general-chat','text'],['looking-for-group','text'],['gaming','voice']],Community:[['introductions','text'],['community-chat','text'],['events-chat','text'],['lounge','voice']],Study:[['study-chat','text'],['resources','text'],['study-room','voice']]};
function orbTemplateOpen(){modal('<div class=ov onclick="event.target==this&&closeM()"><div class=box><h2>Server Templates</h2><p class=mut>Create a new server with a starter channel layout.</p><label>Server name<input id=orb-template-name maxlength=40></label><label>Template<select id=orb-template-kind>'+Object.keys(orbTemplates).map(x=>'<option>'+x+'</option>').join('')+'</select></label><button class=btn onclick="orbTemplateCreate(this)">Create server</button><button class="btn ghost" onclick="closeM()">Cancel</button></div></div>')}
async function orbTemplateCreate(btn){const n=$('#orb-template-name').value.trim(),kind=$('#orb-template-kind').value;if(!n)return toast('Enter a server name');btn.disabled=true;const r=await sb.rpc('create_server',{n});if(r.error){btn.disabled=false;return toast(r.error.message)}const q=await sb.from('channels').insert(orbTemplates[kind].map(([name,kind],i)=>({server_id:r.data,name,kind,position:i+10})));await addS(r.data);if(q.error)toast('Server created; template channels failed: '+q.error.message)}
const orbTemplateModal=srvModal;
srvModal=function(st=0){orbTemplateModal(st);if(st===0){const box=document.querySelector('.ov .box');if(box){const b=document.createElement('button');b.className='btn ghost';b.textContent='Use a server template';b.onclick=orbTemplateOpen;box.append(b)}}};
function orbWelcome(){const sid=S.sid,sv=S.servers.find(x=>x.id===sid);if(!sv)return;const key='orbit:'+S.uid+':welcome:'+sid;const saved=LS(key)||[];modal('<div class=ov onclick="event.target==this&&closeM()"><div class=box><h2>Welcome to '+esc(sv.name)+'</h2><p class=mut>Choose channels you want to explore. This is a personal quick-access list, not a role or access change.</p><div class=sres>'+S.chans.filter(c=>c.kind==='text'||c.kind==='media').map(c=>'<label><input type=checkbox value="'+esc(c.id)+'" '+(saved.includes(c.id)?'checked':'')+'> #'+esc(c.name)+'</label>').join('')+'</div><button class=btn onclick="orbWelcomeSave()">Save choices</button><button class="btn ghost" onclick="closeM()">Close</button></div></div>')}
function orbWelcomeSave(){const ids=[...document.querySelectorAll('.ov .sres input:checked')].map(x=>x.value);LS('orbit:'+S.uid+':welcome:'+S.sid,ids);closeM();render()}
const orbManageRender=render;
render=function(){return orbManageRender()};

/* Orbit Bots developer portal and webhook credential management. */
async function orbBots(){
 modal('<div class=ov onclick="event.target==this&&closeM()"><div class=box style="width:min(620px,94vw)"><h2>Orbit Bots · Developer Portal</h2><p class=mut>Create simple command-response bots.</p><label>Bot name<input id=ob-name maxlength=40></label><label>Description<input id=ob-desc maxlength=300></label><label>Command (without /)<input id=ob-cmd maxlength=25></label><label>Response<textarea id=ob-response maxlength=1000></textarea></label><button class=btn onclick="orbBotCreate()">Create bot</button><div class=sres id=ob-list>Loading…</div><button class="btn ghost" onclick="closeM()">Close</button></div></div>');
 const r=await sb.from('orbit_bots').select('*').eq('owner_id',S.uid);const el=$('#ob-list');if(!el)return;if(r.error){el.textContent=r.error.message;return}
 el.innerHTML=r.data.map(b=>'<div class=sr><b>'+esc(b.name)+'</b> <small>BOT</small><p>'+esc(b.description)+'</p><div>/'+esc(b.command)+'</div><button class="btn ghost" onclick="orbBotInstall(\''+b.id+'\')">Install</button> <button class="btn ghost" onclick="orbBotDelete(\''+b.id+'\')">Delete</button></div>').join('')||'No bots yet.';
}
async function orbBotCreate(){const p={name:$('#ob-name').value.trim(),description:$('#ob-desc').value.trim(),command:$('#ob-cmd').value.trim().toLowerCase(),response:$('#ob-response').value.trim()};if(!p.name||!p.response||!/^[a-z][a-z0-9_-]{0,24}$/.test(p.command))return toast('Enter a valid name, command and response');const r=await sb.from('orbit_bots').insert(p);if(r.error)return toast(r.error.message);settings('orb-bots')}
async function orbBotDelete(id){if(!confirm('Delete this bot and its installations?'))return;const r=await sb.from('orbit_bots').delete().eq('id',id);if(r.error)return toast(r.error.message);settings('orb-bots')}
function orbBotInstall(id){modal('<div class=ov onclick="event.target==this&&closeM()"><div class=box><h2>Install Orbit Bot</h2><label>Server<select id=ob-server>'+S.servers.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>').join('')+'</select></label><button class=btn onclick="orbBotInstallSave(\''+id+'\')">Install</button><button class="btn ghost" onclick="orbBots()">Back</button></div></div>')}
async function orbBotInstallSave(id){const sid=$('#ob-server').value;const r=await sb.from('orbit_bot_installs').insert({bot_id:id,server_id:sid});if(r.error)return toast(r.error.message);toast('Bot installed');settings('orb-bots')}
async function orbBotList(){const r=await sb.rpc('orbit_bot_commands',{sid:S.sid});if(r.error)return toast(r.error.message);modal('<div class=ov onclick="event.target==this&&closeM()"><div class=box><h2>Installed bot commands</h2><p class=mut>Command previews only; automated chat delivery is not enabled.</p><div class=sres>'+r.data.map(b=>'<div class=sr><b>'+esc(b.name)+' · /'+esc(b.command)+'</b><p>'+esc(b.response)+'</p></div>').join('')+'</div><button class="btn ghost" onclick="closeM()">Close</button></div></div>')}
// Webhook URLs are for server-to-server requests. Tokens are shown only once.
const ORBIT_WEBHOOK_BASE='https://jsjlffmpirdgrxdfwsso.supabase.co/functions/v1/orbit-webhook/';
async function orbHookCopy(id){const value=$('#'+id)?.value;if(!value)return;try{await navigator.clipboard.writeText(value);toast('Copied to clipboard')}catch(e){toast('Select and copy the text instead')}}
async function orbHooks(){
 if(!can('manage_server'))return;
 modal('<div class=ov onclick="event.target==this&&closeM()"><div class=box><h2>Webhooks</h2><p class=mut>Send messages to Orbit using a private webhook token. Treat every token like a password.</p><label>Name<input id=oh-name maxlength=40 placeholder="Updates"></label><label>Channel<select id=oh-channel>'+S.chans.filter(c=>c.kind==='text'&&!c.read_only&&!c.orbit_private).map(c=>'<option value="'+esc(c.id)+'"># '+esc(c.name)+'</option>').join('')+'</select></label><button class=btn onclick="orbHookCreate()">Create webhook</button><div id=oh-list class=sres>Loading…</div><button class="btn ghost" onclick="closeM()">Close</button></div></div>');
 const r=await sb.from('orbit_webhooks').select('id,name,channel_id,last_sent').eq('server_id',S.sid);
 const el=$('#oh-list');if(!el)return;el.innerHTML=r.error?esc(r.error.message):(r.data||[]).map(h=>'<div class=sr><b>'+esc(h.name)+'</b> <small class=mut>#'+esc(S.chans.find(c=>c.id===h.channel_id)?.name||'unknown')+'</small><div class=mut style="font-size:12px;overflow-wrap:anywhere">'+esc(ORBIT_WEBHOOK_BASE+h.id)+'</div><button class="btn ghost" onclick="orbHookCopyExisting(\''+h.id+'\')">Copy URL</button> <button class="btn ghost" onclick="orbHookDelete(\''+h.id+'\')">Delete</button></div>').join('')||'<p class=mut>No webhooks yet.</p>';
}
async function orbHookCopyExisting(id){try{await navigator.clipboard.writeText(ORBIT_WEBHOOK_BASE+id);toast('Webhook URL copied — you also need its private token')}catch(e){toast('Could not copy URL')}}
async function orbHookCreate(){
 const label=$('#oh-name')?.value.trim(),cid=$('#oh-channel')?.value;
 if(!label||!cid)return toast('Choose a name and channel');
 const secret=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
 const r=await sb.rpc('orbit_hook_create',{cid,label,secret});
 if(r.error)return toast(r.error.message);
 const url=ORBIT_WEBHOOK_BASE+r.data;
 modal('<div class=ov><div class=box><h2>Webhook created</h2><p class=mut>Copy the URL and token now. Your token is shown only once; deleting the webhook revokes it immediately.</p><label>Webhook URL<input id=oh-url readonly value="'+esc(url)+'"></label><button class="btn ghost" onclick="orbHookCopy(\'oh-url\')">Copy URL</button><label>Private token<input id=oh-token readonly value="'+esc(secret)+'"></label><button class="btn ghost" onclick="orbHookCopy(\'oh-token\')">Copy token</button><p class=mut style="font-size:12px">POST JSON {"content":"Hello!"} to this URL with an x-orbit-webhook-token header. The Supabase function must be deployed first.</p><button class=btn onclick="orbHooks()">Done</button></div></div>');
}
async function orbHookDelete(id){
 if(!confirm('Delete this webhook? Its token will stop working immediately.'))return;
 const r=await sb.from('orbit_webhooks').delete().eq('id',id);
 if(r.error)return toast(r.error.message);orbHooks();
}
const orbIntegrationRender=render;
render=function(){return orbIntegrationRender()};

function orbPrivate(id){const c=chOf(id);if(!c||c.kind!=='text'||!can('manage_channels'))return;modal('<div class=ov><div class=box><h2>Private channel · #'+esc(c.name)+'</h2><p class=mut>Restricts database message access. Previously shared attachments may remain accessible.</p><label><input id=op-private type=checkbox '+(c.orbit_private?'checked':'')+'> Private channel</label><h3>Allowed roles</h3><div class=sres>'+S.roles.map(r=>'<label><input type=checkbox data-role value="'+esc(r.id)+'" '+((c.orbit_allowed_roles||[]).includes(r.id)?'checked':'')+'> '+esc(r.name)+'</label>').join('')+'</div><h3>Allowed members</h3><div class=sres>'+S.mem.map(u=>'<label><input type=checkbox data-member value="'+esc(u)+'" '+((c.orbit_allowed_users||[]).includes(u)?'checked':'')+'> '+esc(dn(S.P[u])||u)+'</label>').join('')+'</div><button class=btn onclick="orbPrivateSave(\''+id+'\')">Save permissions</button><button class="btn ghost" onclick="closeM()">Cancel</button></div></div>')}
async function orbPrivateSave(id){const p={orbit_private:$('#op-private').checked,orbit_allowed_roles:[...document.querySelectorAll('[data-role]:checked')].map(x=>x.value),orbit_allowed_users:[...document.querySelectorAll('[data-member]:checked')].map(x=>x.value)};const r=await sb.from('channels').update(p).eq('id',id);if(r.error)return toast(r.error.message);Object.assign(chOf(id),p);closeM();render();toast('Permissions saved')}
const orbPrivateSettings=chSet;
chSet=function(id,tab){orbPrivateSettings(id,tab);if(chOf(id)?.kind!=='text'||!can('manage_channels'))return;const el=document.querySelector('.ov');if(!el)return;const b=document.createElement('button');b.className='btn ghost';b.style.cssText='position:absolute;bottom:16px;right:16px;z-index:5';b.textContent='Private channel access';b.onclick=()=>orbPrivate(id);el.append(b)};
async function orbOnboardSettings(){if(!can('manage_roles'))return;const r=await sb.from('orbit_onboarding').select('*').eq('server_id',S.sid).maybeSingle();if(r.error)return toast(r.error.message);const v=r.data||{};modal('<div class=ov><div class=box><h2>Server Onboarding</h2><label>Welcome question<input id=oo-question maxlength=200 value="'+esc(v.question||'What are you interested in?')+'"></label><p class=mut>Only roles with no permissions can be self-assigned.</p><div class=sres>'+S.roles.filter(r=>Array.isArray(r.perms)&&!r.perms.length).map(r=>'<label><input type=checkbox data-oo value="'+esc(r.id)+'" '+((v.role_ids||[]).includes(r.id)?'checked':'')+'> '+esc(r.name)+'</label>').join('')+'</div><button class=btn onclick="orbOnboardSave()">Save</button><button class="btn ghost" onclick="closeM()">Cancel</button></div></div>')}
async function orbOnboardSave(){const r=await sb.from('orbit_onboarding').upsert({server_id:S.sid,question:$('#oo-question').value.trim(),role_ids:[...document.querySelectorAll('[data-oo]:checked')].map(x=>x.value)});if(r.error)return toast(r.error.message);closeM();toast('Onboarding saved')}
async function orbOnboardOpen(auto=false){const sid=S.sid;if(sid==='home')return;const key='orbit:'+S.uid+':onboard:'+sid;if(auto&&LS(key))return;const r=await sb.from('orbit_onboarding').select('*').eq('server_id',sid).maybeSingle();if(S.sid!==sid||r.error||!r.data)return;const v=r.data;modal('<div class=ov><div class=box><h2>Welcome!</h2><p>'+esc(v.question)+'</p><div class=sres>'+S.roles.filter(r=>v.role_ids.includes(r.id)&&Array.isArray(r.perms)&&!r.perms.length).map(r=>'<label><input type=checkbox data-choose value="'+esc(r.id)+'"> '+esc(r.name)+'</label>').join('')+'</div><button class=btn onclick="orbOnboardChoose()">Continue</button><button class="btn ghost" onclick="closeM()">Later</button></div></div>')}
async function orbOnboardChoose(){const sid=S.sid;const r=await sb.rpc('orbit_onboard_choose',{sid,chosen:[...document.querySelectorAll('[data-choose]:checked')].map(x=>x.value)});if(r.error)return toast(r.error.message);LS('orbit:'+S.uid+':onboard:'+sid,true);closeM();await go(sid)}
const orbOnboardGo=go;
go=async function(id){await orbOnboardGo(id);if(id!=='home'&&S.sid===id)await orbOnboardOpen(true)};
const orbPrivacyRender=render;
render=function(){return orbPrivacyRender()};

/* Integrate feature pages into native settings shell. */
const orbUserSettings=settings,orbServerSettings=srvSet;
const orbUserTabs=[['orb-favorites','Favorited Messages'],['orb-bots','Orbit Bots']];
function orbServerTabs(){return [['orb-welcome','Channels & Welcome'],['orb-onboarding','Onboarding'],...(can('manage_roles')?[['orb-onboarding-config','Configure Onboarding']]:[]),...(can('manage_server')?[['orb-audit','Audit Log'],['orb-hooks','Webhooks']]:[]),['orb-commands','Bot Commands']]}
function orbSettingsNav(tabs,fn,active){const nav=$('.set nav');if(!nav)return;const h=document.createElement('div');h.className='sc';h.textContent=fn==='settings'?'Orbit':'Server Features';nav.append(h);tabs.forEach(([id,label])=>{const d=document.createElement('div');d.textContent=label;d.className=id===active?'on':'';d.onclick=()=>fn==='settings'?settings(id):srvSet(id);nav.append(d)})}

let orbSettingsContext=null;
function orbEmbed(open,fn,tab){const root=$('.set');if(!root)return;const parent=root.parentNode;const restore=()=>{const box=document.querySelector('.ov .box');if(!box)return;const section=root.querySelector('section');section.replaceChildren(...box.childNodes);section.querySelectorAll('button').forEach(b=>{if(b.getAttribute('onclick')==='closeM()'&&['Close','Cancel','Later'].includes(b.textContent.trim()))b.remove()});parent.replaceChildren(root)};const result=open();restore();if(result&&typeof result.then==='function')result.then(()=>{if(!root.isConnected&&document.querySelector('.ov .box'))restore()})}
settings=function(tab='acc'){const match=orbUserTabs.find(x=>x[0]===tab);orbUserSettings(match?'acc':tab);if(match){$('.set nav .on')?.classList.remove('on');orbSettingsNav(orbUserTabs,'settings',tab);orbEmbed(tab==='orb-favorites'?orbSavedOpen:orbBots,'settings',tab)}else orbSettingsNav(orbUserTabs,'settings',tab)};
srvSet=function(tab,rid){const tabs=orbServerTabs(),match=tabs.find(x=>x[0]===tab);orbServerSettings(match?undefined:tab,rid);if(match){$('.set nav .on')?.classList.remove('on');orbSettingsNav(tabs,'srvSet',tab);const f={'orb-welcome':orbWelcome,'orb-onboarding':()=>orbOnboardOpen(false),'orb-onboarding-config':orbOnboardSettings,'orb-audit':orbAudit,'orb-hooks':orbHooks,'orb-commands':orbBotList}[tab];orbEmbed(f,'srvSet',tab)}else orbSettingsNav(tabs,'srvSet',tab)};

function orbPrivateCreateToggle(){const p=$('#orb-private-create'),c=$('#orb-private-choices');if(c)c.hidden=!p?.checked||p.disabled;const h=$('#orb-private-hint');if(h)h.textContent=p?.disabled?'Private access is currently supported for text channels only.':'Channel managers and selected roles or members can access this channel.'}
