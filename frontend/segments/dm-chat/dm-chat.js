// ═══ dm-chat.js ═══
async function openDM(userId,username){
 currentDMUser={id:userId,username};
 document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
 document.querySelectorAll('.slink,.mnav').forEach(l=>l.classList.toggle('active',l.dataset.tab==='messages'));
 const tabEl=document.getElementById('tab-messages');if(tabEl)tabEl.classList.add('active');
 const header=document.getElementById('msg-tab-header');if(header)header.style.display='none';
 document.getElementById('conversations-list').style.display='none';
 const chatPanel=document.getElementById('chat-panel');if(chatPanel)chatPanel.style.display='none';
 const snapPanel=document.getElementById('snap-panel');if(snapPanel)snapPanel.style.display='none';
 const thread=document.getElementById('dm-thread');thread.style.display='flex';
 document.getElementById('dm-partner-name').textContent=username;
 const av=document.getElementById('dm-head-av');
 av.textContent=(username||'?')[0].toUpperCase();av.className=`dm-head-av av${avIdx(userId)}`;
 const streakEl=document.getElementById('dm-head-streak');if(streakEl){streakEl.textContent='';streakEl.style.color='var(--t3)';}
 fetch(`${API}/users/${userId}`,{headers:Auth.headers()}).then(r=>r.json()).then(d=>{
  const ls=d.user?.last_seen;const online=d.user?.is_online||d.is_online;
  if(streakEl){streakEl.textContent=online?'● Active now':(ls?'Last seen '+timeAgo(ls):'');streakEl.style.color=online?'var(--green)':'var(--t3)';}
 }).catch(()=>{});
 await loadDMThread(userId);
 clearInterval(dmPollTimer);
 dmPollTimer=setInterval(()=>{if(currentDMUser)loadDMThread(currentDMUser.id,true)},8000);
}

function closeDM(){
 currentDMUser=null;clearInterval(dmPollTimer);
 const thread=document.getElementById('dm-thread');if(thread)thread.style.display='none';
 const header=document.getElementById('msg-tab-header');if(header)header.style.display='';
 const snapPanel=document.getElementById('snap-panel');if(snapPanel)snapPanel.style.display='block';
 const chatPanel=document.getElementById('chat-panel');if(chatPanel)chatPanel.style.display='none';
 document.querySelectorAll('.sc-tab').forEach(b=>b.classList.remove('active'));
 const st=document.getElementById('sc-tab-snap');if(st)st.classList.add('active');
 loadSnapFriends();
}

function openDMProfile(){if(currentDMUser?.username)viewProfile(currentDMUser.username);}

async function loadDMThread(userId,silent=false){
 const el=document.getElementById('dm-messages');
 if(!silent)el.innerHTML='<div class="loading"></div>';
 try{
  const res=await fetch(`${API}/messages/${userId}`,{headers:Auth.headers()});
  const data=await res.json();const me=Auth.getUser();
  const atBottom=el.scrollHeight-el.scrollTop-el.clientHeight<80;
  if(data.messages?.length){
   el.innerHTML=data.messages.map(m=>{
    const isMe=String(m.sender_id)===String(me.id);
    if(m.type==='note')return`<div style="text-align:center;padding:6px 0"><span style="font-size:12px;color:var(--t3);background:var(--s3);border-radius:20px;padding:4px 12px">📝 ${esc(m.text)}</span></div>`;
    // FIX 4: avatars with profile pic on right for mine
    const myAv=me?.avatar_url?`<img src="${me.avatar_url}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`:(me?.username||'?')[0].toUpperCase();
    const theirAv=(currentDMUser?.username||'?')[0].toUpperCase();
    const avHtml=isMe?`<div class="dm-msg-av av${avIdx(me?.id||0)}">${myAv}</div>`:`<div class="dm-msg-av av${avIdx(userId)}">${theirAv}</div>`;
    return`<div class="dm-msg ${isMe?'mine':'theirs'}">${avHtml}<div class="dm-bubble-wrap"><div class="dm-bubble">${esc(m.text)}</div><div class="dm-time">${timeAgo(m.created_at)}</div></div></div>`;
   }).join('');
  } else {
   el.innerHTML='<div style="text-align:center;color:var(--t3);padding:2rem;font-size:14px">Start the conversation! 👋</div>';
  }
  if(!silent||atBottom)el.scrollTop=el.scrollHeight;
 }catch{}
}

async function sendDM(){
 if(!currentDMUser)return;
 const inp=document.getElementById('dm-input');const text=inp.value.trim();if(!text)return;
 inp.value='';
 const me=Auth.getUser();
 const myAv=me?.avatar_url?`<img src="${me.avatar_url}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`:(me?.username||'?')[0].toUpperCase();
 const el=document.getElementById('dm-messages');
 el.insertAdjacentHTML('beforeend',`<div class="dm-msg mine"><div class="dm-msg-av av${avIdx(me?.id||0)}">${myAv}</div><div class="dm-bubble-wrap"><div class="dm-bubble">${esc(text)}</div><div class="dm-time">just now</div></div></div>`);
 el.scrollTop=el.scrollHeight;
 try{
  const res=await fetch(`${API}/messages/${currentDMUser.id}`,{method:'POST',headers:Auth.headers(),body:JSON.stringify({text})});
  const data=await res.json();if(data.is_request)showToast('Message sent as a request');
 }catch{showToast('Could not send')}
}

