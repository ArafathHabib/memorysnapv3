﻿// app.js — MemorySnap Final


// -- TOP DROPDOWN --
function toggleTopDropdown(){document.getElementById('top-dropdown-wrap')?.classList.toggle('open')}
document.addEventListener('click',e=>{const w=document.getElementById('top-dropdown-wrap');if(w&&!w.contains(e.target))w.classList.remove('open')});
// -- PUSH NOTIFICATIONS --
async function requestPushPermission(){if(!('Notification' in window))return;if(Notification.permission==='default')await Notification.requestPermission()}
function sendPushNotif(title,body){if(Notification.permission!=='granted')return;try{if('serviceWorker' in navigator&&navigator.serviceWorker.controller){navigator.serviceWorker.ready.then(reg=>reg.showNotification(title,{body,icon:'/icons/icon-192.png',badge:'/icons/icon-192.png',vibrate:[200,100,200]})).catch(()=>new Notification(title,{body,icon:'/icons/icon-192.png'}))}else{new Notification(title,{body,icon:'/icons/icon-192.png'})}}catch{}}
// -- AVATAR UPLOAD -- own profile only
function triggerAvatarUpload(){
 const me=Auth.getUser();
 if(!me||currentProfileUserId!==me.id)return;
 document.getElementById('avatar-file-input')?.click()
}
async function uploadAvatar(e){
 const f=e.target.files[0];if(!f)return;
 const comp=await compressImage(f,600,0.85);
 const fd=new FormData();fd.append('avatar',comp);
 topBar.start();
 try{
  const res=await fetch(`${API}/users/me/avatar`,{method:'POST',headers:{Authorization:`Bearer ${Auth.getToken()}`},body:fd});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  Auth.save(Auth.getToken(),{...Auth.getUser(),avatar_url:data.avatar_url});
  renderAvatarEl(document.getElementById('profile-av'),Auth.getUser());
  showToast('Profile picture updated! ✅');
 }catch(err){showToast(err.message||'Upload failed')}
 finally{topBar.done();e.target.value=''}
}
function renderAvatarEl(el,user){
 if(!el)return;
 if(user?.avatar_url){el.innerHTML=`<img src="${user.avatar_url}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" alt="avatar">`;el.style.backgroundImage='';}
 else{el.textContent=(user?.username||'?')[0].toUpperCase()}
}

// app.js — MemorySnap Final

// ── UTILS ──
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}
// -- PULL TO REFRESH --
let _ptStart=0,_ptDone=false;
document.addEventListener('touchstart',e=>{if(window.scrollY===0)_ptStart=e.touches[0].clientY},{passive:true});
document.addEventListener('touchmove',e=>{if(!_ptDone&&window.scrollY===0&&e.touches[0].clientY-_ptStart>80){_ptDone=true;topBar.start()}},{passive:true});
document.addEventListener('touchend',()=>{if(_ptDone){_ptDone=false;setTimeout(()=>window.location.reload(true),350)}});
function timeAgo(d){
  if(!d) return '';
  var ds = String(d).trim();
  if(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(ds)) ds = ds.replace(' ','T') + 'Z';
  else if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(ds)) ds += 'Z';
  var date = new Date(ds);
  if(isNaN(date.getTime())) return '';
  var s = Math.floor((Date.now() - date) / 1000);
  var clock = date.toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'});
  if(s < 5)    return 'just now';
  if(s < 60)   return s + 's ago';
  if(s < 3600) return Math.floor(s/60) + 'm ago \u00B7 ' + clock;
  if(s < 86400) return Math.floor(s/3600) + 'h ago \u00B7 ' + clock;
  if(s < 172800) return 'Yesterday \u00B7 ' + clock;
  if(s < 604800) { var day = date.toLocaleDateString('en-US',{weekday:'short'}); return day + ' \u00B7 ' + clock; }
  return date.toLocaleDateString('en-US',{month:'short',day:'numeric'}) + ' \u00B7 ' + clock;
}
function showToast(m){let t=document.querySelector('.toast');if(!t){t=document.createElement('div');t.className='toast';document.body.appendChild(t)}t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1200)}
const snapStore=new Map();
function storeSnap(s){if(s?.id)snapStore.set(s.id,s);return s}
function getSnap(id){return snapStore.get(parseInt(id))}
const GRAD=['sunset','ocean','coffee','forest','city','golden','pink','purple'];
function gradClass(id){return GRAD[(id||0)%GRAD.length]}
function avIdx(id){return((id||0)%6)+1}

// ── LOADING BAR ──
const topBar={
 start(){const p=document.getElementById('top-bar-progress');if(p){p.style.transition='none';p.style.width='0%';requestAnimationFrame(()=>{p.style.transition='width .4s ease';p.style.width='70%'})}},
 done(){const p=document.getElementById('top-bar-progress');if(p){p.style.width='100%';setTimeout(()=>{p.style.transition='opacity .3s';p.style.opacity='0';setTimeout(()=>{p.style.width='0%';p.style.opacity='1';p.style.transition=''},350)},300)}}
};

// ── THEME ──
function getTheme(){return document.documentElement.getAttribute('data-theme')||'dark'}
function setTheme(t){document.documentElement.setAttribute('data-theme',t);localStorage.setItem('ms_theme',t);const m=document.getElementById('theme-color-meta');if(m)m.content=t==='light'?'#F5F2EE':'#07080F'}
function toggleTheme(btn){const n=getTheme()==='dark'?'light':'dark';setTheme(n);if(btn)btn.classList.toggle('on',n==='dark')}
function initThemeToggle(){const btn=document.getElementById('dark-mode-toggle');if(btn)btn.classList.toggle('on',getTheme()==='dark')}

// ── LANGUAGE ──
const LANGS={'en':'English','bn':'বাংলা','ar':'العربية','hi':'हिंदी','fr':'Français','es':'Español'};
function setLanguage(code){localStorage.setItem('ms_lang',code);showToast(`Language: ${LANGS[code]||code}`)}
function initLang(){const c=localStorage.getItem('ms_lang')||'en';const s=document.getElementById('lang-select');if(s)s.value=c}

// ── NAVIGATION ──
function navigate(to){
 document.getElementById('auth-modal')?.classList.remove('open');
 const splash=document.getElementById('page-splash');const app=document.getElementById('page-app');
 if(to==='app'){
  if(!Auth.isLoggedIn()){showAuthModal('login');return}
  splash.classList.remove('active');splash.style.display='none';
  app.classList.add('active');app.style.display='block';
  initApp();
 } else {
  app.classList.remove('active');app.style.display='none';
  splash.style.display='';splash.classList.add('active');
 }
}
document.addEventListener('DOMContentLoaded',()=>{if(Auth.isLoggedIn())navigate('app')});

// ── TABS ──
const TAB_ACTIONS={
 home:loadHome,snap:()=>{},messages:()=>{
  // Reset DM state when switching to messages tab
  if(currentDMUser){currentDMUser=null;clearInterval(dmPollTimer)}
  const thread=document.getElementById('dm-thread');
  const list=document.getElementById('conversations-list');
  if(thread)thread.style.display='none';
  if(list)list.style.display='flex';
  loadConversationsEnhanced();
},
 discover:loadDiscover,leaderboard:loadLeaderboard,
 memories:loadCalendar,
 search:()=>setTimeout(()=>document.getElementById('search-input')?.focus(),100),
 profile:()=>loadProfile(),settings:initSettings
};
function switchTab(tab){
 document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
 document.querySelectorAll('.slink,.mnav').forEach(l=>l.classList.toggle('active',l.dataset.tab===tab));
 const el=document.getElementById('tab-'+tab);if(el)el.classList.add('active');
 if(TAB_ACTIONS[tab])TAB_ACTIONS[tab]();
}

// ── INIT ──
async function initApp(){
 setDateLabels();updateSidebarUser();loadNotifCount();initThemeToggle();initLang();
 switchTab('home');registerPW();requestPushPermission();requestCameraPermission();loadMiniLeaderboard();
 // Ping activity on login and every 2 minutes
 fetch(API+'/users/me/activity',{method:'POST',headers:Auth.headers()}).catch(()=>{});
 setInterval(()=>fetch(API+'/users/me/activity',{method:'POST',headers:Auth.headers()}).catch(()=>{}),120000);
 // Poll notifications every 30s
 setInterval(loadNotifCount,30000);
 // Poll message requests count
 loadMessageRequestCount();
 setInterval(loadMessageRequestCount,15000);
}
function setDateLabels(){
 const s=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
 ['home-date','snap-date'].forEach(id=>{const e=document.getElementById(id);if(e)e.textContent=s});
}
function updateSidebarUser(){
 const u=Auth.getUser();if(!u)return;
 const av=document.getElementById('sb-av');if(av){av.textContent=(u.username||'?')[0].toUpperCase();av.className=`sb-av av${avIdx(u.id)}`}
 const un=document.getElementById('sb-uname');if(un)un.textContent=u.username||'';
 const stored=JSON.parse(localStorage.getItem('ms_streak')||'{"current":0}');
 const sl=document.getElementById('streak-label');if(sl)sl.textContent=`${stored.current||0} day streak`;
}
let _lastNotifIds=new Set(JSON.parse(localStorage.getItem('ms_seen_notifs')||'[]'));
async function loadNotifCount(){
 try{
  const res=await fetch(`${API}/users/me/notifications`,{headers:Auth.headers()});
  const data=await res.json();
  const unread=(data.notifications||[]).filter(n=>!n.read);
  // Send device push for each new unseen notification
  unread.forEach(n=>{if(!_lastNotifIds.has(n.id)){_lastNotifIds.add(n.id);sendPushNotif('MemorySnap',`${n.actor_name||'Someone'} ${n.type==='like'?'liked your snap':n.type==='comment'?'commented on your snap':n.type==='friend_request'?'sent you a friend request':n.type==='friend_accepted'?'accepted your friend request':n.type==='direct_snap'?'sent you a snap':'sent you a notification'}`)}});
  localStorage.setItem('ms_seen_notifs',JSON.stringify([..._lastNotifIds].slice(-100)));
  const unreadCount=unread.length;
  ['notif-dot','tdrop-notif-badge'].forEach(id=>{
   const el=document.getElementById(id);if(el)el.style.display=unreadCount?'block':'none';
  });
 }catch{}}
async function loadMessageRequestCount(){
 try{
  const res=await fetch(`${API}/messages/requests`,{headers:Auth.headers()});
  const data=await res.json();
  const count=(data.requests||[]).length;
  const btn=document.getElementById('msg-request-btn');
  const cnt=document.getElementById('msg-request-count');
  if(btn){btn.style.display=count?'flex':'none'}
  if(cnt){cnt.textContent=count}
 }catch{}
}

// ── HOME ──
async function loadHome(){
 topBar.start();
 const el=document.getElementById('friends-list');
 el.innerHTML='<div class="loading"></div>';
 try{
  const [fRes,feedRes]=await Promise.all([
   fetch(`${API}/users/friends`,{headers:Auth.headers()}),
   fetch(`${API}/snaps/feed?page=1`,{headers:Auth.headers()})
  ]);
  const fData=await fRes.json();const feedData=await feedRes.json();
  const friends=fData.friends||[];const snaps=feedData.snaps||[];
  const today=new Date().toISOString().slice(0,10);
  const snapsByUser={};
  snaps.forEach(s=>{storeSnap(s);if(!snapsByUser[s.user_id])snapsByUser[s.user_id]=[];snapsByUser[s.user_id].push(s)});
  if(!friends.length){
   el.innerHTML=`<div class="empty"><div class="empty-icon">👥</div><p>No friends yet!<br>Find people to add.</p><button class="btn-primary" style="margin-top:1rem;min-width:auto;padding:11px 24px" onclick="switchTab('search')">Find Friends</button></div>`;
   topBar.done();return;
  }
  el.innerHTML='';
  el.innerHTML = friends.map((f,i)=>{
   const todaySnap=(snapsByUser[f.id]||[]).find(s=>s.snap_date===today&&!s.is_direct);
   return buildFriendRow(f,i,todaySnap);
  }).join("");
 }catch(e){el.innerHTML='<div class="empty"><p>Could not load friends.</p></div>';console.error(e)}
 topBar.done();
}

