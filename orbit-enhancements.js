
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
 const verified=await sb.rpc('verified_server_owners',{ids:[...new Set(ids)]}); if(!verified.error)for(const row of verified.data||[])S.verifiedOwners.add(row.user_id);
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
 if(S.verifiedOwners.has(u.id))earned.push({label:'Verified Server Owner',color:'#42d6a0'});
 for(const k of (S.badgeMap[u.id]||[]))if(ORBIT_BADGES[k])earned.push(ORBIT_BADGES[k]);
 const paths={'Orbit Member':'M12 2c4 3 6 8 5 13H7C6 10 8 5 12 2z M7 12l-4 5 4-1 M17 12l4 5-4-1 M10 17h4l-2 5z','Early Member':'M12 2l10 10-10 10L2 12z','Server Owner':'M2 5l5 5 5-7 5 7 5-5-3 14H5z','Verified':'M12 2l3 3 4 1 1 4 2 2-2 3-1 4-4 1-3 2-3-2-4-1-1-4-2-3 2-2 1-4 4-1z','Orbit Staff':'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z','Bug Hunter':'M8 6l-2-3 2-1 3 4h2l3-4 2 1-2 3 3 4h3v2h-3v3h3v2h-4a6 6 0 0 1-12 0H2v-2h3v-3H2v-2h3z','Contributor':'M12 2l3 6 7 1-5 5 1 8-6-4-6 4 1-8-5-5 7-1z','Event Host':'M3 4h18v17H3z M7 2v5 M17 2v5'};
 const item=b=>'<span class="orb-badge" tabindex="0" style="--badge-color:'+b.color+'" data-tooltip="'+esc(b.label)+'" aria-label="'+esc(b.label)+'"><svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="currentColor" d="'+(paths[b.label]||({'Verified Server Owner':'M2 4h20v16H2z','Orbit Founder':'M12 1l3 7 8 1-6 5 2 9-7-5-7 5 2-9-6-5 8-1z','Developer':'M8 4L0 12l8 8 2-2-6-6 6-6z M16 4l8 8-8 8-2-2 6-6-6-6z','Community Helper':'M12 21L2 11C-2 3 8 0 12 7c4-7 14-4 10 4z','Artist':'M12 2a10 10 0 1 0 0 20l2-4 5-2 3-5A10 10 0 0 0 12 2z','Translator':'M2 3h14v13H8l-6 5z M17 8h5v13h-5z'}[b.label])||paths.Contributor)+'"/>'+((b.label==='Verified'||b.label==='Verified Server Owner')?'<path d="m7 12 3 3 7-7" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>':'')+'</svg></span>';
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
  const blocked=((!com&&(t.id==='forum'||t.id==='announcement')));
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
 if(!stageSpeaker(c)&&!S.muted){S.muted=true;oldAudio()}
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
togScr=function(){if(S.call?.stage)return toast('Stage channels are audio only');return oldScr()};
sbPlay=function(i){if(S.call?.stage)return;return oldSound(i)};
onSnd=function(p){if(S.call?.stage)return;return oldReceiveSound(p)};
vcMain=function(){
 const ch=chOf(S.vcv);if(ch?.kind!=='stage')return oldVCMain();
 const head='<div class=hd>'+kIc(ch)+' '+esc(ch.name)+'</div>';
 if(S.call?.room!==ch.id)return head+'<div class=vcjoin><h2>'+esc(ch.name)+'</h2><p class=mut>Join the stage to listen or request to speak.</p><button class=btn onclick="joinVC(\''+ch.id+'\')">Join Stage</button></div>';
 return head+'<div class=orb-stage id=orb-stage></div>';
};
function stageDraw(c){
 const el=$('#orb-stage');if(!el||S.vcv!==c.room)return;
 const ids=[...new Set([S.uid,...Object.keys(c.ch.presenceState())])],rows=ids.map(id=>c.stageRows?.find(x=>x.user_id===id)||{user_id:id}),me=rows.find(x=>x.user_id===S.uid),mod=S.sid===c.vsid&&can('manage_channels');
 const card=x=>'<div class=orb-stage-person>'+av(S.P[x.user_id],48)+'<b>'+esc(dn(S.P[x.user_id])||'Member')+'</b><small class=mut>'+(x.speaker?'Speaker':x.requested?'✋ Wants to speak':'Audience')+'</small>'+(mod&&x.user_id!==S.uid?'<button class="btn ghost" onclick="stageAction(\''+(x.speaker?'demote':'promote')+'\',\''+x.user_id+'\')">'+(x.speaker?'Move to audience':'Invite to speak')+'</button>':'')+'</div>';
 el.innerHTML='<h2>Speakers</h2><div class=orb-stage-grid>'+ (rows.filter(x=>x.speaker).map(card).join('')||'<p class=mut>No speakers yet</p>')+'</div><h2>Audience — '+rows.filter(x=>!x.speaker).length+'</h2><div class=orb-stage-grid>'+rows.filter(x=>!x.speaker).map(card).join('')+'</div><div class=orb-stage-controls>'+(me?.speaker?'<button class=btn onclick="togMute()">'+(S.muted?'Unmute':'Mute')+'</button><button class="btn ghost" onclick="stageAction(\'audience\')">Move to audience</button>':'<button class=btn onclick="stageAction(\''+(me?.requested?'cancel':'request')+'\')">'+(me?.requested?'Cancel request':'✋ Request to speak')+'</button>')+'<button class="btn red" onclick="endCall()">Leave Stage</button></div>';
};
callUI=function(){
 oldCallUI();
 const c=S.call;if(!c?.stage)return;
 // Keep the existing audio elements attached, but silence all non-speakers on the receiving side.
 const el=S.cpEl;if(el){el.style.display='none';if(!el.isConnected)document.body.append(el);el.querySelectorAll('.tile video').forEach(v=>{const id=v.closest('.tile')?.dataset.u;v.muted=id===S.uid||S.deaf||!stageSpeaker(c,id)||!!c.ch.presenceState()[id]?.at(-1)?.mu})}
 stageDraw(c);
};
const stageOriginalJoinRoom=joinRoom;
joinRoom=async function(...args){if(S.cpEl)S.cpEl.style.display='';return stageOriginalJoinRoom(...args)};
