

// ── NOTIFICATIONS PANEL (full-height, replaces openModal approach) ──
async function openNotifications(){
 const overlay=document.getElementById('notif-overlay');
 const body=document.getElementById('notif-panel-body');
 overlay.classList.add('open');
 document.body.style.overflow='hidden';
 body.innerHTML='<div class="loading"></div>';
 topBar.start();
 try{
  const res=await fetch(`${API}/users/me/notifications`,{headers:Auth.headers()});
  const data=await res.json();
  await fetch(`${API}/users/me/notifications/read`,{method:'POST',headers:Auth.headers()});
  ['notif-dot','notif-dot-home'].forEach(id=>{const el=document.getElementById(id);if(el)el.style.display='none';});
  const notes=data.notifications||[];
  const icons={like:'❤️',comment:'💬',friend_request:'👋',friend_accepted:'🤝',message:'📩',profile_love:'💖',buddy_snap:'🔥',direct_snap:'📸'};
  const accepted=JSON.parse(localStorage.getItem('ms_accepted_reqs')||'[]');
  const declined=JSON.parse(localStorage.getItem('ms_declined_reqs')||'[]');
  if(!notes.length){
   body.innerHTML='<div class="empty" style="padding:3rem;text-align:center"><div class="empty-icon">🔔</div><p>No notifications yet.</p></div>';
  } else {
   body.innerHTML=notes.map(n=>{
    const lbl={like:'liked your snap',comment:`commented: "${esc(n.text||'')}"`,friend_request:'sent you a friend request',friend_accepted:'accepted your friend request 🎉',profile_love:'loved your profile',buddy_snap:'snapped today 🔥',direct_snap:'sent you a snap 📸'}[n.type]||'sent you a notification';
    const acted=accepted.includes(n.actor_id)||declined.includes(n.actor_id);
    const actionsHtml=(n.type==='friend_request'&&!acted)
     ?`<div class="notif-item-actions">
        <button class="notif-accept-btn" onclick="notifAcceptReq(${n.actor_id},'${esc(n.actor_name)}',this)">Accept</button>
        <button class="notif-decline-btn" onclick="notifDeclineReq(${n.actor_id},this)">Decline</button>
       </div>`:'';
    return`<div class="notif-item ${n.read?'':'unread'}">
     <span class="notif-item-icon">${icons[n.type]||'🔔'}</span>
     <div class="notif-item-body">
      <div class="notif-item-text"><strong>${esc(n.actor_name||'Someone')}</strong> ${lbl}</div>
      <div class="notif-item-time">${timeAgo(n.created_at)}</div>
      ${actionsHtml}
     </div>
    </div>`;
   }).join('');
  }
 }catch{body.innerHTML='<div class="empty" style="padding:2rem;text-align:center"><p>Could not load.</p></div>'}
 topBar.done();
}
function closeNotifications(){
 document.getElementById('notif-overlay').classList.remove('open');
 document.body.style.overflow='';
}
async function notifAcceptReq(actorId,actorName,btn){
 btn.disabled=true;btn.textContent='...';
 try{
  await fetch(`${API}/users/friend-requests/${actorId}/accept`,{method:'POST',headers:Auth.headers()});
  const accepted=JSON.parse(localStorage.getItem('ms_accepted_reqs')||'[]');
  if(!accepted.includes(actorId)){accepted.push(actorId);localStorage.setItem('ms_accepted_reqs',JSON.stringify(accepted));}
  btn.closest('.notif-item-actions').innerHTML='<span style="font-size:12px;color:var(--green);font-weight:600">✓ Friends now!</span>';
  showToast(`You and ${actorName} are now friends! 🎉`);
  loadHome();
 }catch{btn.disabled=false;btn.textContent='Accept';showToast('Failed');}
}
async function notifDeclineReq(actorId,btn){
 btn.disabled=true;btn.textContent='...';
 try{
  await fetch(`${API}/users/friend-requests/${actorId}/decline`,{method:'POST',headers:Auth.headers()});
  const declined=JSON.parse(localStorage.getItem('ms_declined_reqs')||'[]');
  if(!declined.includes(actorId)){declined.push(actorId);localStorage.setItem('ms_declined_reqs',JSON.stringify(declined));}
  btn.closest('.notif-item-actions').innerHTML='<span style="font-size:12px;color:var(--t3)">Declined</span>';
 }catch{btn.disabled=false;btn.textContent='Decline';showToast('Failed');}
}