// ── MINI LEADERBOARD (mobile home page) ──
async function loadMiniLeaderboard(){
 try{
  const res=await fetch(`${API}/users/leaderboard?type=streak&scope=world`,{headers:Auth.headers()});
  const data=await res.json();const rows=(data.rows||[]).slice(0,3);
  const el=document.getElementById('mini-lb-rows');if(!el)return;
  if(!rows.length){el.innerHTML='<div style="font-size:12px;color:var(--t3);text-align:center;padding:8px">No rankings yet. Start snapping!</div>';return}
  const medals=['<i class="fa-solid fa-trophy" style="color:#FFD700"></i>','<i class="fa-solid fa-trophy" style="color:#C0C0C0"></i>','<i class="fa-solid fa-trophy" style="color:#CD7F32"></i>'];
  el.innerHTML=rows.map((r,i)=>`
   <div class="mini-lb-row" style="animation-delay:${i*.05}s" onclick="viewProfile('${esc(r.username)}')">
    <div class="mini-lb-rank">${medals[i]||i+1}</div>
    <div class="mini-lb-av av${avIdx(r.id)}">${esc((r.username||'?')[0].toUpperCase())}</div>
    <div class="mini-lb-name">${esc(r.username)}</div>
    <div class="mini-lb-score">${r.score||0}🔥</div>
   </div>`).join('');
 }catch{}
}

// ── DIRECT SNAP ──
let directSnapTargetId=null,directSnapFile=null;
function openDirectSnapModal(friendId,friendName){
 directSnapTargetId=friendId;directSnapFile=null;
 document.getElementById('dsnap-target-name').textContent=`@${friendName}`;
 document.getElementById('dsnap-caption').value='';
 document.getElementById('dsnap-idle').style.display='flex';
 document.getElementById('dsnap-preview').style.display='none';
 document.getElementById('dsnap-file').value='';
 document.getElementById('dsnap-gallery').value='';
 document.getElementById('direct-snap-modal').classList.add('open');
}
function closeDirectSnap(){
  const m=document.getElementById('direct-snap-modal');
  if(m){m.classList.remove('open');m.style.zIndex='';}
  directSnapTargetId=null;directSnapFile=null;
}
function handleDSnapFile(e){
 const f=e.target.files[0];if(!f)return;
 directSnapFile=f;
 const url=URL.createObjectURL(f);
 const img=document.getElementById('dsnap-img');img.src=url;
 document.getElementById('dsnap-idle').style.display='none';
 document.getElementById('dsnap-preview').style.display='block';
 e.target.value='';
}
function clearDSnap(){
 directSnapFile=null;
 document.getElementById('dsnap-idle').style.display='flex';
 document.getElementById('dsnap-preview').style.display='none';
}
async function sendDirectSnap(){
 if(!directSnapFile){showToast('Add a photo first 📸');return}
 if(!directSnapTargetId)return;
 const caption=document.getElementById('dsnap-caption').value.trim();
 const btn=document.getElementById('dsnap-send-btn');
 btn.disabled=true;btn.textContent='Sending…';topBar.start();
 try{
  const compressed=await compressImage(directSnapFile);
  const fd=new FormData();
  fd.append('photo',compressed);
  fd.append('caption',caption||'📸');
  fd.append('direct_to',directSnapTargetId);
  const res=await fetch(`${API}/snaps`,{method:'POST',headers:{'Authorization':`Bearer ${Auth.getToken()}`},body:fd});
  const data=await res.json();
  if(!res.ok)throw new Error(data.error||'Failed');
  showToast('Snap sent! 📸');
  closeDirectSnap();
 }catch(err){showToast(err.message||'Failed to send')}
 finally{
  btn.disabled=false;
  btn.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round"><polyline points="22 2 15 22 11 13 2 9 22 2"/></svg> Send Snap';
  topBar.done();
 }
}

// ── SNAP ──
let selectedFiles=[],selectedExpiry='never';
function selectExpiry(btn){document.querySelectorAll('.epill').forEach(p=>p.classList.remove('active'));btn.classList.add('active');selectedExpiry=btn.dataset.val}
function handleFileSelect(e){Array.from(e.target.files).forEach(f=>{if(f.type.startsWith('image/'))addPreview(f)});e.target.value=''}
function addPreview(file){
 selectedFiles.push(file);
 document.getElementById('camera-idle').style.display='none';
 document.getElementById('camera-previews').style.display='block';
 const container=document.getElementById('snap-previews');
 const wrap=document.createElement('div');wrap.className='preview-thumb-wrap';
 const fileIndex=selectedFiles.length-1;
 const img=document.createElement('img');
 const url=URL.createObjectURL(file);img.src=url;img.onload=()=>URL.revokeObjectURL(url);
 const rm=document.createElement('button');rm.className='preview-remove';rm.innerHTML='✕';
 rm.onclick=()=>{selectedFiles.splice(fileIndex,1);wrap.remove();if(!selectedFiles.length)clearSnapForm()};
 wrap.appendChild(img);wrap.appendChild(rm);container.appendChild(wrap);
}
function clearSnapForm(){snapMode='profile';setSnapMode('profile');stfSelectedFriends=new Set();
 selectedFiles=[];selectedExpiry='never';
 document.getElementById('snap-previews').innerHTML='';
 document.getElementById('camera-previews').style.display='none';
 document.getElementById('camera-idle').style.display='flex';
 document.getElementById('file-camera').value='';document.getElementById('file-gallery').value='';
 document.getElementById('caption-input').value='';
 document.querySelectorAll('.epill').forEach(p=>p.classList.toggle('active',p.dataset.val==='never'));
}
function compressImage(file,maxPx=1200,q=0.82){
 return new Promise(res=>{
  const img=new Image(),url=URL.createObjectURL(file);
  img.onload=()=>{
   URL.revokeObjectURL(url);
   let{width:w,height:h}=img;
   if(w<=maxPx&&h<=maxPx){res(file);return}
   const r=Math.min(maxPx/w,maxPx/h);w=Math.round(w*r);h=Math.round(h*r);
   const c=document.createElement('canvas');c.width=w;c.height=h;
   c.getContext('2d').drawImage(img,0,0,w,h);
   c.toBlob(b=>res(new File([b],file.name,{type:'image/jpeg'})),'image/jpeg',q);
  };img.src=url;
 });
}
async function postSnap(){
 if(!selectedFiles.length){showToast('Add at least one photo 📸');return}
 const caption=document.getElementById('caption-input').value.trim();
 // caption is optional
 // Send-to-friends mode
 if(snapMode==='friends'){if(!stfSelectedFriends.size){showToast('Select at least one friend');return};await postSnapToFriends();return;}
 const privacy=document.getElementById('snap-privacy')?.value||'friends';
 const btn=document.getElementById('post-snap-btn');
 btn.disabled=true;btn.textContent='Posting…';topBar.start();
 try{
  const compressed=await Promise.all(selectedFiles.map(f=>compressImage(f)));
  const fd=new FormData();
  compressed.forEach(f=>fd.append('photo',f));
  fd.append('caption',caption);fd.append('privacy',privacy);fd.append('expiry',selectedExpiry);
  const res=await fetch(`${API}/snaps`,{method:'POST',headers:{'Authorization':`Bearer ${Auth.getToken()}`},body:fd});
  const data=await res.json();
  if(!res.ok)throw new Error(data.error||'Upload failed');
  if(data.streak){localStorage.setItem('ms_streak',JSON.stringify(data.streak));updateSidebarUser();showToast(`Snap posted! 🔥${data.streak.current} day streak!`)}
  else showToast('Snap posted! ✅');
  clearSnapForm();setTimeout(()=>switchTab('home'),1200);
 }catch(err){showToast(err.message||'Upload failed')}
 finally{
  btn.disabled=false;
  btn.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="22 2 15 22 11 13 2 9 22 2"/></svg> Post Snap';
  topBar.done();
 }
}

// ── SEND INDIVIDUAL ──
let pendingSendFriends=new Set();
async function openSendIndividual(){
 if(!selectedFiles.length){showToast('Add photos first');return}
 pendingSendFriends=new Set();
 const modal=document.getElementById('send-individual-modal');
 const list=document.getElementById('send-friend-list');
 list.innerHTML='<div class="loading"></div>';modal.classList.add('open'); modal.style.zIndex='1050';
 try{
  const res=await fetch(`${API}/users/friends`,{headers:Auth.headers()});
  const data=await res.json();const friends=data.friends||[];
  if(!friends.length){list.innerHTML='<div class="empty"><p>No friends yet.</p></div>';return}
  list.innerHTML=friends.map(f=>`
   <div class="send-friend-item" data-id="${f.id}" onclick="toggleSendFriend(this,${f.id})">
    <div class="send-friend-check">✓</div>
    <div class="send-friend-av av${avIdx(f.id)}">${esc((f.username||'?')[0].toUpperCase())}</div>
    <div class="send-friend-name">${esc(f.username)}</div>
   </div>`).join('');
 }catch{list.innerHTML='<div class="empty"><p>Could not load friends.</p></div>'}
}
function toggleSendFriend(el,id){el.classList.toggle('selected');if(el.classList.contains('selected'))pendingSendFriends.add(id);else pendingSendFriends.delete(id)}
function closeSendIndividual(){document.getElementById('send-individual-modal').classList.remove('open');pendingSendFriends=new Set()}
async function confirmSendIndividual(){
 if(!pendingSendFriends.size){showToast('Select at least one friend');return}
 const caption=document.getElementById('caption-input').value.trim();
 if(!caption){showToast('Add a caption ✏️');return}
 topBar.start();
 try{
  const compressed=await Promise.all(selectedFiles.map(f=>compressImage(f)));
  for(const friendId of pendingSendFriends){
   const fd=new FormData();
   compressed.forEach(f=>fd.append('photo',f));
   fd.append('caption',caption);
   fd.append('direct_to',friendId);
   await fetch(`${API}/snaps`,{method:'POST',headers:{'Authorization':`Bearer ${Auth.getToken()}`},body:fd});
  }
  showToast(`Sent to ${pendingSendFriends.size} friend${pendingSendFriends.size>1?'s':''}! 📸`);
  closeSendIndividual();clearSnapForm();setTimeout(()=>switchTab('home'),1200);
 }catch(err){showToast(err.message||'Failed')}
 finally{topBar.done()}
}

