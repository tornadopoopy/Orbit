/* Local per-account server order; folder membership is preserved. */
function orbOrderedServers(){
 const list=S.servers||[],order=LS('orbit:'+S.uid+':server-order')||[],rank=new Map(order.map((id,i)=>[id,i]));
 return [...list].sort((a,b)=>(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity));
}
let orbDragServer=null;
document.addEventListener('dragstart',e=>{const el=e.target.closest?.('[data-orb-server]');if(!el)return;orbDragServer=el.dataset.orbServer;e.dataTransfer.setData('text/plain',orbDragServer);e.dataTransfer.effectAllowed='move'});
document.addEventListener('dragover',e=>{if(orbDragServer&&e.target.closest?.('[data-orb-server]'))e.preventDefault()});
document.addEventListener('dragend',()=>{orbDragServer=null});
document.addEventListener('drop',e=>{const el=e.target.closest?.('[data-orb-server]');if(!el||!orbDragServer)return;e.preventDefault();const ids=orbOrderedServers().map(s=>s.id),from=ids.indexOf(orbDragServer),to=ids.indexOf(el.dataset.orbServer);orbDragServer=null;if(from<0||to<0||from===to)return;ids.splice(to,0,ids.splice(from,1)[0]);LS('orbit:'+S.uid+':server-order',ids);render()});
/* Search filters must override flex display. */
const orbRepairStyle=document.createElement('style');orbRepairStyle.textContent='.orb-role-shell [hidden]{display:none!important}.ri[data-orb-server]{cursor:grab}.ri[data-orb-server]:active{cursor:grabbing}';document.head.append(orbRepairStyle);