// ── FRIEND REQUESTS PANEL ──
async function openFriendRequests(){
 const overlay=document.getElementById('freq-overlay');
 const body=document.getElementById('freq-panel-body');
 overlay.classList.add('open');
 document.body.style.overflow='hidden';
 body.innerHTML='<div class="loading"></div>';
 topBar.start();
 try{
  const [reqRes,discRes]=await Promise.all([
   fetch(`${API}/users/friend-requests`,{headers:Auth.headers()}),
   fetch(`${API}/snaps/discover`,{headers:Auth.headers()})
  ]);
  const reqData=await reqRes.json();
  const discData=await discRes.json();
  const requests=reqData.requests||reqData.pending||[];
  const suggestions=(discData.accounts||[]).slice(0,8);
  let html='';
  // Section 1: Incoming friend requests
  html+=`<div class="freq-section-label">Incoming Requests${requests.length?` (${requests.length})`:''}</div>`;
  if(!requests.length){
   html+='<div style="padding:12px 18px 4px;font-size:13px;color:var(--t3)">No pending requests.</div>';
  } else {
   html+=requests.map(r=>{
    const ai=avIdx(r.id||r.user_id||0);
    const nm=r.username||r.name||'?';
    return`<div class="freq-req-item">
     <div class="freq-req-av av${ai}" onclick="closeFriendRequests();viewProfile('${esc(nm)}')">${nm[0].toUpperCase()}</div>
     <div class="freq-req-info">
      <div class="freq-req-name" onclick="closeFriendRequests();viewProfile('${esc(nm)}')">${esc(nm)}</div>
      <div class="freq-req-time">${timeAgo(r.created_at)||'Pending'}</div>
     </div>
     <div class="freq-req-btns">
      <button class="freq-accept-btn" onclick="freqAccept(${r.id||r.user_id},'${esc(nm)}',this)">Accept</button>
      <button class="freq-decline-btn" onclick="freqDecline(${r.id||r.user_id},this)">Cancel</button>
     </div>
    </div>`;
   }).join('');
  }
  // Section 2: People you may know
  if(suggestions.length){
   html+=`<div class="freq-section-label" style="margin-top:8px">People You May Know</div>`;
   html+=`<div style="padding:0 12px 12px"><div class="sugg-grid">`;
   html+=suggestions.map(u=>`
    <div class="sugg-card" onclick="closeFriendRequests();viewProfile('${esc(u.username)}')">
     <div class="sugg-av av${avIdx(u.id)}">${(u.username||'?')[0].toUpperCase()}</div>
     <div class="sugg-name">${esc(u.username)}</div>
     <div class="sugg-streak">🔥${u.streak||0}d</div>
     <button class="sugg-add-btn" onclick="event.stopPropagation();_freqSuggAdd(this,${u.id})">Add</button>
    </div>`).join('');
   html+=`</div></div>`;
  }
  body.innerHTML=html;
 }catch(e){body.innerHTML='<div class="empty" style="padding:2rem;text-align:center"><p>Could not load.</p></div>';console.error(e);}
 topBar.done();
}
function closeFriendRequests(){
 document.getElementById('freq-overlay').classList.remove('open');
 document.body.style.overflow='';
}
async function freqAccept(uid,name,btn){
 btn.disabled=true;btn.textContent='...';
 try{
  await fetch(`${API}/users/friend-requests/${uid}/accept`,{method:'POST',headers:Auth.headers()});
  btn.closest('.freq-req-item').innerHTML=`<div style="padding:4px 0;font-size:13px;color:var(--green);font-weight:600">✓ Now friends with ${esc(name)}!</div>`;
  showToast(`You and ${name} are now friends! 🎉`);
  loadFreqBadge();loadHome();
 }catch{btn.disabled=false;btn.textContent='Accept';showToast('Failed');}
}
async function freqDecline(uid,btn){
 btn.disabled=true;btn.textContent='...';
 try{
  await fetch(`${API}/users/friend-requests/${uid}/decline`,{method:'POST',headers:Auth.headers()});
  btn.closest('.freq-req-item').style.opacity='0.4';
  setTimeout(()=>btn.closest('.freq-req-item')?.remove(),400);
  loadFreqBadge();
 }catch{btn.disabled=false;btn.textContent='Cancel';showToast('Failed');}
}
async function _freqSuggAdd(btn,uid){
 btn.disabled=true;btn.textContent='...';
 try{
  const res=await fetch(`${API}/users/${uid}/follow`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();
  btn.textContent=data.status==='pending'?'Sent':'Added';
  showToast('Friend request sent! 🤝');
 }catch{btn.textContent='Err';btn.disabled=false;}
}
async function loadFreqBadge(){
 try{
  const res=await fetch(`${API}/users/friend-requests`,{headers:Auth.headers()});
  const data=await res.json();
  const count=(data.requests||data.pending||[]).length;
  const badge=document.getElementById('freq-badge');
  if(badge)badge.style.display=count>0?'block':'none';
 }catch{}
}