// ── DISCOVER ──
let discoverAllSnaps=[],discoverAllAccounts=[],activeDiscTag='';
async function loadDiscover(){
 topBar.start();
 const grid=document.getElementById('discover-grid');
 grid.innerHTML='<div class="loading"></div>';
 try{
  const res=await fetch(`${API}/snaps/discover`,{headers:Auth.headers()});
  const data=await res.json();
  discoverAllSnaps=data.snaps||[];
  discoverAllAccounts=data.accounts||[];
  renderDiscoverGrid(discoverAllSnaps);
  renderDiscoverAccounts(discoverAllAccounts);
  const near=document.getElementById('discover-near');
  if(near)near.innerHTML=discoverAllSnaps.slice(0,8).map(s=>`
   <div class="near-item" onclick="openLightboxById(${s.id})">
    <div class="near-thumb">${s.image_url?`<img src="${esc(s.image_url)}" style="width:100%;height:100%;object-fit:cover">`:`<div class="img-${gradClass(s.id)}" style="width:100%;height:100%"></div>`}</div>
    <div class="near-info"><div class="near-name">${esc(s.username)} · nearby</div><div class="near-loc">${esc((s.caption||'').slice(0,40))} · ${timeAgo(s.created_at)}</div></div>
   </div>`).join('');
 }catch{grid.innerHTML='<div class="empty"><div class="empty-icon">📷</div><p>No snaps to discover yet.</p></div>'}
 topBar.done();
}
function renderDiscoverGrid(snaps){
 const grid=document.getElementById('discover-grid');
 const filtered=activeDiscTag?snaps.filter(s=>(s.mood||'').toLowerCase().includes(activeDiscTag)):snaps;
 if(!filtered.length){grid.innerHTML='<div class="empty"><p>No snaps for this filter yet.</p></div>';return}
 grid.innerHTML=filtered.map((s,i)=>{
  storeSnap(s);
  const img=s.image_url?`<img src="${esc(s.image_url)}" style="width:100%;height:100%;object-fit:cover" loading="lazy">`:`<div class="img-${gradClass(s.id)}" style="width:100%;height:100%"></div>`;
  return`<div class="disc-item" style="animation-delay:${i*.03}s" onclick="openLightboxById(${s.id})">
   <div style="width:100%;height:100%;position:relative">${img}</div>
   <div class="disc-hover"><div class="disc-name">${esc(s.username)}</div><div class="disc-streak">🔥${s.streak||0}d</div></div>
  </div>`;
 }).join('');
}
function renderDiscoverAccounts(accounts){
 const el=document.getElementById('discover-accounts');if(!el)return;
 if(!accounts.length){el.innerHTML='<div class="empty"><p>No new accounts to discover.</p></div>';return}
 el.innerHTML=accounts.map((u,i)=>`
  <div class="disc-acc-item" style="animation-delay:${i*.03}s" onclick="viewProfile('${esc(u.username)}')">
   <div class="disc-acc-av av${avIdx(u.id)}">${esc((u.username||'?')[0].toUpperCase())}</div>
   <div class="disc-acc-info">
    <div class="disc-acc-name">${esc(u.username)} <span style="font-size:11px;color:var(--t3);font-weight:400">🔥${u.streak||0}d</span></div>
    <div class="disc-acc-bio">${esc(u.bio||'No bio yet')} · ${u.followers||0} followers</div>
   </div>
   <button class="add-friend-btn" onclick="event.stopPropagation();toggleFollowById(this,${u.id})">Add</button>
  </div>`).join('');
}
function filterByTag(tag,btn){
 activeDiscTag=tag.toLowerCase();
 document.querySelectorAll('.disc-tag').forEach(t=>t.classList.remove('active'));
 btn.classList.add('active');
 renderDiscoverGrid(discoverAllSnaps);
}
function switchDiscTab(mode,btn){
 document.querySelectorAll('.disc-tab').forEach(t=>t.classList.remove('active'));
 btn.classList.add('active');

 document.getElementById('discover-grid').style.display=mode==='grid'?'grid':'none';
 document.getElementById('discover-accounts').style.display=mode==='accounts'?'flex':'none';
 document.getElementById('discover-near').style.display=mode==='near'?'flex':'none';
 
 if(mode==='accounts')document.getElementById('discover-accounts').style.flexDirection='column';
}

// ── LEADERBOARD ──
let lbScope='friends',lbType='streak';
async function loadLeaderboard(){
 topBar.start();
 const el=document.getElementById('lb-list');
 el.innerHTML='<div class="loading"></div>';
 try{
  const res=await fetch(`${API}/users/leaderboard?type=${lbType}&scope=${lbScope}`,{headers:Auth.headers()});
  const data=await res.json();const rows=data.rows||[];const me=Auth.getUser();
  if(!rows.length){el.innerHTML='<div class="empty"><p>No data yet. Start snapping! 📸</p></div>';topBar.done();return}
  const medals=['<i class="fa-solid fa-trophy" style="color:#FFD700"></i>','<i class="fa-solid fa-trophy" style="color:#C0C0C0"></i>','<i class="fa-solid fa-trophy" style="color:#CD7F32"></i>'];
  el.innerHTML=rows.map((r,i)=>{
   const isMe=me&&r.id===me.id;
   return`<div class="lb-row ${isMe?'me':''}" style="animation-delay:${i*.04}s;cursor:pointer" onclick="viewProfile('${esc(r.username)}')">
    ${i<3?`<div class="lb-rank">${medals[i]}</div>`:`<div class="lb-rank-num">${i+1}</div>`}
    <div class="lb-av av${avIdx(r.id)}">${esc((r.username||'?')[0].toUpperCase())}</div>
    <div class="lb-info">
     <div class="lb-name">${esc(r.username)}${isMe?' <span style="font-size:10px;opacity:.6">(you)</span>':''}</div>
     <div class="lb-unit">${esc(r.unit||'')}</div>
    </div>
    <div class="lb-score">${r.score||0}${lbType==='streak'?'🔥':''}</div>
   </div>`;
  }).join('');
 }catch{el.innerHTML='<div class="empty"><p>Could not load leaderboard.</p></div>'}
 topBar.done();
}
function switchLbScope(scope,btn){lbScope=scope;document.querySelectorAll('.lb-scope-tab').forEach(b=>b.classList.remove('active'));btn.classList.add('active');loadLeaderboard()}
function switchLbType(type,btn){lbType=type;document.querySelectorAll('.lb-type-btn').forEach(b=>b.classList.remove('active'));btn.classList.add('active');loadLeaderboard()}

