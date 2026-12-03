/* Orbit Terms of Service (draft — review with the project owner before publishing). */
var ORB_TERMS_VERSION='2026-12-02';
function orbTermsMarkup(){
 return '<div class="orb-terms-copy">'+
 '<h2>Orbit Chat Terms of Service</h2>'+
 '<p class=mut>Last updated: December 2, 2026 · Draft for review</p>'+
 '<p>Welcome to Orbit Chat. By creating an account or using Orbit Chat, you agree to follow these Terms of Service and any applicable laws. If you do not agree, please do not use Orbit.</p>'+
 '<h3>1. Who may use Orbit</h3><p>Use Orbit only if you meet the minimum age required in your country and are legally permitted to use an online messaging service. If you are under the age of majority, review these terms with a parent or guardian where required.</p>'+
 '<h3>2. Accounts and security</h3><p>Provide accurate registration information, protect your login credentials and do not impersonate other people. You are responsible for activity through your account, subject to applicable law.</p>'+
 '<h3>3. Respectful use</h3><p>Do not bully, threaten, harass, dox, defraud or target others. Do not share illegal content, sexual exploitation material, harmful malware or content that violates the rights of others. Do not use automated tools to spam, disrupt or bypass access controls.</p>'+
 '<h3>4. Servers and moderation</h3><p>Server owners may set additional community rules and may moderate or remove members. Orbit may remove content or restrict accounts that violate these terms or applicable law, subject to the rules and policies the service actually operates under.</p>'+
 '<h3>5. Your content</h3><p>You retain ownership of content you create. You grant Orbit the permission needed to store, process, display and transmit content as part of providing the service. You must have the necessary rights to share uploaded content.</p>'+
 '<h3>6. Privacy and data</h3><p>Orbit uses account information, messages and server data to run the chat service. A separate privacy policy should describe what data is collected, how long it is retained and how users can request deletion. Do not treat server privacy features as a guarantee of absolute confidentiality.</p>'+
 '<h3>7. Service availability</h3><p>Orbit may change, interrupt or discontinue features. Nothing in these terms removes consumer protections or legal rights that cannot be waived.</p>'+
 '<h3>8. Reporting and support</h3><p>Report misuse through the moderation tools or the official support contact when one is published. Server moderators may also handle reports within their communities.</p>'+
 '<h3>9. Changes to terms</h3><p>If these terms are updated, the new version and effective date should be displayed before they take effect. Material changes should be communicated to users appropriately.</p>'+
 '<p class=orb-role-note>This is an initial service-rules draft, not legal advice. The owner should review and approve it, add an official support contact, and publish a privacy policy before relying on it for a public launch.</p></div>';
}
function orbTermsOpen(source){
 var h=orbTermsMarkup();
 if(source==='auth'){
  var auth=$('.auth form');if(!auth)return;
  var existing=$('#orb-terms-modal');if(existing)existing.remove();
  var overlay=document.createElement('div');overlay.id='orb-terms-modal';overlay.className='orb-terms-overlay';
  overlay.innerHTML='<div class=orb-terms-dialog role=dialog aria-modal=true aria-label="Orbit Chat Terms of Service">'+h+'<button class=btn type=button onclick="document.getElementById(\'orb-terms-modal\')?.remove()">Close</button></div>';
  document.body.append(overlay);return;
 }
 var root=$('.set'),section=root?.querySelector('section');
 if(!root||!section)return;section.innerHTML=h;root.querySelectorAll('nav .on').forEach(function(e){e.classList.remove('on')});
 var link=[...root.querySelectorAll('nav [data-orb-terms]')][0];link?.classList.add('on');
}
var orbTermsOriginalAuthView=authView;
authView=function(m){
 orbTermsOriginalAuthView(m);
 var form=$('.auth form');if(!form)return;
 var submit=form.querySelector('button.btn');if(!submit)return;
 var block=document.createElement('div');block.className='orb-auth-terms';
 if(m==='up')block.innerHTML='<label class=orb-terms-check><input type=checkbox id=orb-terms-accepted required><span>I agree to the <a href="#" onclick="event.preventDefault();orbTermsOpen(\'auth\')">Terms of Service</a>.</span></label>';
 else block.innerHTML='<small>By using Orbit, you agree to the <a href="#" onclick="event.preventDefault();orbTermsOpen(\'auth\')">Terms of Service</a>.</small>';
 submit.before(block);
};
var orbTermsOriginalDoAuth=doAuth;
doAuth=async function(e,m){
 if(m==='up'&&!$('#orb-terms-accepted')?.checked){
  e.preventDefault();if($('#err'))$('#err').textContent='You must read and accept the Terms of Service to sign up.';
  return false;
 }
 return orbTermsOriginalDoAuth(e,m);
};
var orbTermsOriginalSettings=settings;
settings=function(tab){
 if(tab==='orb-terms'){
  orbTermsOriginalSettings('acc');
  orbTermsAddNav();
  orbTermsOpen('settings');
  return;
 }
 var result=orbTermsOriginalSettings(tab);orbTermsAddNav();return result;
};
function orbTermsAddNav(){
 var nav=$('.set nav');if(!nav||nav.querySelector('[data-orb-terms]'))return;
 var h=document.createElement('div');h.className='sc';h.textContent='Legal';nav.append(h);
 var entry=document.createElement('div');entry.dataset.orbTerms='1';entry.textContent='Terms of Service';
 entry.onclick=function(){settings('orb-terms')};nav.append(entry);
}
