/* Orbit Chat role editor. Loaded after orbit-enhancements.js. */
var ORB_PERM_GROUPS=[
 ['General Server Permissions',[
  ['view_channels','View Channels','See public channels by default. Private channels still require explicit access.',1],
  ['manage_channels','Manage Channels','Create, edit, reorder and delete channels.',1],
  ['manage_roles','Manage Roles','Create roles, adjust permissions and assign roles to members.',1],
  ['manage_server','Manage Server','Edit server settings and configuration.',1],
  ['create_invites','Create Invites','Invite people to this server.',0],
  ['view_audit_log','View Audit Log','See records of important moderation and server changes.',0],
  ['view_server_insights','View Server Insights','Access statistics about your server.',0]
 ]],
 ['Membership Permissions',[
  ['change_nickname','Change Nickname','Change your display name on this server.',0],
  ['manage_nicknames','Manage Nicknames','Change other members’ server nicknames.',0],
  ['kick','Kick Members','Remove members from this server.',1],
  ['ban','Ban Members','Ban members from this server.',1],
  ['moderate_members','Timeout Members','Temporarily restrict another member.',0]
 ]],
 ['Expressions',[
  ['create_expressions','Create Expressions','Upload emoji, stickers and sounds.',0],
  ['manage_emojis','Manage Expressions','Edit or remove server expressions.',1],
  ['use_external_emojis','Use External Emojis','Use emoji from other Orbit servers.',0]
 ]],
 ['Text Channel Permissions',[
  ['send_messages','Send Messages','Post messages in text channels.',1],
  ['send_messages_in_threads','Send Messages in Threads','Reply to discussions inside threads.',1],
  ['create_public_threads','Create Public Threads','Start a public thread from a text channel or message.',1],
  ['create_private_threads','Create Private Threads','Create private threaded discussions.',0],
  ['manage_threads','Manage Threads','Archive and delete threads created by others.',1],
  ['embed_links','Embed Links','Show rich previews for links.',0],
  ['attach_files','Attach Files','Attach images, videos and other files to messages.',1],
  ['add_reactions','Add Reactions','React to messages.',0],
  ['read_message_history','Read Message History','Load past messages in a channel.',0],
  ['manage_messages','Manage Messages','Delete other members’ messages and moderate posts.',1],
  ['mention_everyone','Mention @everyone and @here','Send notifications to an entire server or channel.',1],
  ['send_tts_messages','Send Text-to-Speech Messages','Use text-to-speech messaging.',0],
  ['use_application_commands','Use Application Commands','Use commands from installed applications.',0]
 ]],
 ['Voice Channel Permissions',[
  ['connect','Connect','Join voice channels.',0],
  ['speak','Speak','Talk in voice channels.',0],
  ['stream','Video and Screen Share','Turn on your camera or share your screen.',0],
  ['priority_speaker','Priority Speaker','Prioritize your audio over other speakers.',0],
  ['mute_members','Mute Members','Mute other members in voice.',0],
  ['deafen_members','Deafen Members','Deafen other members in voice.',0],
  ['move_members','Move Members','Move members between voice channels.',0],
  ['use_soundboard','Use Soundboard','Play soundboard sounds in calls.',0]
 ]],
 ['Advanced Permissions',[
  ['admin','Administrator','Grants all permissions. Only give this to people you trust.',1]
 ]]
];
var ORB_DEFAULT_PERMS=['view_channels','send_messages','send_messages_in_threads','create_public_threads','read_message_history','attach_files','embed_links','add_reactions','use_external_emojis','use_application_commands','connect','speak','stream','change_nickname','create_invites'];
var ORB_ROLE_COLORS=['#1abc9c','#2ecc71','#3498db','#9b59b6','#e91e63','#f1c40f','#e67e22','#e74c3c','#95a5a6','#607d8b','#11806a','#1f8b4c','#206694','#71368a','#ad1457','#c27c0e','#a84300','#992d22','#7f8c8d','#546e7a'];
var orbRoleDrafts={},orbRoleCurrent=null,orbRoleTab='display',orbRoleDragged=null;
function orbRoleHex(c){return /^#[0-9a-f]{6}$/i.test(c||'')?c:'#99aab5'}
function orbRoleServer(){return S.servers.find(function(s){return s.id===S.sid})}
function orbRoleList(){return [...S.roles].sort(function(a,b){return (a.position||0)-(b.position||0)||Date.parse(a.created_at||0)-Date.parse(b.created_at||0)})}
function orbRoleDraft(id){
 var key=S.sid+':'+id;if(orbRoleDrafts[key])return orbRoleDrafts[key];
 var r=id==='everyone'?{name:'@everyone',color:'#99aab5',perms:(orbRoleServer()?.orbit_everyone_permissions||ORB_DEFAULT_PERMS)}:S.roles.find(function(x){return x.id===id});
 if(!r)return null;
 return orbRoleDrafts[key]={name:r.name||'new role',color:orbRoleHex(r.color),color2:orbRoleHex(r.role_color2||'#7289da'),style:r.role_style||'solid',icon:r.role_icon||'',hoist:!!r.hoist,mentionable:!!r.mentionable,perms:[...(r.perms||[])]};
}
function orbRoleSet(key,value){var d=orbRoleDraft(orbRoleCurrent);if(d)d[key]=value}
function orbRoleToggle(key,on){var d=orbRoleDraft(orbRoleCurrent);if(!d)return;d.perms=on?[...new Set([...d.perms,key])]:d.perms.filter(function(p){return p!==key})}
function orbRoleStyles(d){
 var labels=[['solid','Solid'],['gradient','Gradient'],['holographic','Holographic']];
 return '<div class="orb-role-styles">'+labels.map(function(it){
  var st=it[0],sample=st==='solid'?'color:'+d.color:st==='gradient'?'background:linear-gradient(90deg,'+d.color+','+d.color2+');-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent':'background:linear-gradient(120deg,#66e1ff,#da8cff,#ffe48b,#66e1ff);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent';
  return '<button class="'+(d.style===st?'selected':'')+'" onclick="orbRoleStyle('+esc(JSON.stringify(st))+')"><span class=demo style="'+sample+'">Orbit Role</span>'+it[1]+'</button>';
 }).join('')+'</div>';
}
function orbRoleStyle(style){orbRoleSet('style',style);orbRoleOpen(orbRoleCurrent,'display')}
function orbRolePreview(d){
 var st=d.style==='gradient'?'background:linear-gradient(90deg,'+d.color+','+d.color2+');background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent':d.style==='holographic'?'background:linear-gradient(120deg,#66e1ff,#da8cff,#ffe48b,#66e1ff);background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent':'color:'+d.color;
 return '<div class=orb-role-preview><span class=preview-avatar>O</span><div><b style="'+st+'">'+esc(d.name||'Role')+'</b> <small>Today at 10:09 PM</small><p>Welcome to Orbit Chat!</p></div></div>';
}
function orbRoleDisplay(id,d){
 if(id==='everyone')return '<h3>Default server role</h3><p class=orb-role-note>@everyone applies to every member. Use Permissions to choose the baseline access for this server.</p>';
 return '<h3 class=orb-role-section>Role name</h3><input id=orb-role-name maxlength=30 value="'+esc(d.name)+'" oninput="orbRoleSet(\'name\',this.value)">'+
 '<h3 class=orb-role-section>Role Style</h3>'+orbRoleStyles(d)+
 '<h3 class=orb-role-section>Role color</h3><p class=mut>Members use the color of their highest displayed role.</p>'+
 '<div class=orb-color-row>'+ORB_ROLE_COLORS.map(function(c){return '<button class="orb-color-dot '+(d.color===c?'selected':'')+'" style="background:'+c+'" aria-label="Color '+c+'" onclick="orbRoleSet(\'color\',\''+c+'\');orbRoleOpen(orbRoleCurrent,\'display\')"></button>'}).join('')+'</div>'+
 '<label>Custom color <input type=color value="'+d.color+'" onchange="orbRoleSet(\'color\',this.value);orbRoleOpen(orbRoleCurrent,\'display\')"></label>'+
 (d.style==='gradient'?'<label>Second gradient color <input type=color value="'+d.color2+'" onchange="orbRoleSet(\'color2\',this.value);orbRoleOpen(orbRoleCurrent,\'display\')"></label>':'')+
 '<h3 class=orb-role-section>Role Icon</h3><p class=orb-role-note>PNG, JPEG, GIF or WebP image up to 256 KB. Recommended at least 64 × 64 pixels.</p>'+
 (d.icon?'<img class=orb-role-icon style="width:44px;height:44px" src="'+esc(d.icon)+'">':'')+
 '<label class="btn upl">Choose Image<input type=file hidden accept="image/png,image/jpeg,image/gif,image/webp" onchange="orbRoleIconUpload(this)"></label> '+
 (d.icon?'<button class="btn ghost" onclick="orbRoleSet(\'icon\',\'\');orbRoleOpen(orbRoleCurrent,\'display\')">Remove Icon</button>':'')+
 '<h3 class=orb-role-section>Display options</h3>'+
 '<label class=ck><input type=checkbox '+(d.hoist?'checked':'')+' onchange="orbRoleSet(\'hoist\',this.checked)"> Display members separately in the member list</label>'+
 '<label class=ck><input type=checkbox '+(d.mentionable?'checked':'')+' onchange="orbRoleSet(\'mentionable\',this.checked)"> Allow anyone to mention this role</label>'+
 '<h3 class=orb-role-section>Message preview</h3>'+orbRolePreview(d);
}
function orbRolePermissions(d){
 return '<input id=orb-perm-search class=orb-perm-search placeholder="Search permissions" oninput="orbPermFilter(this.value)">'+
 '<p class=orb-role-note>Permissions are additive across roles. Supported database permissions are enforced by Supabase once the migration is applied. Features marked “Planned” are saved but are not enforced yet.</p>'+
 ORB_PERM_GROUPS.map(function(g){
  return '<div class=orb-perm-group><div class=orb-perm-heading>'+g[0]+'</div>'+g[1].map(function(p){
   var yes=d.perms.includes(p[0]);return '<label class=orb-perm-row data-key="'+esc((p[0]+' '+p[1]+' '+p[2]).toLowerCase())+'"><span class=details><b>'+esc(p[1])+(p[3]?'':' <small class=mut>· Planned</small>')+'</b><p>'+esc(p[2])+'</p></span><input aria-label="'+esc(p[1])+'" type=checkbox '+(yes?'checked':'')+' onchange="orbRoleToggle('+esc(JSON.stringify(p[0]))+',this.checked)"></label>';
  }).join('')+'</div>';
 }).join('')+'<button class="btn ghost" onclick="orbRoleClear()">Clear permissions</button>';
}
function orbRoleClear(){var d=orbRoleDraft(orbRoleCurrent);if(!d)return;if(!confirm('Clear all permissions for this role?'))return;d.perms=[];orbRoleOpen(orbRoleCurrent,'permissions')}
function orbPermFilter(q){
 q=(q||'').toLowerCase();document.querySelectorAll('.orb-perm-group').forEach(function(group){
  var count=0;group.querySelectorAll('.orb-perm-row').forEach(function(row){var show=row.dataset.key.includes(q);row.hidden=!show;if(show)count++});group.hidden=!count;
 });
}
function orbRoleLinks(){
 return '<h3 class=orb-role-section>Linked Roles</h3><p>Linking external accounts to unlock roles is not available in Orbit yet.</p><p class=orb-role-note>Role assignments can be managed from the Manage Members tab. This page does not pretend to verify linked accounts.</p>';
}
function orbRoleMembers(id){
 if(id==='everyone')return '<p>Every server member automatically has the @everyone role.</p>';
 var assigned=S.mr.filter(function(x){return x.role_id===id}).length;
 return '<p class=mut>'+assigned+' assigned members</p><input id=orb-role-member-search class=orb-members-search placeholder="Search members" oninput="orbMembersFilter(this.value)">'+
 '<div id=orb-role-member-list>'+S.mem.map(function(u){
  var name=dn(S.P[u])||u,on=S.mr.some(function(x){return x.role_id===id&&x.user_id===u});
  return '<div class=orb-role-member data-name="'+esc(name.toLowerCase())+'">'+av(S.P[u],32)+' <b>'+esc(name)+'</b><button class="btn '+(on?'ghost':'')+'" onclick="orbRoleAssign('+esc(JSON.stringify(u))+')">'+(on?'Remove':'Add')+'</button></div>';
 }).join('')+'</div>';
}
function orbMembersFilter(q){q=(q||'').toLowerCase();document.querySelectorAll('.orb-role-member').forEach(function(e){e.hidden=!e.dataset.name.includes(q)})}
function orbRoleOpen(id,tab){
 if(!can('manage_roles'))return toast('Manage Roles permission required');
 var all=orbRoleList();id=id||orbRoleCurrent||all[0]?.id||'everyone';
 if(id!=='everyone'&&!all.some(function(r){return r.id===id}))id=all[0]?.id||'everyone';
 orbRoleCurrent=id;orbRoleTab=tab||orbRoleTab||'display';
 var d=orbRoleDraft(id);if(!d)return;
 var tabs=[['display','Display'],['permissions','Permissions'],['links','Links'],['members','Manage Members ('+S.mr.filter(function(x){return x.role_id===id}).length+')']];
 var nav='<div class=orb-role-head><b onclick="srvSet(\'pf\')" style="cursor:pointer">← Back</b><button title="Create role" onclick="orbRoleCreate()">+</button></div>'+
 all.map(function(r){return '<div class="orb-role-nav '+(id===r.id?'active':'')+'" draggable=true data-role-id="'+esc(r.id)+'" onclick="orbRoleOpen('+esc(JSON.stringify(r.id))+',\'display\')"><span class=orb-role-dot style="background:'+orbRoleHex(r.color)+'"></span><span class=orb-role-name>'+esc(r.name)+'</span></div>'}).join('')+
 '<div class="orb-role-nav '+(id==='everyone'?'active':'')+'" onclick="orbRoleOpen(\'everyone\',\'permissions\')"><span class=orb-role-dot style="background:#99aab5"></span><span>@everyone</span></div>';
 var content='<h2>Edit Role — '+esc(d.name)+'</h2><div class=orb-role-tabs>'+tabs.map(function(t){return '<button class="'+(orbRoleTab===t[0]?'active':'')+'" onclick="orbRoleOpen(orbRoleCurrent,'+esc(JSON.stringify(t[0]))+')">'+t[1]+'</button>'}).join('')+'</div>'+
 '<div class=orb-role-editor>'+(
  orbRoleTab==='permissions'?orbRolePermissions(d):
  orbRoleTab==='links'?orbRoleLinks():
  orbRoleTab==='members'?orbRoleMembers(id):orbRoleDisplay(id,d)
 )+'<div class=orb-role-footer>'+
 '<button class=btn onclick="orbRoleSave()">Save Changes</button>'+
 (id!=='everyone'?'<button class="btn red" onclick="orbRoleDelete()">Delete Role</button>':'')+
 '<span class=mut style="font-size:12px">Changes are saved to Supabase.</span></div></div>';
 modal('<div class="set orb-role-shell"><nav>'+nav+'</nav><section>'+content+'</section><div class=esc onclick="closeM()" title="Close (Esc)">×</div></div>');
}
async function orbRoleCreate(){
 var r=await sb.from('roles').insert({server_id:S.sid,name:'new role',color:'#99aab5'}).select().single();
 if(r.error)return toast(r.error.message);
 S.roles.push(r.data);orbRoleCurrent=r.data.id;orbRoleOpen(r.data.id,'display');
}
async function orbRoleSave(){
 var id=orbRoleCurrent,d=orbRoleDraft(id);
 if(!d)return;var data;
 if(id==='everyone'){
  if(!can('manage_server'))return toast('Manage Server permission required to edit @everyone');
  var sv=orbRoleServer();data={orbit_everyone_permissions:d.perms};
  var res=await sb.from('servers').update(data).eq('id',S.sid).select().single();
  if(res.error)return toast(res.error.message+' — Apply the migration first.');
  Object.assign(sv,res.data);
 }else{
  data={name:(d.name||'role').trim().slice(0,30),color:orbRoleHex(d.color),role_color2:orbRoleHex(d.color2),role_style:d.style,role_icon:d.icon||null,hoist:d.hoist,mentionable:d.mentionable,perms:d.perms};
  var res=await sb.from('roles').update(data).eq('id',id).select().single();
  if(res.error)return toast(res.error.message+' — Apply the migration first.');
  Object.assign(S.roles.find(function(r){return r.id===id}),res.data);
 }
 toast('Role saved');orbRoleOpen(id,orbRoleTab);
}
async function orbRoleDelete(){
 var id=orbRoleCurrent;if(id==='everyone'||!confirm('Delete this role and remove it from members?'))return;
 var res=await sb.from('roles').delete().eq('id',id);
 if(res.error)return toast(res.error.message);
 delete orbRoleDrafts[S.sid+':'+id];S.roles=S.roles.filter(function(r){return r.id!==id});S.mr=S.mr.filter(function(r){return r.role_id!==id});orbRoleCurrent=null;orbRoleOpen(null,'display');
}
async function orbRoleAssign(u){
 if(orbRoleCurrent==='everyone')return;var id=orbRoleCurrent,assigned=S.mr.find(function(r){return r.user_id===u&&r.role_id===id});
 var q=assigned?sb.from('member_roles').delete().eq('server_id',S.sid).eq('user_id',u).eq('role_id',id):sb.from('member_roles').insert({server_id:S.sid,user_id:u,role_id:id});
 var res=await q;if(res.error)return toast(res.error.message);
 S.mr=assigned?S.mr.filter(function(r){return r!==assigned}):[...S.mr,{server_id:S.sid,user_id:u,role_id:id}];
 orbRoleOpen(id,'members');
}
async function orbRoleIconUpload(el){
 var f=el.files[0];if(!f)return;
 if(!/^image\/(png|jpeg|gif|webp)$/.test(f.type)||f.size>256*1024)return toast('Use an image under 256 KB');
 var u=await up({files:[f]},'role-icon');if(u){orbRoleSet('icon',u);orbRoleOpen(orbRoleCurrent,'display')}
}
document.addEventListener('dragstart',function(e){
 var row=e.target.closest?.('.orb-role-nav[data-role-id]');if(!row)return;orbRoleDragged=row.dataset.roleId;e.dataTransfer?.setData('text/plain',orbRoleDragged);
});
document.addEventListener('dragover',function(e){
 var row=e.target.closest?.('.orb-role-nav[data-role-id]');if(!row||!orbRoleDragged)return;e.preventDefault();row.classList.add('dragover');
});
document.addEventListener('dragleave',function(e){e.target.closest?.('.orb-role-nav')?.classList.remove('dragover')});
document.addEventListener('drop',async function(e){
 var row=e.target.closest?.('.orb-role-nav[data-role-id]');if(!row||!orbRoleDragged)return;e.preventDefault();row.classList.remove('dragover');
 var from=orbRoleDragged,to=row.dataset.roleId;orbRoleDragged=null;if(from===to)return;
 var arr=orbRoleList(),idx=arr.findIndex(function(r){return r.id===from}),dest=arr.findIndex(function(r){return r.id===to});
 if(idx<0||dest<0)return;var moved=arr.splice(idx,1)[0];arr.splice(dest,0,moved);
 var errors=await Promise.all(arr.map(function(r,i){return sb.from('roles').update({position:i+1}).eq('id',r.id)}));
 if(errors.some(function(r){return r.error}))return toast('Could not reorder roles. Apply the migration first.');
 arr.forEach(function(r,i){r.position=i+1});orbRoleOpen(orbRoleCurrent,orbRoleTab);
});
/* This replaces just the Roles page, leaving the existing server settings intact. */
var orbRoleOriginalSrvSet=srvSet;
srvSet=function(tab,rid){if(tab==='roles'&&can('manage_roles'))return orbRoleOpen(rid,'display');return orbRoleOriginalSrvSet(tab,rid)};
function orbRolePaint(){
 if(S.sid==='home')return;
 document.querySelectorAll('.msg b[data-u]').forEach(function(el){
  var id=el.dataset.u,rid=S.mr.find(function(x){return x.user_id===id})?.role_id,r=S.roles.find(function(x){return x.id===rid});
  if(!r)return;
  el.classList.remove('orb-gradient-text');el.style.backgroundImage='';el.style.webkitTextFillColor='';
  if(r.role_style==='gradient'){el.classList.add('orb-gradient-text');el.style.backgroundImage='linear-gradient(90deg,'+orbRoleHex(r.color)+','+orbRoleHex(r.role_color2)+')'}
  else if(r.role_style==='holographic'){el.classList.add('orb-gradient-text');el.style.backgroundImage='linear-gradient(90deg,#66e1ff,#da8cff,#ffe48b)'}
  if(r.role_icon&&/^https:\/\//.test(r.role_icon)&&!el.querySelector('.orb-role-icon')){
   var img=document.createElement('img');img.className='orb-role-icon';img.src=r.role_icon;img.alt='';el.prepend(img);
  }
 });
}
var orbRoleOldRender=render;
render=function(){var result=orbRoleOldRender();orbRolePaint();return result};
var orbRoleOldAddMsg=addMsg;
addMsg=function(m){var result=orbRoleOldAddMsg(m);orbRolePaint();return result};