// ── CALENDAR ──
let calYear=new Date().getFullYear(),calMonth=new Date().getMonth()+1;
async function loadCalendar(){
 topBar.start();
 document.getElementById('cal-month-label').textContent=new Date(calYear,calMonth-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'});
 try{
  const res=await fetch(`${API}/snaps/my-calendar?year=${calYear}&month=${calMonth}`,{headers:Auth.headers()});
  const data=await res.json();renderCal(data.snaps||[]);renderMosaic(data.snaps||[]);
 }catch{renderCal([])}
 topBar.done();
}
function changeMonth(d){calMonth+=d;if(calMonth>12){calMonth=1;calYear++}if(calMonth<1){calMonth=12;calYear--}loadCalendar()}
function renderCal(snaps){
 const grid=document.getElementById('cal-grid');
 const map={};snaps.forEach(s=>{map[s.snap_date]=s;storeSnap(s)});
 const first=new Date(calYear,calMonth-1,1).getDay();
 const days=new Date(calYear,calMonth,0).getDate();
 const today=new Date().toISOString().slice(0,10);
 let h='';
 for(let i=0;i<first;i++)h+='<div class="cday empty"></div>';
 for(let d=1;d<=days;d++){
  const ds=`${calYear}-${String(calMonth).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  const s=map[ds];const future=ds>today;const isToday=ds===today;
  const cls='cday'+(future?' future':s?' has-snap':' no-snap')+(isToday?' today':'');
  const bg=s?.image_url?`style="background-image:url('${esc(s.image_url)}');background-size:cover;background-position:center"`:s?`style="background:linear-gradient(135deg,var(--acc),var(--acc2))"`:''
  const oc=s?`onclick="openLightboxById(${s.id})"`:''
  h+=`<div class="${cls}" ${bg} ${oc}><span class="cday-n">${d}</span></div>`;
 }
 grid.innerHTML=h;
}
function renderMosaic(snaps){
 const el=document.getElementById('memory-mosaic');if(!el)return;
 if(!snaps.length){el.innerHTML='<div class="empty" style="grid-column:1/-1"><p>No memories this month yet.</p></div>';return}
 el.innerHTML=snaps.slice().reverse().map(s=>{
  storeSnap(s);
  const img=s.image_url?`<img src="${esc(s.image_url)}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0" loading="lazy">`:`<div class="img-${gradClass(s.id)}" style="width:100%;height:100%;position:absolute;inset:0"></div>`;
  return`<div class="mosaic-item" onclick="openLightboxById(${s.id})">${img}<div class="mosaic-date">${s.snap_date?.slice(5)||''}</div></div>`;
 }).join('');
}

// ── PROFILE ──
let currentProfileUserId=null;
async function loadProfile(username){
 topBar.start();
 const u=username?{username}:Auth.getUser();if(!u){topBar.done();return}
 try{
  const res=await fetch(`${API}/users/${u.username}`,{headers:Auth.headers()});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  renderProfile(data);
  const me=Auth.getUser();
  if(data.user?.id!==me?.id){
   fetch(`${API}/users/${data.user.id}/view`,{method:'POST',headers:Auth.headers()}).catch(()=>{});
  }
 }catch(e){showToast('Could not load profile');console.error(e)}
 topBar.done();
}
function viewProfile(un){
 document.querySelectorAll('.overlay.open').forEach(o=>o.classList.remove('open'));
 document.body.style.overflow='';
 switchTab('profile');
 loadProfile(un);
}
function renderProfile(data){
 const{user,streak,snapCount,followers,isFollowing,canView,snaps,loveCount,viewCount,iLoved,followStatus}=data;
 const me=Auth.getUser();const isMe=me&&me.id===user.id;
 currentProfileUserId=user.id;
 const ai=avIdx(user.id);
 const av=document.getElementById('profile-av');
 renderAvatarEl(av,user);av.className=`profile-av av${ai}`;
 document.getElementById('profile-name').textContent=user.username;
 {
  const handleEl=document.getElementById('profile-handle');
  const onlineSuffix=data.is_online
    ?'<span class="profile-online-badge">&#9679; Active</span>'
    :(data.user&&data.user.last_seen?'<span class="profile-lastseen">Last seen '+timeAgo(data.user.last_seen)+'</span>':'');
  if(handleEl)handleEl.innerHTML='@'+esc(user.username)+' '+onlineSuffix;
}
 document.getElementById('profile-streak-badge').textContent=`🔥${streak?.current||0}`;
 document.getElementById('stat-snaps').textContent=snapCount||0;
 document.getElementById('stat-friends').textContent=followers||0;
 document.getElementById('stat-streak').textContent=`${streak?.current||0}🔥`;
 // Note banner
 const noteBanner=document.getElementById('profile-bio-banner');
 const noteText=document.getElementById('profile-bio-text');
 if(user.profile_note&&noteBanner&&noteText){
  noteText.textContent=user.profile_note;noteBanner.style.display='block';
 } else if(noteBanner){noteBanner.style.display='none'}
 // Love button
 const loveBtn=document.getElementById('profile-love-btn');
 document.getElementById('profile-love-count').textContent=loveCount||0;
 if(isMe){loveBtn.style.display='none'}
 else{loveBtn.style.display='flex';loveBtn.classList.toggle('loved',!!iLoved)}
 document.getElementById('profile-view-count').textContent=viewCount||0;
 // Actions
 const acts=document.getElementById('profile-acts');
 if(isMe){
  acts.innerHTML=`<button class="btn-ghost-sm" onclick="triggerAvatarUpload()">Add Profile Picture</button>`;
 } else {
  let btnTxt='Add Friend',btnCls='btn-primary';
  if(followStatus==='pending'){btnTxt='Requested';btnCls='btn-outline'}
  else if(followStatus==='accepted'&&isFollowing){btnTxt='Friends';btnCls='btn-friends'}
  acts.innerHTML=`
   <button class="${btnCls}" style="width:auto;padding:9px 20px;font-size:13px;min-width:auto" data-uid="${user.id}" onclick="toggleFollow(this)">${btnTxt}</button>
   <button class="btn-ghost-sm" onclick="openDM(${user.id},'${esc(user.username)}')">Message</button>`;
 }
 // Grid
 const grid=document.getElementById('profile-grid');
 if(!canView){
  grid.innerHTML=`<div class="empty" style="grid-column:1/-1"><div class="empty-icon">🔒</div><p>This profile is private.</p></div>`;
  return;
 }
 if(!snaps?.length){grid.innerHTML='<div class="empty" style="grid-column:1/-1"><p>No snaps yet.</p></div>';return}
 grid.innerHTML=snaps.map((s,i)=>{
  storeSnap(s);
  const img=s.image_url
   ?`<img src="${esc(s.image_url)}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0" loading="lazy">`
   :`<div class="img-${gradClass(s.id)}" style="width:100%;height:100%;position:absolute;inset:0"></div>`;
  const del=isMe?`<button class="pgrid-delete" onclick="event.stopPropagation();deleteSnap(${s.id},this)">🗑</button>`:'';
  return`<div class="pgrid-item" style="animation-delay:${i*.03}s;position:relative" onclick="openLightboxById(${s.id})">${img}<div class="pgrid-date">${s.snap_date?.slice(5)||''}</div>${del}</div>`;
 }).join('');
}
async function toggleProfileLove(){
 if(!currentProfileUserId)return;
 try{
  const res=await fetch(`${API}/users/${currentProfileUserId}/love`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  const btn=document.getElementById('profile-love-btn');
  btn.classList.toggle('loved',data.loved);
  document.getElementById('profile-love-count').textContent=data.love_count;
  showToast(data.loved?'Loved! ❤️':'Love removed');
 }catch(e){showToast(e.message||'Could not react')}
}
function setGridView(btn,mode){
 document.querySelectorAll('.grid-toggle').forEach(b=>b.classList.remove('active'));btn.classList.add('active');
 const g=document.getElementById('profile-grid');
 g.style.gridTemplateColumns=mode==='list'?'1fr':'repeat(3,1fr)';
 g.querySelectorAll('.pgrid-item').forEach(el=>el.style.aspectRatio=mode==='list'?'16/7':'1');
}
async function toggleFollow(btn){
 const uid=btn.dataset.uid;
 try{
  const res=await fetch(`${API}/users/${uid}/follow`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();
  if(!data.following&&data.status==='pending'){
   btn.textContent='Requested';btn.className='btn-outline';
   btn.style.cssText='width:auto;padding:9px 20px;font-size:13px;min-width:auto';
   showToast('Friend request sent! 🤝');
  } else if(!data.following&&!data.status){
   btn.textContent='Add Friend';btn.className='btn-primary';
   btn.style.cssText='width:auto;padding:9px 20px;font-size:13px;min-width:auto';
   showToast('Unfollowed');
  }
 }catch{showToast('Could not update')}
}
async function deleteSnap(snapId,btn){
 if(!confirm('Delete this snap?'))return;
 try{
  const res=await fetch(`${API}/snaps/${snapId}`,{method:'DELETE',headers:Auth.headers()});
  if(!res.ok){const d=await res.json();throw new Error(d.error)}
  btn.closest('.pgrid-item')?.remove();showToast('Snap deleted');
 }catch(err){showToast(err.message||'Could not delete')}
}

// ── ADD SNAP TO PROFILE ──
async function addSnapToProfile(){
 const snapId=document.getElementById('lb-like-btn').dataset.snap;
 if(!snapId)return;
 const btn=document.getElementById('lb-add-profile-btn');
 btn.disabled=true;btn.textContent='Adding…';
 try{
  const res=await fetch(`${API}/snaps/${snapId}/add-to-profile`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  showToast('Added to profile! ✅');
  document.getElementById('lb-add-profile-row').style.display='none';
 }catch(err){showToast(err.message||'Failed')}
 finally{btn.disabled=false;btn.textContent='＋ Add to Profile'}
}
function openSnapProfile(){
 const snap=getSnap(parseInt(document.getElementById('lb-like-btn').dataset.snap));
 if(snap?.username)viewProfile(snap.username);
}

// ── SETTINGS ──
function initSettings(){
 const u=Auth.getUser();if(!u)return;
 const iLbl=document.getElementById('identity-val-label');
 if(iLbl)iLbl.textContent=(u.full_name||u.username||'\u2014')+' \u00B7 @'+(u.username||'');
 const pLbl=document.getElementById('privacy-val-label');
 if(pLbl)pLbl.textContent={public:'Public',friends:'Friends only',private:'Private'}[u.profile_lock||'public']||'Public';
 const noteEl=document.getElementById('profile-note-input');
 if(noteEl)noteEl.value=u.profile_note||'';
}
function openEditProfile(){
 const u=Auth.getUser();const bio=u?.bio||'';
 openModal(`<h3 class="modal-title">Edit Profile</h3>
  <label style="font-size:12px;color:var(--t3);display:block;margin-bottom:4px">Bio</label>
  <textarea id="bio-inp" class="field" placeholder="Write a bio…" style="min-height:80px;resize:vertical">${esc(bio)}</textarea>
  <button class="btn-primary full" style="margin-top:.875rem" onclick="saveProfile()">Save</button>`);
}
function openPrivacySettings(){
 const u=Auth.getUser();
 const lock=u?.profile_lock||'public';
 openModal(`<h3 class="modal-title">Profile Privacy</h3>
  <p class="modal-sub">Who can see your profile and snaps?</p>
  <div class="privacy-opts">
   <label class="privacy-opt"><input type="radio" name="lock" value="public" ${lock==='public'?'checked':''}> 🌍 Public — everyone can see</label>
   <label class="privacy-opt"><input type="radio" name="lock" value="friends" ${lock==='friends'?'checked':''}> 👥 Friends only — mutual friends</label>
   <label class="privacy-opt"><input type="radio" name="lock" value="private" ${lock==='private'?'checked':''}> 🔒 Private — only you</label>
  </div>
  <button class="btn-primary full" style="margin-top:1rem" onclick="savePrivacy()">Save Privacy</button>`);
}
async function saveProfile(){
 const bio=document.getElementById('bio-inp').value.trim();
 try{
  const res=await fetch(`${API}/users/me/profile`,{method:'PATCH',headers:Auth.headers(),body:JSON.stringify({bio})});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  Auth.save(Auth.getToken(),{...Auth.getUser(),...data.user});
  closeModal();loadProfile();showToast('Profile updated! ✅');
 }catch(err){showToast(err.message)}
}
async function savePrivacy(){
 const lock=document.querySelector('input[name="lock"]:checked')?.value||'public';
 try{
  const res=await fetch(`${API}/users/me/profile`,{method:'PATCH',headers:Auth.headers(),body:JSON.stringify({profile_lock:lock})});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  Auth.save(Auth.getToken(),{...Auth.getUser(),...data.user});
  closeModal();
  const lbl=document.getElementById('privacy-val-label');
  if(lbl)lbl.textContent={public:'Public',friends:'Friends only',private:'Private'}[lock]||lock;
  showToast('Privacy updated! ✅');
 }catch(err){showToast(err.message)}
}
async function saveProfileNote(){
 const note=document.getElementById('profile-note-input').value.trim().slice(0,120);
 try{
  const res=await fetch(`${API}/users/me/profile`,{method:'PATCH',headers:Auth.headers(),body:JSON.stringify({profile_note:note})});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  Auth.save(Auth.getToken(),{...Auth.getUser(),...data.user});
  showToast('Bio saved! ✅');
 }catch(err){showToast(err.message)}
}

// ── MODAL ──
function openModal(html){
 closeModal();
 const wrap=document.createElement('div');wrap.className='overlay';wrap.id='gen-modal';
 wrap.onclick=e=>{if(e.target===wrap)closeModal()};
 const card=document.createElement('div');card.className='modal-card';card.style.maxWidth='400px';
 card.onclick=e=>e.stopPropagation();
 card.innerHTML=html;wrap.appendChild(card);document.body.appendChild(wrap);
 requestAnimationFrame(()=>wrap.classList.add('open'));
}
function closeModal(){document.querySelectorAll('#gen-modal').forEach(el=>el.remove())}

// ── SEARCH ──
let searchTimer;
function onSearchInput(e){
 clearTimeout(searchTimer);const q=e.target.value.trim();
 if(!q){document.getElementById('search-results').innerHTML='';return}
 searchTimer=setTimeout(()=>doSearch(q),350);
}
async function doSearch(q){
 const el=document.getElementById('search-results');el.innerHTML='<div class="loading"></div>';
 try{
  const res=await fetch(`${API}/users/search?q=${encodeURIComponent(q)}`,{headers:Auth.headers()});
  const data=await res.json();
  if(!data.users?.length){el.innerHTML='<div class="empty"><p>No users found.</p></div>';return}
  el.innerHTML=data.users.map((u,i)=>{
   let btnTxt='Add',btnCls='add-friend-btn';
   if(u.follow_status==='pending'){btnTxt='Requested';btnCls='add-friend-btn pending'}
   else if(u.follow_status==='accepted'){btnTxt='✓ Friends';btnCls='add-friend-btn added'}
   return`<div class="search-item" style="animation-delay:${i*.04}s" onclick="viewProfile('${esc(u.username)}')">
    <div class="search-av av${avIdx(u.id)}">${esc((u.username||'?')[0].toUpperCase())}</div>
    <div class="search-info">
     <div class="search-name">${esc(u.username)}</div>
     <div class="search-bio">${esc(u.bio||'No bio')} · 🔥${u.streak||0}d</div>
    </div>
    <button class="${btnCls}" onclick="event.stopPropagation();toggleFollowById(this,${u.id})">${btnTxt}</button>
   </div>`;
  }).join('');
 }catch{el.innerHTML='<div class="empty"><p>Search failed.</p></div>'}
}
async function toggleFollowById(btn,uid){
 try{
  const res=await fetch(`${API}/users/${uid}/follow`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();
  if(data.status==='pending'){btn.textContent='Requested';btn.className='add-friend-btn pending';showToast('Friend request sent! 🤝')}
  else if(!data.following){btn.textContent='Add';btn.className='add-friend-btn';showToast('Unfollowed')}
 }catch{showToast('Could not update')}
}

// ── MESSAGES ──
let currentDMUser=null,dmPollTimer=null;

async function loadConversations(){
 topBar.start();
 const el=document.getElementById('conversations-list');
 el.innerHTML='<div class="loading"></div>';
 el.style.display='flex';
 try{
  const res=await fetch(`${API}/messages/conversations`,{headers:Auth.headers()});
  const data=await res.json();const convos=data.conversations||[];
  let totalUnread=0;
  if(!convos.length){
   el.innerHTML='<div class="empty"><div class="empty-icon">💬</div><p>No messages yet.<br>Chat with a friend!</p></div>';
  } else {
   el.innerHTML=convos.map((c,i)=>{
    totalUnread+=c.unread||0;
    return`<div class="convo-item ${c.unread?'unread':''}" style="animation-delay:${i*.04}s" onclick="openDM(${c.partner_id},'${esc(c.partner_name)}')">
     <div class="convo-av av${avIdx(c.partner_id)}">${esc((c.partner_name||'?')[0].toUpperCase())}</div>
     <div class="convo-info">
      <div class="convo-name">${esc(c.partner_name)}</div>
      <div class="convo-last">${esc(c.last_message||'')}</div>
     </div>
     ${c.unread?`<div class="convo-badge">${c.unread}</div>`:''}
    </div>`;
   }).join('');
  }
  const badge=document.getElementById('msg-badge');const mbadge=document.getElementById('mnav-msg-badge');
  if(badge){badge.style.display=totalUnread?'flex':'none';if(totalUnread)badge.textContent=totalUnread}
  if(mbadge)mbadge.style.display=totalUnread?'block':'none';
 }catch{el.innerHTML='<div class="empty"><p>Could not load messages.</p></div>'}
 topBar.done();
}

async function openDM(userId,username){
 switchTab('messages');
 currentDMUser={id:userId,username};
 document.getElementById('conversations-list').style.display='none';
 const thread=document.getElementById('dm-thread');thread.style.display='flex';
 document.getElementById('dm-partner-name').textContent=username;
 const av=document.getElementById('dm-head-av');
 av.textContent=(username||'?')[0].toUpperCase();av.className=`dm-head-av av${avIdx(userId)}`;
 // Load partner note
 loadPartnerNote(userId);
 await loadDMThread(userId);
 clearInterval(dmPollTimer);
  dmPollTimer=setInterval(()=>{if(currentDMUser)loadDMThread(currentDMUser.id,true)},8000);
  // Add block button to DM head
  const dmHead=document.querySelector('.dm-head');
  const existingBlock=dmHead?.querySelector('.block-btn');
  if(dmHead&&!existingBlock){
    const blockBtn=document.createElement('button');
    blockBtn.className='block-btn';blockBtn.title='Block user';
    blockBtn.textContent='Block';
    blockBtn.style.cssText='margin-left:auto;padding:6px 10px;font-size:12px';
    blockBtn.onclick=()=>blockUser(userId,username);
    dmHead.appendChild(blockBtn);
  } else if(existingBlock){
    existingBlock.onclick=()=>blockUser(userId,username);
  }
}
async function loadPartnerNote(userId){
 try{
  const res=await fetch(`${API}/users/${userId}`,{headers:Auth.headers()});
  const data=await res.json();
  const note=data.user?.profile_note||'';
  const el=document.getElementById('dm-partner-note');if(!el)return;
  if(note){
   el.style.display='block';
   el.innerHTML=`<div class="note-banner"><div class="note-label">${esc(data.user.username)}'s bio</div><div class="note-text">${esc(note)}</div></div>`;
  } else el.style.display='none';
 }catch{}
}
function openDMProfile(){
  if(!currentDMUser?.username)return;
  const savedUser=Object.assign({},currentDMUser);
  viewProfile(currentDMUser.username);
  // After profile loads, the back to DM should work — we save so ESC/back can restore
  window._prevDMUser=savedUser;
}
function closeDM(){
  currentDMUser=null; clearInterval(dmPollTimer);
  window._prevDMUser=null;
  const thread=document.getElementById('dm-thread');
  const list=document.getElementById('conversations-list');
  if(thread)thread.style.display='none';
  if(list){list.style.display='flex'}
  loadConversationsEnhanced();
}
async function loadDMThread(userId,silent=false){
 const el=document.getElementById('dm-messages');
 if(!silent)el.innerHTML='<div class="loading"></div>';
 try{
  const res=await fetch(`${API}/messages/${userId}`,{headers:Auth.headers()});
  const data=await res.json();const me=Auth.getUser();
  const atBottom=el.scrollHeight-el.scrollTop-el.clientHeight<80;
  el.innerHTML=data.messages?.length
   ? data.messages.map(m=>{
     const isMe=String(m.sender_id)===String(me.id);
     if(m.type==='note')return`<div style="text-align:center;padding:6px 0"><span style="font-size:12px;color:var(--t3);background:var(--s3);border-radius:20px;padding:4px 12px">📝 ${esc(m.text)}</span></div>`;
     return`<div class="dm-msg ${isMe?'mine':'theirs'}">
      <div class="dm-bubble">${esc(m.text)}</div>
      <div class="dm-time">${timeAgo(m.created_at)}</div>
     </div>`;
    }).join('')
   : '<div style="text-align:center;color:var(--t3);padding:2rem;font-size:14px">Start the conversation! 👋</div>';
  if(!silent||atBottom)el.scrollTop=el.scrollHeight;
 }catch{}
}
async function sendDM(){
 if(!currentDMUser)return;
 const inp=document.getElementById('dm-input');
 const text=inp.value.trim();if(!text)return;
 inp.value='';
 const el=document.getElementById('dm-messages');
 el.insertAdjacentHTML('beforeend',`<div class="dm-msg mine"><div class="dm-bubble">${esc(text)}</div><div class="dm-time">just now</div></div>`);
 el.scrollTop=el.scrollHeight;
 try{
  const res=await fetch(`${API}/messages/${currentDMUser.id}`,{method:'POST',headers:Auth.headers(),body:JSON.stringify({text})});
  const data=await res.json();
  if(data.is_request){
   showToast('Message sent as a request (not friends yet)');
  }
 }catch{showToast('Could not send')}
}
function dmKeydown(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendDM()}}