function dmKeydown(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendDM()}}

// ── CONVERSATIONS ──
async function loadConversationsEnhanced(){
 topBar.start();
 const el=document.getElementById('conversations-list');
 el.innerHTML='<div class="loading"></div>';el.style.display='flex';
 try{
  const [convRes,friendRes]=await Promise.all([
   fetch(`${API}/messages/conversations`,{headers:Auth.headers()}),
   fetch(`${API}/users/friends`,{headers:Auth.headers()})
  ]);
  const convData=await convRes.json();const friendData=await friendRes.json();
  const convos=convData.conversations||[];const friends=friendData.friends||[];
  let totalUnread=0;let html='';
  if(!convos.length){html='<div class="empty"><div class="empty-icon">💬</div><p>No messages yet.</p></div>';}
  else{convos.forEach((c,i)=>{
   totalUnread+=c.unread||0;
   const isOnline=friends.find(f=>f.id===c.partner_id)?.is_online;
   const lastSeen=friends.find(f=>f.id===c.partner_id)?.last_seen;
   const lastSeenTxt=isOnline?'Active now':(lastSeen?`Last seen ${timeAgo(lastSeen)}`:'');
   html+=`<div class="convo-item ${c.unread?'unread':''}" style="animation-delay:${i*.04}s" onclick="openDM(${c.partner_id},'${esc(c.partner_name)}')">
    <div style="position:relative"><div class="convo-av av${avIdx(c.partner_id)}">${(c.partner_name||'?')[0].toUpperCase()}</div>${isOnline?'<div style="position:absolute;bottom:0;right:0;width:9px;height:9px;background:var(--green);border-radius:50%;border:2px solid var(--bg)"></div>':''}</div>
    <div class="convo-info"><div class="convo-name">${esc(c.partner_name)}</div><div class="convo-last">${esc(c.last_message||'')}</div>${lastSeenTxt?`<div class="convo-last-seen">${lastSeenTxt}</div>`:''}</div>
    ${c.unread?`<div class="convo-badge">${c.unread}</div>`:''}
   </div>`;
  });}
  el.innerHTML=html;
  const badge=document.getElementById('msg-badge');const mbadge=document.getElementById('mnav-msg-badge');
  if(badge){badge.style.display=totalUnread?'flex':'none';if(totalUnread)badge.textContent=totalUnread;}
  if(mbadge)mbadge.style.display=totalUnread?'block':'none';
 }catch{el.innerHTML='<div class="empty"><p>Could not load messages.</p></div>';}
 topBar.done();
}

async function openMessageRequests(){
 try{
  const res=await fetch(`${API}/messages/requests`,{headers:Auth.headers()});
  const data=await res.json();const requests=data.requests||[];
  if(!requests.length){showToast('No message requests');return}
  openModal(`<h3 class="modal-title">Message Requests</h3>
   <div style="display:flex;flex-direction:column;gap:8px;max-height:360px;overflow-y:auto;margin-top:.75rem">
    ${requests.map(r=>`<div style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--s2);border-radius:12px;border:1px solid var(--bd)">
     <div class="convo-av av${avIdx(r.partner_id)}" style="width:38px;height:38px;font-size:16px;flex-shrink:0">${(r.partner_name||'?')[0].toUpperCase()}</div>
     <div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:600;color:var(--t1)">${esc(r.partner_name)}</div><div style="font-size:12px;color:var(--t3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.last_message||'')}</div></div>
     <div style="display:flex;gap:6px;flex-shrink:0"><button class="notif-accept" onclick="acceptMsgRequest(${r.partner_id},'${esc(r.partner_name)}')">Accept</button><button class="notif-decline" onclick="declineMsgRequest(${r.partner_id})">Decline</button></div>
    </div>`).join('')}
   </div>`);
 }catch{showToast('Could not load requests')}
}

async function acceptMsgRequest(id,name){try{await fetch(`${API}/messages/requests/${id}/accept`,{method:'POST',headers:Auth.headers()});closeModal();openDM(id,name);}catch{showToast('Failed')}}

async function declineMsgRequest(id){try{await fetch(`${API}/messages/requests/${id}/decline`,{method:'POST',headers:Auth.headers()});closeModal();loadMessageRequestCount();}catch{showToast('Failed')}}

async function blockUser(userId,username){
 if(!confirm(`Block @${username}?`))return;
 try{const res=await fetch(`${API}/users/${userId}/block`,{method:'POST',headers:Auth.headers()});if(res.ok){showToast(`@${username} blocked`);closeDM();}}catch{showToast('Could not block')}
}