// ── MESSAGE REQUESTS ──
async function openMessageRequests(){
 try{
  const res=await fetch(`${API}/messages/requests`,{headers:Auth.headers()});
  const data=await res.json();const requests=data.requests||[];
  if(!requests.length){showToast('No message requests');return}
  openModal(`<h3 class="modal-title">Message Requests</h3>
   <p class="modal-sub">From people who aren't your friends yet.</p>
   <div style="display:flex;flex-direction:column;gap:8px;max-height:360px;overflow-y:auto">
    ${requests.map(r=>`
     <div style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--s2);border-radius:12px;border:1px solid var(--bd)">
      <div class="convo-av av${avIdx(r.partner_id)}" style="width:38px;height:38px;font-size:16px;flex-shrink:0">${esc((r.partner_name||'?')[0].toUpperCase())}</div>
      <div style="flex:1;min-width:0">
       <div style="font-size:14px;font-weight:600;color:var(--t1)">${esc(r.partner_name)}</div>
       <div style="font-size:12px;color:var(--t3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.last_message||'')}</div>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0">
       <button class="notif-accept" onclick="acceptMsgRequest(${r.partner_id},'${esc(r.partner_name)}',this.closest('.overlay'))">Accept</button>
       <button class="notif-decline" onclick="declineMsgRequest(${r.partner_id},this.closest('[style]'))">Decline</button>
      </div>
     </div>`).join('')}
   </div>`);
 }catch{showToast('Could not load requests')}
}
async function acceptMsgRequest(senderId,senderName,modal){
 try{
  await fetch(`${API}/messages/requests/${senderId}/accept`,{method:'POST',headers:Auth.headers()});
  closeModal();openDM(senderId,senderName);showToast('Request accepted!');
 }catch{showToast('Failed')}
}
async function declineMsgRequest(senderId,rowEl){
 try{
  await fetch(`${API}/messages/requests/${senderId}/decline`,{method:'POST',headers:Auth.headers()});
  rowEl?.remove();loadMessageRequestCount();showToast('Request declined');
 }catch{showToast('Failed')}
}

// ── SNAP THREAD ──
async function openSnapThread(friendId,friendName){
 const modal=document.getElementById('snap-thread-modal');
 document.getElementById('st-title').textContent=`📸 ${friendName}`;
 const list=document.getElementById('snap-thread-list');
 list.innerHTML='<div class="loading"></div>';
 modal.classList.add('open');
 try{
  const now=new Date();
  const [myRes,theirRes]=await Promise.all([
   fetch(`${API}/snaps/my-calendar?year=${now.getFullYear()}&month=${now.getMonth()+1}`,{headers:Auth.headers()}),
   fetch(`${API}/snaps/user-recent/${friendId}`,{headers:Auth.headers()})
  ]);
  const myData=await myRes.json();const theirData=await theirRes.json();
  const mySnaps=myData.snaps||[];const theirSnaps=theirData.snaps||[];
  const days={};
  mySnaps.forEach(s=>{storeSnap(s);if(!days[s.snap_date])days[s.snap_date]={mine:[],theirs:[]};days[s.snap_date].mine.push(s)});
  theirSnaps.forEach(s=>{storeSnap(s);if(!days[s.snap_date])days[s.snap_date]={mine:[],theirs:[]};days[s.snap_date].theirs.push(s)});
  const sortedDays=Object.keys(days).sort().reverse();
  if(!sortedDays.length){list.innerHTML='<div class="empty"><p>No snaps shared yet.</p></div>';return}
  list.innerHTML=sortedDays.slice(0,30).map(date=>{
   const{mine,theirs}=days[date];
   const allSnaps=[...theirs.map(s=>({...s,who:friendName})),...mine.map(s=>({...s,who:'You'}))];
   const snapHtml=allSnaps.map(s=>{
    const img=s.image_url
     ?`<img src="${esc(s.image_url)}" alt="snap" style="width:100%;aspect-ratio:1;object-fit:cover;display:block">`
     :`<div class="img-${gradClass(s.id)}" style="width:100%;aspect-ratio:1"></div>`;
    return`<div class="st-snap-item" onclick="openLightbox(getSnap(${s.id}))">${img}<div class="st-snap-who">${esc(s.who)}</div></div>`;
   }).join('');
   const label=new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
   return`<div class="st-day"><div class="st-day-header">${label}</div><div class="st-day-snaps">${snapHtml}</div></div>`;
  }).join('');
 }catch(e){list.innerHTML='<div class="empty"><p>Could not load snap history.</p></div>';console.error(e)}
}
function closeSnapThread(){document.getElementById('snap-thread-modal').classList.remove('open')}

// ── LIGHTBOX ──
let _lboxReadOnly = false;
function openLightbox(snap, opts){
  if(!snap)return; storeSnap(snap);
  _lboxReadOnly = !!(opts && opts.readOnly);
  const me = Auth.getUser();
  const lb = document.getElementById('lightbox');
  // Image fill
  const imgFill = document.getElementById('lightbox-img');
  if(imgFill) imgFill.innerHTML = snap.image_url
    ? `<img src="${esc(snap.image_url)}" alt="snap" style="width:100%;height:100%;object-fit:contain;display:block">`
    : `<div class="img-${gradClass(snap.id)}" style="width:100%;height:100%"></div>`;
  // User avatar + name (top bar)
  const av = document.getElementById('lb-av');
  if(av){ av.textContent=(snap.username||'?')[0].toUpperCase(); av.className=`lb-av av${avIdx(snap.user_id)}`; }
  const nameEl = document.getElementById('lb-name');
  if(nameEl) nameEl.textContent = snap.username||'';
  // Date (top-center)
  const dateEl = document.getElementById('lb-date');
  if(dateEl) dateEl.textContent = snap.snap_date||timeAgo(snap.created_at);
  // Caption overlay
  const capEl = document.getElementById('lb-caption');
  if(capEl){ capEl.textContent=snap.caption||''; capEl.style.display=snap.caption?'block':'none'; }
  // Like button state
  const likeBtn = document.getElementById('lb-like-btn');
  if(likeBtn) likeBtn.dataset.snap = snap.id;
  const likeIcon = document.getElementById('lb-like-icon');
  if(likeIcon) likeIcon.style.color = snap.liked_by_me?'var(--rose)':'rgba(255,255,255,0.65)';
  if(likeBtn) likeBtn.classList.toggle('loved',!!snap.liked_by_me);
  const likeCount = document.getElementById('lb-like-count');
  if(likeCount) likeCount.textContent = snap.like_count||0;
  // Read-only mode: hide love + comment, keep only save
  const likeB = document.getElementById('lb-like-btn');
  const cmtB  = document.getElementById('lbox-comment-btn');
  if(_lboxReadOnly){
    if(likeB) likeB.style.display='none';
    if(cmtB)  cmtB.style.display='none';
  } else {
    if(likeB) likeB.style.display='';
    if(cmtB)  cmtB.style.display='';
  }
  // Add-to-profile row
  const addRow = document.getElementById('lb-add-profile-row');
  if(addRow){ const own=me&&snap.user_id===me.id&&snap.is_direct; addRow.style.display=own?'block':'none'; }
  lb.style.zIndex='1100'; lb.style.zIndex='1100'; lb.classList.add('open'); document.body.style.overflow='hidden';
}
function openLightboxById(id){
 const s=getSnap(id);
 if(s){openLightbox(s);return}
 fetch(`${API}/snaps/${id}`,{headers:Auth.headers()})
  .then(r=>r.json()).then(d=>{if(d.snap)openLightbox(d.snap)})
  .catch(()=>showToast('Could not load snap'));
}
function closeLightbox(){const lb=document.getElementById('lightbox');if(lb){lb.classList.remove('open');lb.style.zIndex='';}document.body.style.overflow=''}
async function toggleLbLike(btn){
 const snapId=btn.dataset.snap;
 try{
  const res=await fetch(`${API}/snaps/${snapId}/like`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  const likeIcon=document.getElementById('lb-like-icon');
  if(likeIcon){likeIcon.style.color=data.liked?'var(--rose)':'rgba(255,255,255,0.5)';}
  btn.classList.toggle('loved',data.liked);
  document.getElementById('lb-like-count').textContent=data.like_count;
 }catch{showToast('Could not like')}
}
async function loadLbComments(snapId){
 const el=document.getElementById('lb-comments');el.innerHTML='';
 try{
  const res=await fetch(`${API}/snaps/${snapId}/comments`,{headers:Auth.headers()});
  const data=await res.json();
  if(!data.comments?.length){el.innerHTML='<div style="font-size:12px;color:var(--t3)">No comments yet.</div>';return}
  el.innerHTML=data.comments.map(c=>`<div class="cmt-row"><strong>${esc(c.username)}</strong> ${esc(c.text)}</div>`).join('');
  el.scrollTop=el.scrollHeight;
 }catch{}
}
async function postComment(snapId){
 const inp=document.getElementById('lb-comment-input');
 const text=inp.value.trim();if(!text)return;
 inp.value='';
 try{
  const res=await fetch(`${API}/snaps/${snapId}/comments`,{method:'POST',headers:Auth.headers(),body:JSON.stringify({text})});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  const el=document.getElementById('lb-comments');
  el.insertAdjacentHTML('beforeend',`<div class="cmt-row"><strong>${esc(data.comment.username)}</strong> ${esc(data.comment.text)}</div>`);
  el.scrollTop=el.scrollHeight;
 }catch(err){showToast(err.message||'Could not post')}
}
function shareSnap(snapId){
 const url=`${window.location.origin}/?snap=${snapId}`;
 if(navigator.share)navigator.share({title:'MemorySnap',text:'Check this out!',url}).catch(()=>{});
 else navigator.clipboard.writeText(url).then(()=>showToast('Link copied! 🔗')).catch(()=>showToast('Could not copy'));
}

// ── NOTIFICATIONS ──
async function openNotifications(){
 topBar.start();
 try{
  const res=await fetch(`${API}/users/me/notifications`,{headers:Auth.headers()});
  const data=await res.json();
  await fetch(`${API}/users/me/notifications/read`,{method:'POST',headers:Auth.headers()});
  ['notif-dot','tdrop-notif-badge'].forEach(id=>{const el=document.getElementById(id);if(el)el.style.display='none'});
  const notes=data.notifications||[];
  const icons={like:'❤️',comment:'💬',follow:'👤',friend_request:'👋',friend_accepted:'🤝',message:'📩',msg_request:'📩',profile_love:'💖',buddy_snap:'🔥',direct_snap:'📸'};
  const labels={
   like:'liked your snap',comment:(n)=>`commented: "${esc(n.text)}"`,
   follow:'is now following you',friend_request:'sent you a friend request',
   friend_accepted:'accepted your friend request 🎉',
   message:(n)=>`sent a message: "${esc(n.text)}"`,
   msg_request:(n)=>`sent a message request`,
   profile_love:'loved your profile ❤️',buddy_snap:'snapped today 🔥',
   direct_snap:'sent you a snap 📸'
  };
  openModal(`
   <h3 class="modal-title">Notifications</h3>
   <div style="max-height:420px;overflow-y:auto;margin-top:.5rem">
    ${notes.length?notes.map(n=>{
     const lbl=typeof labels[n.type]==='function'?labels[n.type](n):(labels[n.type]||'sent you a notification');

     const acceptedSet=JSON.parse(localStorage.getItem('ms_accepted_reqs')||'[]');
     const declinedSet=JSON.parse(localStorage.getItem('ms_declined_reqs')||'[]');
     const alreadyActed=acceptedSet.includes(n.actor_id)||declinedSet.includes(n.actor_id);
     return`<div class="notif-row ${n.read?'':'unread'}">
      <span style="font-size:17px;flex-shrink:0">${icons[n.type]||'🔔'}</span>
      <div style="flex:1">
       <span><strong>${esc(n.actor_name||'Someone')}</strong> ${lbl}</span>
       <div style="font-size:11px;color:var(--t3);margin-top:2px">${timeAgo(n.created_at)}</div>
       ${n.type==='friend_request'?(!alreadyActed?`<div class="notif-actions"><button class="notif-accept" onclick="acceptFriendReqFromNotif(${n.actor_id},'${esc(n.actor_name)}')">Accept</button><button class="notif-decline" onclick="declineFriendReqFromNotif(${n.actor_id})">Decline</button></div>`:(acceptedSet.includes(n.actor_id)?'<span style="font-size:11px;color:var(--green);display:block;margin-top:4px">Friends now ' + String.fromCharCode(10003) + '</span>':'')):''}



      </div>
     </div>`;
    }).join(''):'<div class="empty" style="padding:2rem"><p>No notifications yet.</p></div>'}
   </div>
   <button class="btn-primary full" style="margin-top:1rem" onclick="closeModal()">Close</button>`);
 }catch{showToast('Could not load notifications')}
 topBar.done();
}
async function acceptFriendReqFromNotif(followerId,followerName){
 try{
  const res=await fetch(`${API}/users/friend-requests/${followerId}/accept`,{method:'POST',headers:Auth.headers()});
  if(!res.ok)throw new Error('Failed');
  // Remove accept/decline buttons from notif row
  const accepted=JSON.parse(localStorage.getItem('ms_accepted_reqs')||'[]');if(!accepted.includes(followerId)){accepted.push(followerId);localStorage.setItem('ms_accepted_reqs',JSON.stringify(accepted))}
  document.querySelectorAll('.notif-actions').forEach(r=>{r.innerHTML='<span style="font-size:11px;color:var(--green)">Friends now ✓</span>'});
  closeModal();showToast(`You and ${followerName} are now friends!`);loadHome();
 }catch(e){showToast(e.message||'Failed')}
}
async function declineFriendReqFromNotif(followerId){
 try{
  await fetch(`${API}/users/friend-requests/${followerId}/decline`,{method:'POST',headers:Auth.headers()});
  const decl=JSON.parse(localStorage.getItem('ms_declined_reqs')||'[]');if(!decl.includes(followerId)){decl.push(followerId);localStorage.setItem('ms_declined_reqs',JSON.stringify(decl))}
  closeModal();showToast('Request declined');

 }catch{showToast('Failed')}
}

// ── AUTH HANDLERS (wired in HTML) ──
function showAuthModal(tab='login'){
 document.getElementById('auth-modal').classList.add('open');
 switchAuthTab(tab);showAuthView('main');
}
function hideAuthModal(){
 document.getElementById('auth-modal').classList.remove('open');
 const e=document.getElementById('auth-error');if(e)e.textContent='';
 showAuthView('main');
}
function switchAuthTab(tab){
 document.querySelectorAll('.auth-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
 document.getElementById('form-login').style.display=tab==='login'?'flex':'none';
 document.getElementById('form-register').style.display=tab==='register'?'flex':'none';
}
function showAuthView(v){
 ['main','forgot','otp'].forEach(name=>{
  const el=document.getElementById('auth-'+name+'-view');
  if(el) el.style.display=name===v?'block':'none';
 });
}
function setAuthError(m){document.getElementById('auth-error').textContent=m||''}
function handleLogout(){Auth.clear();navigate('splash');showToast('Signed out 👋')}

// ── PWA ──
function registerPW(){
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
}

// ── KEYBOARD ──
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){closeMemoryThread();closeCommentModal();
  closeLightbox();closeModal();hideAuthModal();
  closeSnapThread();closeSendIndividual();closeDirectSnap();
 }
});



// ═══════════════════════════════════════════════════
// MEMORYSNAP — NEW FEATURE ADDITIONS
// ═══════════════════════════════════════════════════

// ── SNAP POST MODE ──
let snapMode = 'profile'; // 'profile' or 'friends'
let stfSelectedFriends = new Set();
let stfAllFriends = [];

function setSnapMode(mode) {
 snapMode = mode;
 document.getElementById('opt-profile').classList.toggle('active', mode === 'profile');
 document.getElementById('opt-friends').classList.toggle('active', mode === 'friends');
 const panel = document.getElementById('send-to-friends-panel');
 if (panel) panel.style.display = mode === 'friends' ? 'block' : 'none';
 if (mode === 'friends' && !stfAllFriends.length) loadStfFriends();
}

async function loadStfFriends() {
 try {
  const res = await fetch(`${API}/users/friends`, { headers: Auth.headers() });
  const data = await res.json();
  stfAllFriends = data.friends || [];
  renderStfList(stfAllFriends);
 } catch {}
}

function renderStfList(friends) {
 const el = document.getElementById('stf-friend-list');
 if (!el) return;
 if (!friends.length) { el.innerHTML = '<div class="empty" style="padding:1rem"><p>No friends yet.</p></div>'; return; }
 el.innerHTML = friends.map(f => `
  <div class="send-friend-item ${stfSelectedFriends.has(f.id) ? 'selected' : ''}" data-id="${f.id}" onclick="toggleStfFriend(this,${f.id})">
   <div class="send-friend-check">${stfSelectedFriends.has(f.id) ? '✓' : ''}</div>
   <div class="send-friend-av av${avIdx(f.id)}">${esc((f.username || '?')[0].toUpperCase())}</div>
   <div class="send-friend-name">${esc(f.username)}</div>
  </div>`).join('');
}

function toggleStfFriend(el, id) {
 el.classList.toggle('selected');
 if (el.classList.contains('selected')) stfSelectedFriends.add(id);
 else stfSelectedFriends.delete(id);
 const check = el.querySelector('.send-friend-check');
 if (check) check.textContent = el.classList.contains('selected') ? '✓' : '';
 updateStfSelectAll();
}

function toggleStfSelectAll(cb) {
 if (cb.checked) {
  stfSelectedFriends = new Set(stfAllFriends.map(f => f.id));
 } else {
  stfSelectedFriends = new Set();
 }
 renderStfList(stfAllFriends);
}

function updateStfSelectAll() {
 const cb = document.getElementById('stf-selectall');
 if (cb) cb.checked = stfAllFriends.length > 0 && stfSelectedFriends.size === stfAllFriends.length;
}

function filterStfFriends(e) {
 const q = e.target.value.toLowerCase();
 renderStfList(q ? stfAllFriends.filter(f => f.username.toLowerCase().includes(q)) : stfAllFriends);
}

// ── FRIEND ROW REDESIGN ──
function buildFriendRow(f, i, todaySnap) {
  const ai = avIdx(f.id);
  const ringHtml = (f.streak||0)>0 ? `<div class="${todaySnap?'ring-green':'ring-gold'}"></div>` : ``;
  const statusCls = todaySnap ? 'friend-status snapped' : 'friend-status waiting';
  const statusTxt = todaySnap ? 'Snapped today ✓' : 'Waiting for snap...';
  const onlineDot = f.is_online ? `<div class="friend-online-dot"></div>` : '';
  return `
    <div class="friend-row" style="animation-delay:${i*.04}s" onclick="openMemoryThread(${f.id},'${esc(f.username)}')">
      <div class="friend-av-wrap">
        <div class="friend-av av${ai}" style="position:relative">${ringHtml}${(f.username||'?')[0].toUpperCase()}${onlineDot}</div>
        <div class="friend-streak-sub">🔥${f.streak||0}d</div>
      </div>
      <div class="friend-info">
        <div class="friend-name">${esc(f.username)}</div>
        <div class="${statusCls}">${statusTxt}</div>
      </div>
      <div class="friend-right">
        ${todaySnap
          ? `<div class="friend-right-btns"><button class="friend-open-snap-btn" onclick="event.stopPropagation();openMemoryThread(${f.id},'${esc(f.username)}')">Open Snap</button><button class="friend-today-btn" onclick="event.stopPropagation();openTodayThread(${f.id},'${esc(f.username)}')">Today</button></div>`
          : `<button class="friend-memory-btn" onclick="event.stopPropagation();openMemoryThread(${f.id},'${esc(f.username)}')">Memory</button>`
        }
      </div>
    </div>`;
}


// ── MEMORY THREAD (calendar-style) ──
let memoryThreadFriendId=null, memoryThreadFriendName='';
let mthYear=new Date().getFullYear(), mthMonth=new Date().getMonth()+1;
let mthDirectSnaps=[]; // all direct snaps between me and friend

async function openMemoryThread(friendId, friendName){
  memoryThreadFriendId=friendId; memoryThreadFriendName=friendName;
  mthYear=new Date().getFullYear(); mthMonth=new Date().getMonth()+1;
  document.getElementById('mth-title').textContent=friendName+"'s Snaps";
  document.getElementById('mth-day-snaps').style.display='none';
  const modal=document.getElementById('memory-thread-modal');
  modal.classList.add('open'); modal.style.zIndex='1050';
  document.body.style.overflow='hidden';
  await loadMthSnaps();
}

async function loadMthSnaps(){
  const grid=document.getElementById('mth-cal-grid');
  grid.innerHTML='<div class="loading" style="grid-column:1/-1;padding:2rem"></div>';
  const lbl=document.getElementById('mth-month-label');
  if(lbl)lbl.textContent=new Date(mthYear,mthMonth-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'});
  try{
    const res=await fetch(`${API}/snaps/direct-thread/${memoryThreadFriendId}`,{headers:Auth.headers()});
    const data=await res.json();
    mthDirectSnaps=data.snaps||[];
    mthDirectSnaps.forEach(s=>storeSnap(s));
    renderMthCal();
  }catch(e){
    if(grid)grid.innerHTML='<div class="empty" style="grid-column:1/-1"><p>Could not load snaps.</p></div>';
  }
}

function renderMthCal(){
  const grid=document.getElementById('mth-cal-grid');
  if(!grid)return;
  // Build map: date → snaps
  const prefix=`${mthYear}-${String(mthMonth).padStart(2,'0')}`;
  const map={};
  mthDirectSnaps.filter(s=>s.snap_date&&s.snap_date.startsWith(prefix))
    .forEach(s=>{if(!map[s.snap_date])map[s.snap_date]=[];map[s.snap_date].push(s)});
  const firstDay=new Date(mthYear,mthMonth-1,1).getDay();
  const daysInMonth=new Date(mthYear,mthMonth,0).getDate();
  const today=new Date().toISOString().slice(0,10);
  let h='';
  for(let i=0;i<firstDay;i++)h+='<div class="cday empty"></div>';
  for(let d=1;d<=daysInMonth;d++){
    const ds=`${mthYear}-${String(mthMonth).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const snaps=map[ds]||[];
    const hasSnap=snaps.length>0;
    const future=ds>today;
    const isToday=ds===today;
    const firstImg=snaps.find(s=>s.image_url);
    let cls='cday'+(future?' future':hasSnap?' has-snap':' no-snap')+(isToday?' today':'');
    const bg=firstImg?`style="background-image:url('${esc(firstImg.image_url)}');background-size:cover;background-position:center"`
      :hasSnap?`style="background:linear-gradient(135deg,var(--acc),var(--acc2))"`:'';
    const oc=hasSnap?`onclick="openMthDaySnaps('${ds}',${snaps.length})"`:'';
    const cnt=snaps.length>1?`<div class="mth-snap-count">${snaps.length}</div>`:'';
    h+=`<div class="${cls}" ${bg} ${oc}><span class="cday-n">${d}</span>${cnt}</div>`;
  }
  grid.innerHTML=h;
}

function changeMthMonth(d){
  mthMonth+=d;
  if(mthMonth>12){mthMonth=1;mthYear++}
  if(mthMonth<1){mthMonth=12;mthYear--}
  document.getElementById('mth-day-snaps').style.display='none';
  renderMthCal();
}

function openMthDaySnaps(date, count){
  const snaps=mthDirectSnaps.filter(s=>s.snap_date===date);
  if(!snaps.length)return;
  const lbl=new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
  document.getElementById('mth-day-label').textContent=lbl;
  const listEl=document.getElementById('mth-day-snaps-list');
  const me=Auth.getUser();
  listEl.innerHTML=snaps.map(s=>{
    const isMe=me&&String(s.user_id)===String(me.id);
    const side=isMe?'mine':'theirs';
    const label=isMe?'You':esc(memoryThreadFriendName);
    const ai=avIdx(s.user_id||0);
    // friend snaps: read-only lightbox (save only, no love/comment)
    const onclick=`openLightbox(getSnap(${s.id}),{readOnly:true})`;
    const img=s.image_url
      ?`<img class="mth-snap-img" src="${esc(s.image_url)}" alt="snap" onclick="${onclick}" loading="lazy">`
      :`<div class="mth-snap-ph img-${gradClass(s.id)}" onclick="${onclick}"></div>`;
    const av=`<div class="mth-snap-av av${ai}">${label[0].toUpperCase()}</div>`;
    const time=`<div class="mth-snap-time">${label} · ${timeAgo(s.created_at)}</div>`;
    return `<div class="mth-snap-bubble ${side}">
      ${side==='theirs'?av:''}
      <div><div>${img}</div>${time}</div>
      ${side==='mine'?av:''}
    </div>`;
  }).join('');
  const panel=document.getElementById('mth-day-snaps');
  panel.style.display='flex';
  panel.classList.add('mth-fullscreen');
  listEl.scrollTop=listEl.scrollHeight;
}

function closeMthDaySnaps(){
  const panel=document.getElementById('mth-day-snaps');
  if(panel){panel.style.display='none';panel.classList.remove('mth-fullscreen');}
}

function closeMemoryThread(){
  document.getElementById('memory-thread-modal').classList.remove('open');
  document.body.style.overflow='';
}

// ── COMMENT MODAL (with replies + likes) ──
let commentModalSnapId=null, commentReplyTo=null;

async function openCommentModal(snapId){
  commentModalSnapId=snapId; commentReplyTo=null;
  const modal=document.getElementById('comment-modal');
  const list=document.getElementById('cmt-modal-list');
  list.innerHTML='<div class="loading"></div>';
  modal.classList.add('open'); modal.style.zIndex='1200';
  document.body.style.overflow='hidden';
  clearReplyBanner();
  await refreshComments(snapId);
}

async function refreshComments(snapId){
  const list=document.getElementById('cmt-modal-list');
  try{
    const res=await fetch(`${API}/snaps/${snapId}/comments`,{headers:Auth.headers()});
    const data=await res.json();
    if(!data.comments?.length){
      list.innerHTML='<div class="empty" style="padding:2rem;text-align:center"><p>No comments yet. Be the first!</p></div>';
      return;
    }
    const me=Auth.getUser();
    // Build tree: top-level + replies
    const roots=data.comments.filter(c=>!c.parent_id);
    const byParent={};
    data.comments.filter(c=>c.parent_id).forEach(c=>{
      if(!byParent[c.parent_id])byParent[c.parent_id]=[];
      byParent[c.parent_id].push(c);
    });
    list.innerHTML=roots.map(c=>buildCommentItem(c,byParent,me,snapId,false)).join('');
    list.scrollTop=list.scrollHeight;
  }catch{list.innerHTML='<div class="empty"><p>Could not load comments.</p></div>'}
}

function buildCommentItem(c, byParent, me, snapId, isReply){
  const ai=avIdx(c.user_id||0);
  const liked=c.liked_by_me;
  const replies=byParent[c.id]||[];
  const replyHtml=replies.map(r=>buildCommentItem(r,byParent,me,snapId,true)).join('');
  return `<div class="cmt-modal-item ${isReply?'cmt-reply':''}">
    <div class="cmt-modal-av av${ai}">${esc((c.username||'?')[0].toUpperCase())}</div>
    <div class="cmt-modal-text">
      <div class="cmt-modal-name">${esc(c.username)}</div>
      <div class="cmt-modal-msg">${esc(c.text)}</div>
      <div class="cmt-modal-actions">
        <span class="cmt-modal-time">${timeAgo(c.created_at)}</span>
        <button class="cmt-like-btn ${liked?'liked':''}" onclick="toggleCommentLike(${c.id},${snapId},this)">
          <i class="fa-solid fa-heart"></i> ${c.like_count||0}
        </button>
        ${!isReply?`<button class="cmt-reply-btn" onclick="setCommentReply(${c.id},'@${esc(c.username)}')">Reply</button>`:''}
      </div>
      ${replyHtml?'<div class="cmt-replies">'+replyHtml+'</div>':''}
    </div>
  </div>`;
}

function setCommentReply(parentId, username){
  commentReplyTo=parentId;
  const banner=document.getElementById('cmt-reply-banner');
  if(banner){banner.textContent='Replying to '+username;banner.style.display='block'}
  document.getElementById('cmt-modal-input').focus();
  document.getElementById('cmt-modal-input').placeholder='Reply to '+username+'…';
}

function clearReplyBanner(){
  commentReplyTo=null;
  const banner=document.getElementById('cmt-reply-banner');
  if(banner)banner.style.display='none';
  const inp=document.getElementById('cmt-modal-input');
  if(inp)inp.placeholder='Add a comment…';
}

async function submitModalComment(){
  if(!commentModalSnapId)return;
  const inp=document.getElementById('cmt-modal-input');
  const text=inp.value.trim();if(!text)return;
  inp.value='';
  const body={text};
  if(commentReplyTo)body.parent_id=commentReplyTo;
  clearReplyBanner();
  try{
    const res=await fetch(`${API}/snaps/${commentModalSnapId}/comments`,{method:'POST',headers:Auth.headers(),body:JSON.stringify(body)});
    const data=await res.json();if(!res.ok)throw new Error(data.error);
    await refreshComments(commentModalSnapId);
  }catch(err){showToast(err.message||'Could not post')}
}

async function toggleCommentLike(cid, snapId, btn){
  try{
    const res=await fetch(`${API}/snaps/${snapId}/comments/${cid}/like`,{method:'POST',headers:Auth.headers()});
    const data=await res.json();if(!res.ok)throw new Error(data.error);
    btn.classList.toggle('liked',data.liked);
    btn.innerHTML=`<i class="fa-solid fa-heart"></i> ${data.like_count}`;
  }catch{showToast('Could not like')}
}

function closeCommentModal(){
  document.getElementById('comment-modal').classList.remove('open');
  document.body.style.overflow='';
  commentModalSnapId=null; commentReplyTo=null;
}

// ── DOWNLOAD SNAP ──
async function downloadSnap(snapId) {
 const snap = getSnap(parseInt(snapId));
 if (!snap?.image_url) { showToast('No image to download'); return; }
 try {
  const res = await fetch(snap.image_url);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `memorysnap-${snapId}.jpg`;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
  showToast('Downloaded! 📥');
 } catch { showToast('Could not download'); }
}

// ── CONVERSATIONS: active friends bar + last seen + online dot ──
async function loadConversationsEnhanced() {
 topBar.start();
 const el = document.getElementById('conversations-list');
 el.innerHTML = '<div class="loading"></div>';
 el.style.display = 'flex';
 try {
  const [convRes, friendRes] = await Promise.all([
   fetch(`${API}/messages/conversations`, { headers: Auth.headers() }),
   fetch(`${API}/users/friends`, { headers: Auth.headers() })
  ]);
  const convData = await convRes.json(); const friendData = await friendRes.json();
  const convos = convData.conversations || []; const friends = friendData.friends || [];
  // Active friends bar
  const activeFriends = friends.filter(f => f.is_online || (f.last_seen && (Date.now() - new Date(f.last_seen)) < 300000));
  let activBarHtml = '';
  if (activeFriends.length) {
   activBarHtml = `<div class="active-friends-bar">${activeFriends.map(f => `
    <div class="active-friend-item" onclick="openDM(${f.id},'${esc(f.username)}')">
     <div class="active-friend-av-wrap">
      <div class="active-friend-av av${avIdx(f.id)}">${(f.username || '?')[0].toUpperCase()}</div>
      <div class="active-dot"></div>
     </div>
     <div class="active-friend-name">${esc(f.username)}</div>
    </div>`).join('')}</div>`;
  }
  let totalUnread = 0;
  let convHtml = '';
  if (!convos.length) {
   convHtml = '<div class="empty"><div class="empty-icon">💬</div><p>No messages yet.<br>Chat with a friend!</p></div>';
  } else {
   convos.forEach((c, i) => {
    totalUnread += c.unread || 0;
    const isOnline = friends.find(f => f.id === c.partner_id)?.is_online;
    const lastSeen = friends.find(f => f.id === c.partner_id)?.last_seen;
    const lastSeenTxt = isOnline ? 'Active now' : (lastSeen ? `Last seen ${timeAgo(lastSeen)}` : '');
    convHtml += `<div class="convo-item ${c.unread ? 'unread' : ''}" style="animation-delay:${i * .04}s" onclick="openDM(${c.partner_id},'${esc(c.partner_name)}')">
     <div style="position:relative">
      <div class="convo-av av${avIdx(c.partner_id)}">${esc((c.partner_name || '?')[0].toUpperCase())}</div>
      ${isOnline ? '<div class="convo-online-dot" style="position:absolute;bottom:0;right:0"></div>' : ''}
     </div>
     <div class="convo-info">
      <div class="convo-name">${esc(c.partner_name)}</div>
      <div class="convo-last">${esc(c.last_message || '')}</div>
      ${lastSeenTxt ? `<div class="convo-last-seen">${lastSeenTxt}</div>` : ''}
     </div>
     ${c.unread ? `<div class="convo-badge">${c.unread}</div>` : ''}
    </div>`;
   });
  }
  el.innerHTML = activBarHtml + convHtml;
  const badge = document.getElementById('msg-badge'); const mbadge = document.getElementById('mnav-msg-badge');
  if (badge) { badge.style.display = totalUnread ? 'flex' : 'none'; if (totalUnread) badge.textContent = totalUnread; }
  if (mbadge) mbadge.style.display = totalUnread ? 'block' : 'none';
 } catch { el.innerHTML = '<div class="empty"><p>Could not load messages.</p></div>'; }
 topBar.done();
}



// ── OPEN TODAY'S SNAP THREAD ──
async function openTodayThread(friendId, friendName){
  const today=new Date().toISOString().slice(0,10);
  memoryThreadFriendId=friendId; memoryThreadFriendName=friendName;
  document.getElementById('mth-title').textContent=friendName+"'s Snaps";
  mthYear=new Date().getFullYear(); mthMonth=new Date().getMonth()+1;
  const modal=document.getElementById('memory-thread-modal');
  modal.classList.add('open'); modal.style.zIndex='1050'; document.body.style.overflow='hidden';
  // Load direct snaps then open today
  const grid=document.getElementById('mth-cal-grid');
  grid.innerHTML='<div class="loading" style="grid-column:1/-1;padding:1rem"></div>';
  try{
    const res=await fetch(`${API}/snaps/direct-thread/${friendId}`,{headers:Auth.headers()});
    const data=await res.json();
    mthDirectSnaps=data.snaps||[];
    mthDirectSnaps.forEach(s=>storeSnap(s));
    renderMthCal();
    const todaySnaps=mthDirectSnaps.filter(s=>s.snap_date===today);
    if(todaySnaps.length){ openMthDaySnaps(today, todaySnaps.length); }
    else{ showToast('No snaps today yet! Send one 📸'); }
  }catch{ showToast('Could not load snaps'); }
}

// ── MEMORY THREAD CAMERA ──
async function handleMthCam(e){
  const f=e.target.files[0]; if(!f||!memoryThreadFriendId)return;
  e.target.value='';
  // Ensure direct snap modal appears above memory thread modal
  const dModal=document.getElementById('direct-snap-modal');
  if(dModal) dModal.style.zIndex='1200';
  openDirectSnapModal(memoryThreadFriendId, memoryThreadFriendName);
  // Pre-load the captured file
  setTimeout(()=>{
    directSnapFile=f;
    const url=URL.createObjectURL(f);
    const img=document.getElementById('dsnap-img');
    if(img) img.src=url;
    const idle=document.getElementById('dsnap-idle');
    const prev=document.getElementById('dsnap-preview');
    if(idle) idle.style.display='none';
    if(prev) prev.style.display='block';
  }, 80);
}

// ── BLOCK USER ──
async function blockUser(userId, username) {
 if (!confirm(`Block @${username}? They won't be able to message or follow you.`)) return;
 try {
  const res = await fetch(`${API}/users/${userId}/block`, { method: 'POST', headers: Auth.headers() });
  if (res.ok) { showToast(`@${username} blocked`); closeDM(); loadConversationsEnhanced(); }
  else showToast('Could not block user');
 } catch { showToast('Could not block user'); }
}


// ── POST SNAP TO SELECTED FRIENDS ──
async function postSnapToFriends(){
 const caption=document.getElementById('caption-input').value.trim();
 const btn=document.getElementById('post-snap-btn');
 btn.disabled=true;btn.textContent='Sending…';topBar.start();
 try{
  const compressed=await Promise.all(selectedFiles.map(f=>compressImage(f)));
  let sent=0;
  for(const fid of stfSelectedFriends){
   const fd=new FormData();
   compressed.forEach(f=>fd.append('photo',f));
   fd.append('caption',caption||'📸');
   fd.append('direct_to',fid);
   const res=await fetch(`${API}/snaps`,{method:'POST',headers:{'Authorization':`Bearer ${Auth.getToken()}`},body:fd});
   if(res.ok)sent++;
  }
  showToast(`Snap sent to ${sent} friend${sent!==1?'s':''}! 📸`);
  clearSnapForm();stfSelectedFriends=new Set();setSnapMode('profile');
  setTimeout(()=>switchTab('home'),1200);
 }catch(err){showToast(err.message||'Failed to send')}
 finally{
  btn.disabled=false;
  btn.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="22 2 15 22 11 13 2 9 22 2"/></svg> Post to Profile';
  topBar.done();
 }
}
















async function requestCameraPermission(){if(!navigator.mediaDevices?.getUserMedia)return;try{await navigator.mediaDevices.getUserMedia({video:true});}catch{}}

// ── IDENTITY CHANGE (Name + Username) ──
function openEditIdentity() {
  const u = Auth.getUser();
  openModal(`
    <h3 class="modal-title">Change Name &amp; Username</h3>
    <p class="modal-sub">Your display name and unique username.</p>
    <label style="font-size:12px;color:var(--t3);display:block;margin-bottom:4px;margin-top:12px">Full Name</label>
    <input id="identity-name" class="field" placeholder="Your full name" value="${esc(u?.full_name||'')}">
    <label style="font-size:12px;color:var(--t3);display:block;margin-bottom:4px;margin-top:12px">Username</label>
    <div style="position:relative">
      <span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--t3);font-size:14px">@</span>
      <input id="identity-username" class="field" placeholder="username" value="${esc(u?.username||'')}" style="padding-left:26px">
    </div>
    <p id="identity-err" style="color:var(--rose);font-size:13px;min-height:18px;margin-top:6px"></p>
    <button class="btn-primary full" style="margin-top:.5rem" onclick="saveIdentity()">Save Changes</button>
  `);
}

async function saveIdentity() {
  const full_name = document.getElementById('identity-name')?.value.trim() || '';
  const username  = document.getElementById('identity-username')?.value.trim() || '';
  const errEl     = document.getElementById('identity-err');
  if (errEl) errEl.textContent = '';
  try {
    const res  = await fetch(`${API}/auth/me/identity`, { method:'PATCH', headers: Auth.headers(), body: JSON.stringify({ full_name, username }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update');
    // Update stored user
    Auth.save(Auth.getToken(), { ...Auth.getUser(), ...data.user });
    // Update sidebar & settings label
    updateSidebarUser();
    const iLbl = document.getElementById('identity-val-label');
    if (iLbl) iLbl.textContent = (data.user.full_name || data.user.username) + ' · @' + data.user.username;
    closeModal();
    showToast('Name & username updated! ✅');
  } catch (err) {
    if (errEl) errEl.textContent = err.message;
    else showToast(err.message);
  }
}

// Patch: update identity label when settings loads
const _origInitSettings = typeof initSettings === 'function' ? initSettings : null;
function initSettings() {
  if (_origInitSettings) _origInitSettings();
  const u = Auth.getUser(); if (!u) return;
  const iLbl = document.getElementById('identity-val-label');
  if (iLbl) iLbl.textContent = (u.full_name || u.username || '—') + ' · @' + (u.username || '');
}
