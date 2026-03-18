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
 if(user?.avatar_url){el.innerHTML=`<img src="${mediaUrl(user.avatar_url)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" alt="avatar">`;el.style.backgroundImage='';}
 else{el.textContent=(user?.username||'?')[0].toUpperCase()}
}

// app.js — MemorySnap Final

// ── UTILS ──
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}
function mediaUrl(u){
 const v=String(u||'').trim();
 if(!v)return '';
 if(/^https?:\/\//i.test(v)||v.startsWith('data:')||v.startsWith('blob:'))return v;
 return v.startsWith('/')?`${window.location.origin}${v}`:`${window.location.origin}/${v}`;
}
async function ensureCurrentUser(){
 const cached=Auth.getUser();
 if(cached?.username)return cached;
 const token=Auth.getToken();
 if(!token)return null;
 try{
  const res=await fetch(`${API}/auth/me`,{headers:Auth.headers()});
  const data=await res.json();
  if(!res.ok||!data?.user)return null;
  Auth.save(token,data.user);
  if(data.streak)localStorage.setItem('ms_streak',JSON.stringify(data.streak));
  return data.user;
 }catch{return null;}
}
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
// ── MODAL (generic) ──
function openModal(html){
 closeModal();
 const wrap=document.createElement('div');
 wrap.id='gen-modal';
 wrap.className='overlay';
 wrap.onclick=e=>{if(e.target===wrap)closeModal();};
 const card=document.createElement('div');
 card.className='modal-card';
 card.style.cssText='max-width:440px;width:100%;max-height:88vh;overflow-y:auto;position:relative';
 card.onclick=e=>e.stopPropagation();
 card.innerHTML=html;
 wrap.appendChild(card);
 document.body.appendChild(wrap);
 requestAnimationFrame(()=>wrap.classList.add('open'));
}
function closeModal(){
 const m=document.getElementById('gen-modal');
 if(m)m.remove();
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
  window.__msAppVisible = true;
  initApp();
 } else {
  app.classList.remove('active');app.style.display='none';
  splash.style.display='';splash.classList.add('active');
  window.__msAppVisible = false;
 }
}
document.addEventListener('DOMContentLoaded',()=>{
 if(window.__msAuthBootHandled)return;
 if(Auth.isLoggedIn())navigate('app')
});

// ── TABS ──
const TAB_ACTIONS={
 home:loadHome,snap:()=>{},messages:()=>{
  if(currentDMUser){currentDMUser=null;clearInterval(dmPollTimer)}
  const thread=document.getElementById('dm-thread');
  if(thread)thread.style.display='none';
  const chatPanel=document.getElementById('chat-panel');
  const snapPanel=document.getElementById('snap-panel');
  const convoList=document.getElementById('conversations-list');
  if(chatPanel)chatPanel.style.display='none';
  if(snapPanel)snapPanel.style.display='block';
  if(convoList)convoList.style.display='flex';
  document.querySelectorAll('.sc-tab').forEach(b=>b.classList.remove('active'));
  const st=document.getElementById('sc-tab-snap');if(st)st.classList.add('active');
  loadSnapFriends();
  loadConversationsEnhanced();
 },
 discover:loadDiscover,leaderboard:loadLeaderboard,
 memories:()=>{loadCalendar();loadMemFriends();},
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
let _activityTimer=null,_notifTimer=null,_msgReqTimer=null;
let _lastMsgBgPollAt=0;
let messageStream=null,typingStopTimer=null,typingHideTimer=null,typingActive=false;
let dmStatusText='';

function sendTypingState(isTyping){
 if(!currentDMUser)return;
 fetch(`${API}/messages/${currentDMUser.id}/typing`,{
  method:'POST',headers:Auth.headers(),body:JSON.stringify({is_typing:!!isTyping})
 }).catch(()=>{});
}

function handleDmInputTyping(){
 const inp=document.getElementById('dm-input');
 if(!inp||!currentDMUser)return;
 const hasText=inp.value.trim().length>0;
 if(hasText&&!typingActive){typingActive=true;sendTypingState(true);}
 if(typingStopTimer)clearTimeout(typingStopTimer);
 typingStopTimer=setTimeout(()=>{
  if(typingActive){typingActive=false;sendTypingState(false);}
 },1200);
}

function showTypingIndicator(fromUserId,isTyping){
 if(!currentDMUser||String(currentDMUser.id)!==String(fromUserId))return;
 const streakEl=document.getElementById('dm-head-streak');if(!streakEl)return;
 if(isTyping){
  streakEl.textContent='typing...';
  streakEl.style.color='var(--green)';
  if(typingHideTimer)clearTimeout(typingHideTimer);
  typingHideTimer=setTimeout(()=>{
   streakEl.textContent=dmStatusText||'';
   streakEl.style.color=dmStatusText?'var(--t3)':'var(--t3)';
  },1800);
  return;
 }
 streakEl.textContent=dmStatusText||'';
 streakEl.style.color='var(--t3)';
}

function connectMessageStream(){
 if(messageStream||!Auth.getToken())return;
 const url=`${API}/messages/stream?token=${encodeURIComponent(Auth.getToken())}`;
 const es=new EventSource(url);
 messageStream=es;
 es.addEventListener('conversation_update',e=>{
  const data=JSON.parse(e.data||'{}');
  if(typeof data.unread_total==='number')renderMessageBadges(data.unread_total);
  const msgTabActive=document.getElementById('tab-messages')?.classList.contains('active');
  if(!msgTabActive)return;
  if(currentDMUser){
    if(String(currentDMUser.id)===String(data.partner_id))loadDMThread(currentDMUser.id,true);
    return;
  }
  const chatVisible=(document.getElementById('chat-panel')?.style.display||'none')!=='none';
  if(chatVisible)loadConversationsEnhanced(true);else loadSnapFriends(true);
 });
 es.addEventListener('new_message',e=>{
  const data=JSON.parse(e.data||'{}');
  if(currentDMUser&&String(currentDMUser.id)===String(data.sender_id))loadDMThread(currentDMUser.id,true);
 });
 es.addEventListener('typing',e=>{
  const data=JSON.parse(e.data||'{}');
  showTypingIndicator(data.from_user_id,!!data.is_typing);
 });
 es.onerror=()=>{
  if(messageStream===es){
   try{es.close();}catch{}
   messageStream=null;
   setTimeout(connectMessageStream,3000);
  }
 };
}

function disconnectMessageStream(){
 if(!messageStream)return;
 try{messageStream.close();}catch{}
 messageStream=null;
}
function clearAppIntervals(){
 if(_activityTimer){clearInterval(_activityTimer);_activityTimer=null;}
 if(_notifTimer){clearInterval(_notifTimer);_notifTimer=null;}
 if(_msgReqTimer){clearInterval(_msgReqTimer);_msgReqTimer=null;}
 if(messageRealtimeTimer){clearInterval(messageRealtimeTimer);messageRealtimeTimer=null;}
 if(dmPollTimer){clearInterval(dmPollTimer);dmPollTimer=null;}
 disconnectMessageStream();
}
window.clearAppIntervals = clearAppIntervals;
async function initApp(){
 const me=await ensureCurrentUser();
 if(!me){
  Auth.clear();
  navigate('splash');
  showToast('Please sign in again');
  return;
 }
 clearAppIntervals();
 setDateLabels();updateSidebarUser();loadNotifCount();initThemeToggle();initLang();
 switchTab('home');registerPW();requestPushPermission();requestCameraPermission();
 fetch(API+'/users/me/activity',{method:'POST',headers:Auth.headers()}).catch(()=>{});
 _activityTimer=setInterval(()=>fetch(API+'/users/me/activity',{method:'POST',headers:Auth.headers()}).catch(()=>{}),120000);
 _notifTimer=setInterval(loadNotifCount,30000);
 loadMessageRequestCount();loadFreqBadge();
 _msgReqTimer=setInterval(loadMessageRequestCount,15000);
 connectMessageStream();
}
function setDateLabels(){
 const s=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
 ['home-date','snap-date'].forEach(id=>{const e=document.getElementById(id);if(e)e.textContent=s});
}
function updateSidebarUser(){
 const u=Auth.getUser();if(!u)return;
 const av=document.getElementById('sb-av');if(av){av.className=`sb-av av${avIdx(u.id)}`;renderAvatarEl(av,u)}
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
  ['notif-dot','tdrop-notif-badge','notif-dot-home'].forEach(id=>{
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
  // Build stories row
  buildStoriesRow(friends,snapsByUser,today);
  if(!friends.length){
   el.innerHTML=`<div class="empty"><div class="empty-icon">👥</div><p>No friends yet!<br>Find people to add.</p><button class="btn-primary" style="margin-top:1rem;min-width:auto;padding:11px 24px" onclick="switchTab('search')">Find Friends</button></div>`;
   topBar.done();return;
  }
  el.innerHTML='';
  // Feed posts only — no friend rows. Suggestions after first post.
  const publicSnaps=snaps.filter(s=>!s.is_direct).slice(0,12);
  let feedHTML='';
  publicSnaps.forEach((s,i)=>{
   feedHTML+=buildFeedCard(s,i);
   if(i===0){
    feedHTML+='<div id="inline-suggestions-slot"></div>';
   }
  });
  el.innerHTML=feedHTML;
  loadFriendSuggestions(true);
 }catch(e){el.innerHTML='<div class="empty"><p>Could not load.</p></div>';console.error(e)}
 topBar.done();
}

function buildStoriesRow(friends,snapsByUser,today){
 const row=document.getElementById('stories-row');if(!row)return;
 const me=Auth.getUser();
 // My story — show my snap if posted today
 const mySnaps=snapsByUser[me?.id]||[];
 const myTodaySnap=mySnaps.find(s=>s.snap_date===today&&!s.is_direct);
 const myStory=`<div class="story-item" onclick="switchTab('snap')">
  <div class="story-ring${myTodaySnap?'':' story-ring-add'}">
   <div class="story-av${myTodaySnap?` av${avIdx(me?.id)}`:" story-av-add"}">${myTodaySnap?((me?.username||'?')[0].toUpperCase()):'+'}${myTodaySnap?`<img src="${esc(myTodaySnap.image_url)}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0;border-radius:50%" onerror="this.remove()">`||'':''}</div>
  </div>
  <span class="story-name">Your Story</span></div>`;
  // Only show friends who posted a public snap today — click opens lightbox directly
 const storiesHTML=friends.map(f=>{
  const snaps=snapsByUser[f.id]||[];
  const todaySnap=snaps.find(s=>s.snap_date===today&&!s.is_direct);
  if(!todaySnap)return ''; // no public snap today = skip
  const initials=(f.username||'?')[0].toUpperCase();
  return`<div class="story-item" onclick="openLightboxById(${todaySnap.id})">
   <div class="story-ring"><div class="story-av av${avIdx(f.id)}">${initials}${todaySnap.image_url?`<img src="${esc(todaySnap.image_url)}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0;border-radius:50%" onerror="this.remove()">`||'':''}</div></div>
   <span class="story-name">${esc(f.username)}</span></div>`;
 }).filter(Boolean).join('');
 row.innerHTML=myStory+storiesHTML;
}

function buildFeedCard(s,i){
 if(!s)return'';
 const img=s.image_url?`<img src="${esc(s.image_url)}" alt="snap" loading="lazy">`
  :`<div class="img-${gradClass(s.id)}" style="width:100%;height:100%"></div>`;
 const initials=(s.username||'?')[0].toUpperCase();
 const av=s.avatar_url
  ?`<img src="${esc(mediaUrl(s.avatar_url))}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" onerror="this.remove()">`
  :initials;
 return`<div class="feed-post-card" style="animation-delay:${i*.06}s">
  <div class="feed-card-user" onclick="viewProfile('${esc(s.username)}')">
  <div class="feed-card-av av${avIdx(s.user_id)}">${av}</div>
   <div><div class="feed-card-name">${esc(s.username)}</div><div class="feed-card-time">${timeAgo(s.created_at)}</div></div>
   <div class="feed-card-streak">🔥${s.streak||0}d</div>
  </div>
  <div class="feed-card-img" onclick="openLightboxById(${s.id})">${img}<div class="feed-card-overlay"></div></div>
  ${s.caption?`<div class="feed-card-caption">${esc(s.caption)}</div>`:''}
  <div class="feed-card-actions">
   <button class="fca-btn ${s.liked_by_me?'liked':''}" onclick="quickLike(${s.id},this)">
    <svg width="15" height="15" viewBox="0 0 24 24" fill="${s.liked_by_me?'var(--rose)':'none'}" stroke="${s.liked_by_me?'var(--rose)':'currentColor'}" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
    ${s.like_count||0}
   </button>
   <div class="fca-sep"></div>
   <button class="fca-btn" onclick="openCommentModal(${s.id})">
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
    Comment
   </button>
   <div class="fca-sep"></div>
   <button class="fca-btn" onclick="shareSnap(${s.id})">
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
    Save
   </button>
  </div>
 </div>`;
}

async function quickLike(snapId,btn){
 try{
  const res=await fetch(`${API}/snaps/${snapId}/like`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();if(!res.ok)return;
  btn.classList.toggle('liked',data.liked);
  const svg=btn.querySelector('svg');
  if(svg){svg.setAttribute('fill',data.liked?'var(--rose)':'none');svg.setAttribute('stroke',data.liked?'var(--rose)':'currentColor')}
  const s=getSnap(snapId);if(s)s.liked_by_me=data.liked;
 }catch{}
}

async function loadFriendSuggestions(inline=false){
 try{
  const res=await fetch(`${API}/snaps/discover`,{headers:Auth.headers()});
  const data=await res.json();
  window._suggAllUsers=(data.accounts||[]).slice(0,20);
  window._suggPage=0;
  _renderSugg(inline?'inline':'section');
 }catch(e){console.error('sugg:',e)}
}
function _suggCardHtml(u){
 return`<div class="sugg-card" onclick="viewProfile('${esc(u.username)}')">
  <div class="sugg-av av${avIdx(u.id)}">${(u.username||'?')[0].toUpperCase()}</div>
  <div class="sugg-name">${esc(u.username)}</div>
  <div class="sugg-streak">\u{1F525}${u.streak||0}d</div>
  <button class="sugg-add-btn" onclick="event.stopPropagation();_suggAdd(this,${u.id})">Add</button>
 </div>`;
}
function _renderSugg(target){
 const all=window._suggAllUsers||[];const pg=window._suggPage||0;
 const PER=4;const chunk=all.slice(pg*PER,(pg+1)*PER);
 if(!chunk.length)return;
 const hasPrev=pg>0;const hasNext=(pg+1)*PER<all.length;
 const html=`<div class="inline-sugg-block">
  <div class="sugg-header">
   <span class="sugg-title">People You May Know</span>
   <div class="sugg-nav-btns">
    <button class="sugg-nav-btn" ${hasPrev?'':'disabled'} onclick="_suggNav(-1)"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg></button>
    <button class="sugg-nav-btn" ${hasNext?'':'disabled'} onclick="_suggNav(1)"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg></button>
   </div>
  </div>
  <div class="sugg-grid">${chunk.map(_suggCardHtml).join('')}</div>
 </div>`;
 if(target==='inline'){
  const slot=document.getElementById('inline-suggestions-slot');
  if(slot)slot.outerHTML=html;
 } else {
  const sec=document.getElementById('friend-suggestions');
  if(sec){sec.innerHTML=html;sec.style.display='block';}
 }
}
function _suggNav(dir){
 const all=window._suggAllUsers||[];const PER=4;
 const max=Math.max(0,Math.ceil(all.length/PER)-1);
 window._suggPage=Math.max(0,Math.min(max,(window._suggPage||0)+dir));
 // re-render wherever the block is currently showing
 const block=document.querySelector('.inline-sugg-block');
 const sec=document.getElementById('friend-suggestions');
 if(block&&sec&&sec.contains(block))_renderSugg('section');
 else _renderSugg('inline');
}
async function _suggAdd(btn,uid){
 btn.disabled=true;btn.textContent='...';
 try{
  const res=await fetch(`${API}/users/${uid}/follow`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();
  btn.textContent=data.status==='pending'?'Sent':'Added';
  showToast('Friend request sent! 🤝');
 }catch{btn.textContent='Err';btn.disabled=false;}
}

// ── SNAP & CHAT TAB SWITCHING ──
function switchSnapChatTab(tab){
 document.querySelectorAll('.sc-tab').forEach(b=>b.classList.remove('active'));
 const btn=document.getElementById('sc-tab-'+tab);if(btn)btn.classList.add('active');
 const snapPanel=document.getElementById('snap-panel');
 const chatPanel=document.getElementById('chat-panel');
 if(tab==='snap'){
  if(snapPanel)snapPanel.style.display='block';
  if(chatPanel)chatPanel.style.display='none';
  loadSnapFriends();
 } else {
  if(snapPanel)snapPanel.style.display='none';
  if(chatPanel){chatPanel.style.display='block';const l=document.getElementById('conversations-list');if(l)l.style.display='flex';}
  loadConversationsEnhanced();
 }
}

async function loadSnapFriends(silent=false){
 const el=document.getElementById('snap-friends-list');if(!el)return;
 if(!silent)el.innerHTML='<div class="loading"></div>';
 try{
  const [res,convRes]=await Promise.all([
   fetch(`${API}/users/friends`,{headers:Auth.headers()}),
   fetch(`${API}/messages/conversations`,{headers:Auth.headers()})
  ]);
  const data=await res.json();const convData=await convRes.json();
  const friends=data.friends||[];const convos=convData.conversations||[];
  const convById={};convos.forEach(c=>{convById[c.partner_id]=c;});
  const sorted=[...friends].sort((a,b)=>{
   const aAt=convById[a.id]?.last_at||'';const bAt=convById[b.id]?.last_at||'';
   if(aAt!==bAt)return bAt.localeCompare(aAt);
   if((b.is_online?1:0)!==(a.is_online?1:0))return (b.is_online?1:0)-(a.is_online?1:0);
   return String(a.username||'').localeCompare(String(b.username||''));
  });
  if(!sorted.length){el.innerHTML='<div class="empty"><div class="empty-icon">📸</div><p>No friends yet.</p></div>';return}
  el.innerHTML=sorted.map((f,i)=>`
   <div class="snap-convo-item" style="animation-delay:${i*.04}s" onclick="openSnapChatFull(${f.id},'${esc(f.username)}')">
    <div class="snap-convo-av av${avIdx(f.id)}" style="position:relative;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;flex-shrink:0;overflow:hidden">
     ${f.is_online?'<div style="position:absolute;bottom:1px;right:1px;width:10px;height:10px;background:var(--green);border-radius:50%;border:2px solid var(--bg)"></div>':''}
     ${f.avatar_url?`<img src="${esc(mediaUrl(f.avatar_url))}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" onerror="this.remove()">`:(f.username||'?')[0].toUpperCase()}
    </div>
    <div class="snap-convo-info">
     <div class="snap-convo-name">${esc(f.username)}</div>
     <div class="snap-convo-preview">${esc((convById[f.id]?.last_message)||`🔥${f.streak||0} day streak`)}</div>
    </div>
    <button class="friend-cam-btn" onclick="event.stopPropagation();openDirectSnapModal(${f.id},'${esc(f.username)}')" title="Send snap">
     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
    </button>
   </div>`).join('');
 }catch{el.innerHTML='<div class="empty"><p>Could not load.</p></div>'}
}

// ── MEMORY MODE ──
let memoryMode='personal';
function switchMemoryMode(mode){
 memoryMode=mode;
 document.querySelectorAll('.mem-mode-btn').forEach(b=>b.classList.remove('active'));
 const btn=document.getElementById('mem-btn-'+mode);if(btn)btn.classList.add('active');
 const personal=document.getElementById('memory-personal-panel');
 const friendsPanel=document.getElementById('memory-friends-panel');
 if(personal)personal.style.display=mode==='personal'?'block':'none';
 if(friendsPanel)friendsPanel.style.display=mode==='friends'?'block':'none';
 if(mode==='friends')loadMemFriends();else loadCalendar();
}
let _allMemFriends=[];
async function loadMemFriends(){
 try{
  const res=await fetch(`${API}/users/friends`,{headers:Auth.headers()});
  const data=await res.json();
  _allMemFriends=data.friends||[];
  renderMemFriends(_allMemFriends);
 }catch{}
}
function renderMemFriends(friends){
 const el=document.getElementById('mem-friends-list');if(!el)return;
 if(!friends.length){el.innerHTML='<div class="empty"><p>No friends yet.</p></div>';return}
 el.innerHTML=friends.map((f,i)=>`
  <div class="mem-friend-row" style="animation-delay:${i*.04}s">
   <div class="mem-friend-av av${avIdx(f.id)}">${(f.username||'?')[0].toUpperCase()}</div>
   <div class="mem-friend-info">
    <div class="mem-friend-name">${esc(f.username)}</div>
    <div class="mem-friend-streak">🔥${f.streak||0} day streak</div>
   </div>
   <button class="mem-memory-btn" onclick="openMemoryThread(${f.id},'${esc(f.username)}')">Memory</button>
  </div>`).join('');
}
function filterMemFriends(e){
 const q=(e.target.value||'').toLowerCase();
 renderMemFriends(q?_allMemFriends.filter(f=>f.username.toLowerCase().includes(q)):_allMemFriends);
}

// ── DISCOVER ──
let discoverAllSnaps=[],discoverAllAccounts=[];
async function loadDiscover(){
 topBar.start();
 const grid=document.getElementById('discover-grid');
 grid.innerHTML='<div class="loading"></div>';
 try{
  const res=await fetch(`${API}/snaps/discover`,{headers:Auth.headers()});
  const data=await res.json();
  discoverAllSnaps=data.snaps||[];discoverAllAccounts=data.accounts||[];
  renderDiscoverGrid(discoverAllSnaps);renderDiscoverAccounts(discoverAllAccounts);
  const near=document.getElementById('discover-near');
  if(near)near.innerHTML=discoverAllSnaps.slice(0,8).map(s=>`
   <div class="near-item" onclick="openLightboxById(${s.id})">
    <div class="near-thumb">${s.image_url?`<img src="${esc(s.image_url)}" style="width:100%;height:100%;object-fit:cover">`:`<div class="img-${gradClass(s.id)}" style="width:100%;height:100%"></div>`}</div>
    <div class="near-info"><div class="near-name">${esc(s.username)}</div><div class="near-loc">${esc((s.caption||'').slice(0,40))} · ${timeAgo(s.created_at)}</div></div>
   </div>`).join('');
 }catch{grid.innerHTML='<div class="empty"><p>No snaps to discover yet.</p></div>'}
 topBar.done();
}
function renderDiscoverGrid(snaps){
 const grid=document.getElementById('discover-grid');if(!grid)return;
 if(!snaps.length){grid.innerHTML='<div class="empty"><p>No snaps yet.</p></div>';return}
 grid.innerHTML=snaps.map((s,i)=>{
  storeSnap(s);
  const img=s.image_url?`<img src="${esc(s.image_url)}" style="width:100%;height:100%;object-fit:cover" loading="lazy">`:`<div class="img-${gradClass(s.id)}" style="width:100%;height:100%"></div>`;
  return`<div class="disc-item" style="animation-delay:${i*.03}s" onclick="openLightboxById(${s.id})"><div style="width:100%;height:100%;position:relative">${img}</div><div class="disc-hover"><div class="disc-name">${esc(s.username)}</div><div class="disc-streak">🔥${s.streak||0}d</div></div></div>`;
 }).join('');
}
function renderDiscoverAccounts(accounts){
 const el=document.getElementById('discover-accounts');if(!el)return;
 if(!accounts.length){el.innerHTML='<div class="empty"><p>No accounts to discover.</p></div>';return}
 el.innerHTML=accounts.map((u,i)=>`
  <div class="disc-acc-item" style="animation-delay:${i*.03}s" onclick="viewProfile('${esc(u.username)}')">
   <div class="disc-acc-av av${avIdx(u.id)}">${(u.username||'?')[0].toUpperCase()}</div>
   <div class="disc-acc-info"><div class="disc-acc-name">${esc(u.username)}</div><div class="disc-acc-bio">${esc(u.bio||'No bio')} · 🔥${u.streak||0}d</div></div>
   <button class="add-friend-btn" onclick="event.stopPropagation();toggleFollowById(this,${u.id})">Add</button>
  </div>`).join('');
}
function switchDiscTab(mode,btn){
 document.querySelectorAll('.disc-tab').forEach(t=>t.classList.remove('active'));btn.classList.add('active');
 document.getElementById('discover-grid').style.display=mode==='grid'?'grid':'none';
 const acc=document.getElementById('discover-accounts');if(acc){acc.style.display=mode==='accounts'?'flex':'none';if(mode==='accounts')acc.style.flexDirection='column';}
 const near=document.getElementById('discover-near');if(near)near.style.display=mode==='near'?'flex':'none';
}

// ── LEADERBOARD ──
let lbScope='world',lbType='streak';
async function loadLeaderboard(){
 topBar.start();
 const el=document.getElementById('lb-list');const podium=document.getElementById('lb-podium');
 el.innerHTML='<div class="loading"></div>';if(podium)podium.innerHTML='';
 try{
  const res=await fetch(`${API}/users/leaderboard?type=${lbType}&scope=${lbScope}`,{headers:Auth.headers()});
  const data=await res.json();const rows=data.rows||[];const me=Auth.getUser();
  if(!rows.length){el.innerHTML='<div class="empty"><p>No data yet. Start snapping! 📸</p></div>';topBar.done();return;}
  const medals=['🥇','🥈','🥉'];
  const podiumRows=rows.slice(0,3);
  if(podium&&podiumRows.length){
   const order=[1,0,2];
   podium.innerHTML=order.map(oi=>{const r=podiumRows[oi];if(!r)return'';const isMe=me&&r.id===me.id;const sizes=[64,76,56];const sz=sizes[order.indexOf(oi)];
    return`<div class="lb-podium-item" onclick="viewProfile('${esc(r.username)}')"><div class="lb-podium-medal">${medals[oi]||''}</div><div class="lb-podium-av av${avIdx(r.id)}" style="width:${sz}px;height:${sz}px;font-size:${oi===0?28:20}px;${isMe?'border:3px solid var(--acc)':''}">${(r.username||'?')[0].toUpperCase()}</div><div class="lb-podium-name">${esc(r.username)}</div><div class="lb-podium-score">${r.score||0}${lbType==='streak'?'🔥':''}</div><div class="lb-podium-bar"></div></div>`;
   }).join('');
  }
  const listRows=rows.slice(3);
  el.innerHTML=listRows.length
   ?listRows.map((r,i)=>{const isMe=me&&r.id===me.id;
    return`<div class="lb-row ${isMe?'me':''}" style="animation-delay:${i*.04}s" onclick="viewProfile('${esc(r.username)}')"><div class="lb-rank-num">${i+4}</div><div class="lb-av av${avIdx(r.id)}">${(r.username||'?')[0].toUpperCase()}</div><div class="lb-info"><div class="lb-name">${esc(r.username)}</div><div class="lb-unit">${esc(r.unit||'')}</div></div><div class="lb-score">${r.score||0}${lbType==='streak'?'🔥':''}</div></div>`;
   }).join('')
   :'';
 }catch{el.innerHTML='<div class="empty"><p>Could not load leaderboard.</p></div>'}
 topBar.done();
}
function switchLbScope(scope,btn){lbScope=scope;document.querySelectorAll('.lb-scope-tab').forEach(b=>b.classList.remove('active'));btn.classList.add('active');loadLeaderboard()}
function switchLbType(type,btn){lbType=type;document.querySelectorAll('.lb-type-btn').forEach(b=>b.classList.remove('active'));btn.classList.add('active');loadLeaderboard()}

// ── CALENDAR ──
let calYear=new Date().getFullYear(),calMonth=new Date().getMonth()+1;
async function loadCalendar(){
 if(memoryMode==='friends')return;
 topBar.start();
 const lbl=document.getElementById('cal-month-label');
 if(lbl)lbl.textContent=new Date(calYear,calMonth-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'});
 try{
  const res=await fetch(`${API}/snaps/my-calendar?year=${calYear}&month=${calMonth}`,{headers:Auth.headers()});
  const data=await res.json();renderCal(data.snaps||[]);renderMosaic(data.snaps||[]);
 }catch{renderCal([])}
 topBar.done();
}
function changeMonth(d){
 calMonth+=d;if(calMonth>12){calMonth=1;calYear++}if(calMonth<1){calMonth=12;calYear--}
 if(memoryMode!=='friends')loadCalendar();
}
function renderCal(snaps){
 const grid=document.getElementById('cal-grid');if(!grid)return;
 const w=grid.parentElement?.offsetWidth||grid.offsetWidth;if(w)grid.style.width=w+'px';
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
 const me=await ensureCurrentUser();
 const u=username?{username}:(me||Auth.getUser());if(!u?.username){topBar.done();showToast('Please sign in again');return}
 try{
  const res=await fetch(`${API}/users/${u.username}`,{headers:Auth.headers()});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  renderProfile(data);
  const me=Auth.getUser();
  if(data.user?.id!==me?.id)fetch(`${API}/users/${data.user.id}/view`,{method:'POST',headers:Auth.headers()}).catch(()=>{});
 }catch(e){showToast('Could not load profile');console.error(e)}
 topBar.done();
}
function viewProfile(un){
 document.querySelectorAll('.overlay.open').forEach(o=>o.classList.remove('open'));
 document.body.style.overflow='';
 switchTab('profile');loadProfile(un);
}
function renderProfile(data){
 const{user,streak,snapCount,followers,isFollowing,canView,snaps,loveCount,viewCount,iLoved,followStatus}=data;
 const me=Auth.getUser();const isMe=me&&me.id===user.id;
 currentProfileUserId=user.id;
 const av=document.getElementById('profile-av');
 renderAvatarEl(av,user);if(av)av.className=`profile-av av${avIdx(user.id)}`;
 const nameEl=document.getElementById('profile-name');if(nameEl)nameEl.textContent=user.username;
 const handleEl=document.getElementById('profile-handle');
 if(handleEl)handleEl.innerHTML='@'+esc(user.username)+(data.is_online?'<span class="profile-online-badge"> ● Active</span>':(user.last_seen?'<span class="profile-lastseen"> · Last seen '+timeAgo(user.last_seen)+'</span>':''));
 const sb=document.getElementById('profile-streak-badge');if(sb)sb.textContent=`🔥 ${streak?.current||0} day`;
 const sn=document.getElementById('stat-snaps');if(sn)sn.textContent=snapCount||0;
 const sf=document.getElementById('stat-friends');if(sf)sf.textContent=followers||0;
 const st=document.getElementById('stat-streak');if(st)st.textContent=`${streak?.current||0}🔥`;
 const noteBanner=document.getElementById('profile-bio-banner');const noteText=document.getElementById('profile-bio-text');
 if(user.profile_note&&noteBanner&&noteText){noteText.textContent=user.profile_note;noteBanner.style.display='block';}
 else if(noteBanner)noteBanner.style.display='none';
 const loveBtn=document.getElementById('profile-love-btn');
 const loveCount2=document.getElementById('profile-love-count');if(loveCount2)loveCount2.textContent=loveCount||0;
 const statLoves=document.getElementById('stat-loves');if(statLoves)statLoves.textContent=loveCount||0;
 if(loveBtn){if(isMe)loveBtn.style.display='none';else{loveBtn.style.display='flex';loveBtn.classList.toggle('loved',!!iLoved);}}
 const viewCount2=document.getElementById('profile-view-count');if(viewCount2)viewCount2.textContent=viewCount||0;
 const acts=document.getElementById('profile-acts');
 if(acts){
  if(isMe){acts.innerHTML=`<button class="btn-ghost-sm" onclick="triggerAvatarUpload()">Change Photo</button>`;}
  else{let bTxt='Add Friend',bCls='btn-primary';if(followStatus==='pending'){bTxt='Requested';bCls='btn-outline'}else if(isFollowing){bTxt='Friends ✓';bCls='btn-friends'}
   acts.innerHTML=`<button class="${bCls}" style="width:auto;padding:9px 20px;font-size:13px;min-width:auto" data-uid="${user.id}" onclick="toggleFollow(this)">${bTxt}</button><button class="btn-ghost-sm" onclick="openDM(${user.id},'${esc(user.username)}')">Message</button>`;
  }
 }
 const editBtn=document.querySelector('.edit-profile-btn');if(editBtn)editBtn.style.display=isMe?'':'none';
 const avEditIcon=document.querySelector('.profile-av-edit');if(avEditIcon)avEditIcon.style.display=isMe?'flex':'none';
 const grid=document.getElementById('profile-grid');if(!grid)return;
 if(!canView){grid.innerHTML='<div class="empty" style="grid-column:1/-1"><div class="empty-icon">🔒</div><p>This profile is private.</p></div>';return;}
 if(!snaps?.length){grid.innerHTML='<div class="empty" style="grid-column:1/-1"><p>No snaps yet.</p></div>';return;}
 grid.innerHTML=snaps.map((s,i)=>{
  storeSnap(s);
  const img=s.image_url?`<img src="${esc(s.image_url)}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0" loading="lazy">`:`<div class="img-${gradClass(s.id)}" style="width:100%;height:100%;position:absolute;inset:0"></div>`;
  const del=isMe?`<button class="pgrid-delete" onclick="event.stopPropagation();deleteSnap(${s.id},this)">🗑</button>`:'';
  return`<div class="pgrid-item" style="animation-delay:${i*.03}s;position:relative" onclick="openLightboxById(${s.id})">${img}<div class="pgrid-date">${s.snap_date?.slice(5)||''}</div>${del}</div>`;
 }).join('');
 const fab=document.getElementById('profile-fire-fab');const fabTxt=document.getElementById('profile-fire-fab-text');
 if(fab&&fabTxt){const sv=streak?.current||0;fab.style.display=sv>0?'flex':'none';fabTxt.textContent=`🔥 ${sv} day${sv!==1?'s':''}`;}
}
async function toggleProfileLove(){
 if(!currentProfileUserId)return;
 try{
  const res=await fetch(`${API}/users/${currentProfileUserId}/love`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  const btn=document.getElementById('profile-love-btn');if(btn)btn.classList.toggle('loved',data.loved);
  const lc=document.getElementById('profile-love-count');if(lc)lc.textContent=data.love_count;
   const statLoves=document.getElementById('stat-loves');if(statLoves)statLoves.textContent=data.love_count;
  showToast(data.loved?'Loved! ❤️':'Love removed');
 }catch(e){showToast(e.message||'Could not react')}
}
async function toggleFollow(btn){
 const uid=btn.dataset.uid;
 try{
  const res=await fetch(`${API}/users/${uid}/follow`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();
  if(!data.following&&data.status==='pending'){btn.textContent='Requested';btn.className='btn-outline';btn.style.cssText='width:auto;padding:9px 20px;font-size:13px;min-width:auto';showToast('Friend request sent! 🤝');}
  else if(!data.following&&!data.status){btn.textContent='Add Friend';btn.className='btn-primary';btn.style.cssText='width:auto;padding:9px 20px;font-size:13px;min-width:auto';showToast('Unfollowed');}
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

// ── SEARCH ──
let searchTimer;
function onSearchInput(e){clearTimeout(searchTimer);const q=e.target.value.trim();if(!q){document.getElementById('search-results').innerHTML='';return}searchTimer=setTimeout(()=>doSearch(q),350);}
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
    <div class="search-av av${avIdx(u.id)}">${(u.username||'?')[0].toUpperCase()}</div>
    <div class="search-info"><div class="search-name">${esc(u.username)}</div><div class="search-bio">${esc(u.bio||'No bio')} · 🔥${u.streak||0}d</div></div>
    <button class="${btnCls}" onclick="event.stopPropagation();toggleFollowById(this,${u.id})">${btnTxt}</button>
   </div>`;
  }).join('');
 }catch{el.innerHTML='<div class="empty"><p>Search failed.</p></div>'}
}
async function toggleFollowById(btn,uid){
 try{
  const res=await fetch(`${API}/users/${uid}/follow`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();
  if(data.status==='pending'){btn.textContent='Requested';btn.className='add-friend-btn pending';showToast('Friend request sent! 🤝');}
  else if(!data.following){btn.textContent='Add';btn.className='add-friend-btn';showToast('Unfollowed');}
 }catch{showToast('Could not update')}
}

// ── SETTINGS ──
function initSettings(){
 const u=Auth.getUser();if(!u)return;
 initThemeToggle();
 const iLbl=document.getElementById('identity-val-label');if(iLbl)iLbl.textContent=(u.full_name||u.username||'-')+' · @'+(u.username||'');
 const pLbl=document.getElementById('privacy-val-label');if(pLbl)pLbl.textContent={public:'Public',friends:'Friends only',private:'Private'}[u.profile_lock||'public']||'Public';
 const noteEl=document.getElementById('profile-note-input');if(noteEl)noteEl.value=u.profile_note||'';
}
async function saveProfileNote(){
 const note=document.getElementById('profile-note-input').value.trim().slice(0,120);
 try{
  const res=await fetch(`${API}/users/me/profile`,{method:'PATCH',headers:Auth.headers(),body:JSON.stringify({profile_note:note})});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  Auth.save(Auth.getToken(),{...Auth.getUser(),...data.user});showToast('Bio saved! ✅');
 }catch(err){showToast(err.message)}
}
function openPrivacySettings(){
 const u=Auth.getUser();const lock=u?.profile_lock||'public';
 openModal(`<h3 class="modal-title">Profile Privacy</h3>
  <p class="modal-sub">Who can see your profile?</p>
  <div class="privacy-opts">
   <label class="privacy-opt"><input type="radio" name="lock" value="public" ${lock==='public'?'checked':''}> 🌍 Public</label>
   <label class="privacy-opt"><input type="radio" name="lock" value="friends" ${lock==='friends'?'checked':''}> 👥 Friends only</label>
   <label class="privacy-opt"><input type="radio" name="lock" value="private" ${lock==='private'?'checked':''}> 🔒 Private</label>
  </div>
  <button class="btn-primary full" style="margin-top:1rem" onclick="savePrivacy()">Save</button>`);
}
async function savePrivacy(){
 const lock=document.querySelector('input[name="lock"]:checked')?.value||'public';
 try{
  const res=await fetch(`${API}/users/me/profile`,{method:'PATCH',headers:Auth.headers(),body:JSON.stringify({profile_lock:lock})});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  Auth.save(Auth.getToken(),{...Auth.getUser(),...data.user});closeModal();
  const lbl=document.getElementById('privacy-val-label');if(lbl)lbl.textContent={public:'Public',friends:'Friends only',private:'Private'}[lock]||lock;
  showToast('Privacy updated! ✅');
 }catch(err){showToast(err.message)}
}
function openEditIdentity(){
 const u=Auth.getUser();
 openModal(`<h3 class="modal-title">Name & Username</h3>
  <label style="font-size:12px;color:var(--t3);display:block;margin-bottom:4px;margin-top:12px">Full Name</label>
  <input id="identity-name" class="field" value="${esc(u?.full_name||'')}">
  <label style="font-size:12px;color:var(--t3);display:block;margin-bottom:4px;margin-top:12px">Username</label>
  <input id="identity-username" class="field" value="${esc(u?.username||'')}">
  <p id="identity-err" style="color:var(--rose);font-size:13px;min-height:18px;margin-top:6px"></p>
  <button class="btn-primary full" style="margin-top:.5rem" onclick="saveIdentity()">Save</button>`);
}
async function saveIdentity(){
 const full_name=document.getElementById('identity-name')?.value.trim()||'';
 const username=document.getElementById('identity-username')?.value.trim()||'';
 const errEl=document.getElementById('identity-err');if(errEl)errEl.textContent='';
 try{
  const res=await fetch(`${API}/auth/me/identity`,{method:'PATCH',headers:Auth.headers(),body:JSON.stringify({full_name,username})});
  const data=await res.json();if(!res.ok)throw new Error(data.error||'Failed');
  Auth.save(Auth.getToken(),{...Auth.getUser(),...data.user});
  updateSidebarUser();closeModal();showToast('Updated! ✅');
 }catch(err){if(errEl)errEl.textContent=err.message;else showToast(err.message);}
}

// ── MESSAGES / DM ──
let currentDMUser=null,dmPollTimer=null,messageRealtimeTimer=null;
function renderMessageBadges(unreadCount){
 const badge=document.getElementById('msg-badge');const mbadge=document.getElementById('mnav-msg-badge');
 if(badge){badge.classList.add('dot-only');badge.textContent='';badge.style.display=unreadCount?'block':'none';}
 if(mbadge)mbadge.style.display=unreadCount?'block':'none';
}
async function openDM(userId,username,avatarUrl=''){
 currentDMUser={id:userId,username,avatar_url:avatarUrl||''};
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
 if(avatarUrl){av.innerHTML=`<img src="${mediaUrl(avatarUrl)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" alt="avatar">`;}
 const streakEl=document.getElementById('dm-head-streak');if(streakEl){streakEl.textContent='';streakEl.style.color='var(--t3)';}
 fetch(`${API}/users/${userId}`,{headers:Auth.headers()}).then(r=>r.json()).then(d=>{
  if(d.user?.avatar_url){
   currentDMUser.avatar_url=d.user.avatar_url;
   av.innerHTML=`<img src="${mediaUrl(d.user.avatar_url)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" alt="avatar">`;
  }
  const ls=d.user?.last_seen;const online=d.user?.is_online||d.is_online;
  dmStatusText=online?'● Active now':(ls?'Last seen '+timeAgo(ls):'');
  if(streakEl){streakEl.textContent=dmStatusText;streakEl.style.color=online?'var(--green)':'var(--t3)';}
 }).catch(()=>{});
 await loadDMThread(userId);
 const inp=document.getElementById('dm-input');
 if(inp){
  inp.removeEventListener('input',handleDmInputTyping);
  inp.addEventListener('input',handleDmInputTyping);
 }
}
function closeDM(){
 if(typingActive){typingActive=false;sendTypingState(false);}
 if(typingStopTimer){clearTimeout(typingStopTimer);typingStopTimer=null;}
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
    const myAv=me?.avatar_url?`<img src="${mediaUrl(me.avatar_url)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`:(me?.username||'?')[0].toUpperCase();
    const theirAv=currentDMUser?.avatar_url?`<img src="${mediaUrl(currentDMUser.avatar_url)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`:(currentDMUser?.username||'?')[0].toUpperCase();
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
 const myAv=me?.avatar_url?`<img src="${mediaUrl(me.avatar_url)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`:(me?.username||'?')[0].toUpperCase();
 const el=document.getElementById('dm-messages');
 el.insertAdjacentHTML('beforeend',`<div class="dm-msg mine"><div class="dm-msg-av av${avIdx(me?.id||0)}">${myAv}</div><div class="dm-bubble-wrap"><div class="dm-bubble">${esc(text)}</div><div class="dm-time">just now</div></div></div>`);
 el.scrollTop=el.scrollHeight;
 try{
  const res=await fetch(`${API}/messages/${currentDMUser.id}`,{method:'POST',headers:Auth.headers(),body:JSON.stringify({text})});
  const data=await res.json();if(data.is_request)showToast('Message sent as a request');
  if(typingActive){typingActive=false;sendTypingState(false);}
  loadConversationsEnhanced(true);loadSnapFriends(true);
 }catch{showToast('Could not send')}
}
function dmKeydown(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendDM()}}

// ── CONVERSATIONS ──
async function loadConversationsEnhanced(silent=false){
 if(!silent)topBar.start();
 const el=document.getElementById('conversations-list');
 if(!silent)el.innerHTML='<div class="loading"></div>';el.style.display='flex';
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
  html+=`<div class="convo-item ${c.unread?'unread':''}" style="animation-delay:${i*.04}s" onclick="openDM(${c.partner_id},'${esc(c.partner_name)}','${esc(c.partner_avatar_url||'')}')">
   <div style="position:relative"><div class="convo-av av${avIdx(c.partner_id)}">${c.partner_avatar_url?`<img src="${esc(mediaUrl(c.partner_avatar_url))}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" onerror="this.remove()">`:(c.partner_name||'?')[0].toUpperCase()}</div>${isOnline?'<div style="position:absolute;bottom:0;right:0;width:9px;height:9px;background:var(--green);border-radius:50%;border:2px solid var(--bg)"></div>':''}</div>
    <div class="convo-info"><div class="convo-name">${esc(c.partner_name)}</div><div class="convo-last">${esc(c.last_message||'')}</div>${lastSeenTxt?`<div class="convo-last-seen">${lastSeenTxt}</div>`:''}</div>
    ${c.unread?`<div class="convo-badge">${c.unread}</div>`:''}
   </div>`;
  });}
  el.innerHTML=html;
  renderMessageBadges(totalUnread);
 }catch{el.innerHTML='<div class="empty"><p>Could not load messages.</p></div>';}
 if(!silent)topBar.done();
}
async function refreshMessagingRealtime(){}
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
async function declineMsgRequest(id){try{await fetch(`${API}/messages/requests/${id}/decline`,{method:'POST',headers:Auth.headers()});closeModal();loadMessageRequestCount();loadFreqBadge();}catch{showToast('Failed')}}
async function blockUser(userId,username){
 if(!confirm(`Block @${username}?`))return;
 try{const res=await fetch(`${API}/users/${userId}/block`,{method:'POST',headers:Auth.headers()});if(res.ok){showToast(`@${username} blocked`);closeDM();}}catch{showToast('Could not block')}
}

// ── NOTIFICATIONS ──
async function loadNotifCount(){
 try{
  const res=await fetch(`${API}/users/me/notifications`,{headers:Auth.headers()});
  const data=await res.json();const unread=(data.notifications||[]).filter(n=>!n.read);
  unread.forEach(n=>{if(!_lastNotifIds.has(n.id)){_lastNotifIds.add(n.id);sendPushNotif('MemorySnap',`${n.actor_name||'Someone'} ${n.type==='like'?'liked your snap':n.type==='friend_request'?'sent you a friend request':n.type==='friend_accepted'?'accepted your friend request':n.type==='direct_snap'?'sent you a snap':'sent you a notification'}`)}});
  localStorage.setItem('ms_seen_notifs',JSON.stringify([..._lastNotifIds].slice(-100)));
  const cnt=unread.length;
  ['notif-dot','notif-dot-home'].forEach(id=>{const el=document.getElementById(id);if(el)el.style.display=cnt?'block':'none';});
 }catch{}
}
async function openNotifications(){
 const overlay=document.getElementById('notif-overlay');
 const body=document.getElementById('notif-panel-body');
 if(!overlay||!body)return;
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
  if(!notes.length){body.innerHTML='<div class="empty" style="padding:3rem;text-align:center"><div class="empty-icon">🔔</div><p>No notifications yet.</p></div>';topBar.done();return;}
  body.innerHTML=notes.map(n=>{
   const lbl={like:'liked your snap',comment:`commented: "${esc(n.text||'')}"`,friend_request:'sent you a friend request',friend_accepted:'accepted your friend request 🎉',profile_love:'loved your profile',buddy_snap:'snapped today 🔥',direct_snap:'sent you a snap 📸'}[n.type]||'sent you a notification';
   const acted=(JSON.parse(localStorage.getItem('ms_accepted_reqs')||'[]')).includes(n.actor_id)||(JSON.parse(localStorage.getItem('ms_declined_reqs')||'[]')).includes(n.actor_id);
   const actBtns=n.type==='friend_request'&&!acted
    ?`<div class="notif-item-actions">
       <button class="notif-accept-btn" onclick="acceptFriendReqFromNotif(${n.actor_id},'${esc(n.actor_name)}')">Accept</button>
       <button class="notif-decline-btn" onclick="declineFriendReqFromNotif(${n.actor_id})">Decline</button>
      </div>`:'';
   return`<div class="notif-item ${n.read?'':'unread'}">
    <span class="notif-item-icon">${icons[n.type]||'🔔'}</span>
    <div class="notif-item-body">
     <div class="notif-item-text"><strong>${esc(n.actor_name||'Someone')}</strong> ${lbl}</div>
     <div class="notif-item-time">${timeAgo(n.created_at)}</div>
     ${actBtns}
    </div>
   </div>`;
  }).join('');
 }catch{body.innerHTML='<div class="empty"><p>Could not load.</p></div>';}
 topBar.done();
}
function closeNotifications(){
 const overlay=document.getElementById('notif-overlay');
 if(overlay)overlay.classList.remove('open');
 document.body.style.overflow='';
}

// ── FRIEND REQUESTS PANEL ──
async function openFriendRequests(){
 const overlay=document.getElementById('freq-overlay');
 const body=document.getElementById('freq-panel-body');
 if(!overlay||!body)return;
 overlay.classList.add('open');
 document.body.style.overflow='hidden';
 body.innerHTML='<div class="loading"></div>';
 topBar.start();
 try{
  const [reqRes,suggRes]=await Promise.all([
   fetch(`${API}/users/friend-requests`,{headers:Auth.headers()}),
   fetch(`${API}/snaps/discover`,{headers:Auth.headers()})
  ]);
  const reqData=await reqRes.json();
  const suggData=await suggRes.json();
  const requests=reqData.requests||[];
  const suggestions=(suggData.accounts||[]).slice(0,8);
  let html='';
  if(requests.length){
   html+=`<div class="freq-section-label">Incoming Requests (${requests.length})</div>`;
   html+=requests.map(r=>`
    <div class="freq-req-item">
     <div class="freq-req-av av${avIdx(r.follower_id)}" onclick="closeFriendRequests();viewProfile('${esc(r.username)}')">${(r.username||'?')[0].toUpperCase()}</div>
     <div class="freq-req-info">
      <div class="freq-req-name" onclick="closeFriendRequests();viewProfile('${esc(r.username)}')">${esc(r.username)}</div>
      <div class="freq-req-time">${timeAgo(r.created_at)}</div>
     </div>
     <div class="freq-req-btns">
      <button class="freq-accept-btn" onclick="acceptFreqReq(${r.follower_id},'${esc(r.username)}',this)">Accept</button>
      <button class="freq-decline-btn" onclick="declineFreqReq(${r.follower_id},this)">Decline</button>
     </div>
    </div>`).join('');
  } else {
   html+=`<div class="empty" style="padding:2rem;text-align:center"><p>No pending requests.</p></div>`;
  }
  if(suggestions.length){
   html+=`<div class="freq-section-label" style="margin-top:8px">People You May Know</div>`;
   html+=`<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:0 18px 18px">${suggestions.map(u=>`
    <div class="sugg-card" onclick="closeFriendRequests();viewProfile('${esc(u.username)}')">
     <div class="sugg-av av${avIdx(u.id)}">${(u.username||'?')[0].toUpperCase()}</div>
     <div class="sugg-name">${esc(u.username)}</div>
     <div class="sugg-streak">🔥${u.streak||0}d</div>
     <button class="sugg-add-btn" onclick="event.stopPropagation();_suggAdd(this,${u.id})">Add</button>
    </div>`).join('')}</div>`;
  }
  body.innerHTML=html;
  // Update badge
  const badge=document.getElementById('freq-badge');
  if(badge)badge.style.display=requests.length?'block':'none';
 }catch{body.innerHTML='<div class="empty"><p>Could not load.</p></div>';}
 topBar.done();
}
function closeFriendRequests(){
 const overlay=document.getElementById('freq-overlay');
 if(overlay)overlay.classList.remove('open');
 document.body.style.overflow='';
}
async function acceptFreqReq(id,name,btn){
 try{
  const res=await fetch(`${API}/users/friend-requests/${id}/accept`,{method:'POST',headers:Auth.headers()});
  if(!res.ok){const d=await res.json().catch(()=>({}));throw new Error(d.error||'Failed');}
  btn.closest('.freq-req-item')?.remove();
  showToast(`You and ${name} are now friends! 🎉`);
  loadHome();
  loadFreqBadge();
 }catch(e){showToast(e.message||'Failed')}
}
async function declineFreqReq(id,btn){
 try{
  const res=await fetch(`${API}/users/friend-requests/${id}/decline`,{method:'POST',headers:Auth.headers()});
  if(!res.ok){const d=await res.json().catch(()=>({}));throw new Error(d.error||'Failed');}
  btn.closest('.freq-req-item')?.remove();
  showToast('Request declined');
  loadFreqBadge();
 }catch(e){showToast(e.message||'Failed')}
}
async function loadFreqBadge(){
 try{
  const res=await fetch(`${API}/users/friend-requests`,{headers:Auth.headers()});
  const data=await res.json();
  const count=(data.requests||[]).length;
  const badge=document.getElementById('freq-badge');
  if(badge)badge.style.display=count?'block':'none';
 }catch{}
}
async function acceptFriendReqFromNotif(followerId,followerName){
 try{
  const res=await fetch(`${API}/users/friend-requests/${followerId}/accept`,{method:'POST',headers:Auth.headers()});
  if(!res.ok){const d=await res.json().catch(()=>({}));throw new Error(d.error||'Failed');}
  const accepted=JSON.parse(localStorage.getItem('ms_accepted_reqs')||'[]');
  if(!accepted.includes(followerId)){accepted.push(followerId);localStorage.setItem('ms_accepted_reqs',JSON.stringify(accepted));}
  closeNotifications();showToast(`You and ${followerName} are now friends! 🎉`);loadHome();loadFreqBadge();
 }catch(e){showToast(e.message||'Failed')}
}
async function declineFriendReqFromNotif(followerId){
 try{
  const res=await fetch(`${API}/users/friend-requests/${followerId}/decline`,{method:'POST',headers:Auth.headers()});
  if(!res.ok){const d=await res.json().catch(()=>({}));throw new Error(d.error||'Failed');}
  const declined=JSON.parse(localStorage.getItem('ms_declined_reqs')||'[]');
  if(!declined.includes(followerId)){declined.push(followerId);localStorage.setItem('ms_declined_reqs',JSON.stringify(declined));}
  closeNotifications();showToast('Request declined');loadFreqBadge();
 }catch(e){showToast(e.message||'Failed')}
}

// ── LIGHTBOX ──
let _lboxReadOnly=false;
function openLightbox(snap,opts){
 if(!snap)return;storeSnap(snap);
 _lboxReadOnly=!!(opts&&opts.readOnly);
 const me=Auth.getUser();const lb=document.getElementById('lightbox');
 const imgWrap=document.getElementById('lightbox-img');
 if(imgWrap){
  // remove old image, keep top-bar and caption overlay
  [...imgWrap.childNodes].filter(n=>n.tagName==='IMG'||(n.nodeType===1&&n.className&&n.className.includes('img-'))).forEach(n=>n.remove());
  const imgEl=document.createElement(snap.image_url?'img':'div');
  if(snap.image_url){imgEl.src=snap.image_url;imgEl.alt='snap';imgEl.style.cssText='width:100%;height:100%;object-fit:contain;display:block';}
  else{imgEl.className='img-'+gradClass(snap.id);imgEl.style.cssText='width:100%;height:100%';}
  imgWrap.insertBefore(imgEl,imgWrap.firstChild);
 }
 // Populate avatar, name, date in top bar
 // If snap lacks username (e.g. from profile grid), try to get from current profile
 const _snapUser = snap.username || (currentProfileUserId && document.getElementById('profile-name')?.textContent) || '';
 const avEl=document.getElementById('lb-av');
 if(avEl){
  avEl.className=`lbox-av av${avIdx(snap.user_id||0)}`;
  if(snap.avatar_url){avEl.innerHTML=`<img src="${mediaUrl(snap.avatar_url)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;}
  else{avEl.textContent=(_snapUser||'?')[0].toUpperCase();}
 }
 const nameEl=document.getElementById('lb-name');if(nameEl)nameEl.textContent=_snapUser;
 const dateEl=document.getElementById('lb-date');if(dateEl)dateEl.textContent=timeAgo(snap.created_at)||(snap.snap_date||'');
 const capEl=document.getElementById('lb-caption');if(capEl){capEl.textContent=snap.caption||'';capEl.style.display=snap.caption?'block':'none';}
 const likeBtn=document.getElementById('lb-like-btn');if(likeBtn)likeBtn.dataset.snap=snap.id;
 const likeIcon=document.getElementById('lb-like-icon');if(likeIcon)likeIcon.style.color=snap.liked_by_me?'var(--rose)':'rgba(255,255,255,0.6)';
 if(likeBtn)likeBtn.classList.toggle('loved',!!snap.liked_by_me);
 const likeCount=document.getElementById('lb-like-count');if(likeCount)likeCount.textContent=snap.like_count||0;
 const cmtB=document.getElementById('lbox-comment-btn');
 if(_lboxReadOnly){if(likeBtn)likeBtn.style.display='none';if(cmtB)cmtB.style.display='none';}
 else{if(likeBtn)likeBtn.style.display='';if(cmtB)cmtB.style.display='';}
 const addRow=document.getElementById('lb-add-profile-row');
 if(addRow){const own=me&&snap.user_id===me.id&&snap.is_direct;addRow.style.display=own?'block':'none';}
 lb.classList.add('open');document.body.style.overflow='hidden';
}
function openLightboxById(id){
 const s=getSnap(id);if(s){openLightbox(s);return}
 fetch(`${API}/snaps/${id}`,{headers:Auth.headers()}).then(r=>r.json()).then(d=>{if(d.snap)openLightbox(d.snap)}).catch(()=>showToast('Could not load snap'));
}
function closeLightbox(){document.getElementById('lightbox').classList.remove('open');document.body.style.overflow='';}
async function toggleLbLike(btn){
 const snapId=btn.dataset.snap;
 try{
  const res=await fetch(`${API}/snaps/${snapId}/like`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  const li=document.getElementById('lb-like-icon');if(li)li.style.color=data.liked?'var(--rose)':'rgba(255,255,255,0.6)';
  btn.classList.toggle('loved',data.liked);
  document.getElementById('lb-like-count').textContent=data.like_count;
 }catch{showToast('Could not like')}
}
function openSnapProfile(){const snap=getSnap(parseInt(document.getElementById('lb-like-btn')?.dataset.snap));if(snap?.username)viewProfile(snap.username);}
function shareSnap(snapId){const url=`${window.location.origin}/?snap=${snapId}`;if(navigator.share)navigator.share({title:'MemorySnap',url}).catch(()=>{});else navigator.clipboard.writeText(url).then(()=>showToast('Link copied!')).catch(()=>showToast('Could not copy'));}
function downloadSnapImage(){const snap=getSnap(parseInt(document.getElementById('lb-like-btn')?.dataset.snap));if(!snap?.image_url){showToast('No image');return;}const a=document.createElement('a');a.href=snap.image_url;a.download='memorysnap.jpg';a.click();}
async function addSnapToProfile(){
 const snapId=document.getElementById('lb-like-btn').dataset.snap;
 const btn=document.getElementById('lb-add-profile-btn');btn.disabled=true;btn.textContent='Adding…';
 try{const res=await fetch(`${API}/snaps/${snapId}/add-to-profile`,{method:'POST',headers:Auth.headers()});const data=await res.json();if(!res.ok)throw new Error(data.error);showToast('Added! ✅');document.getElementById('lb-add-profile-row').style.display='none';}
 catch(err){showToast(err.message||'Failed')}finally{btn.disabled=false;btn.textContent='＋ Add to Profile';}
}

// ── COMMENTS ──
let commentModalSnapId=null,commentReplyTo=null;
async function openCommentModal(snapId){
 commentModalSnapId=snapId;commentReplyTo=null;
 const modal=document.getElementById('comment-modal');const list=document.getElementById('cmt-modal-list');
 list.innerHTML='<div class="loading"></div>';modal.classList.add('open');modal.style.zIndex='1200';
 document.body.style.overflow='hidden';
 const banner=document.getElementById('cmt-reply-banner');if(banner)banner.style.display='none';
 await refreshComments(snapId);
}
async function refreshComments(snapId){
 const list=document.getElementById('cmt-modal-list');
 try{
  const res=await fetch(`${API}/snaps/${snapId}/comments`,{headers:Auth.headers()});
  const data=await res.json();
  if(!data.comments?.length){list.innerHTML='<div class="empty" style="padding:2rem;text-align:center"><p>No comments yet. Be the first!</p></div>';return;}
  const me=Auth.getUser();const roots=data.comments.filter(c=>!c.parent_id);const byParent={};
  data.comments.filter(c=>c.parent_id).forEach(c=>{if(!byParent[c.parent_id])byParent[c.parent_id]=[];byParent[c.parent_id].push(c);});
  list.innerHTML=roots.map(c=>buildCommentItem(c,byParent,me,snapId,false)).join('');
  list.scrollTop=list.scrollHeight;
 }catch{list.innerHTML='<div class="empty"><p>Could not load comments.</p></div>'}
}
function buildCommentItem(c,byParent,me,snapId,isReply){
 const replies=(byParent[c.id]||[]).map(r=>buildCommentItem(r,byParent,me,snapId,true)).join('');
 return`<div class="cmt-modal-item ${isReply?'cmt-reply':''}">
  <div class="cmt-modal-av av${avIdx(c.user_id||0)}" onclick="closeCommentModal();viewProfile('${esc(c.username)}')" style="cursor:pointer">${(c.username||'?')[0].toUpperCase()}</div>
  <div class="cmt-modal-text">
   <div class="cmt-modal-name" onclick="closeCommentModal();viewProfile('${esc(c.username)}')" style="cursor:pointer;font-weight:700">${esc(c.username)}</div>
   <div class="cmt-modal-msg">${esc(c.text)}</div>
   <div class="cmt-modal-actions">
    <span class="cmt-modal-time">${timeAgo(c.created_at)}</span>
    <button class="cmt-like-btn ${c.liked_by_me?'liked':''}" onclick="toggleCommentLike(${c.id},${snapId},this)"><i class="fa-solid fa-heart"></i> ${c.like_count||0}</button>
    ${!isReply?`<button class="cmt-reply-btn" onclick="setCommentReply(${c.id},'@${esc(c.username)}')">Reply</button>`:''}
   </div>
   ${replies?`<div class="cmt-replies">${replies}</div>`:''}
  </div>
 </div>`;
}
function setCommentReply(parentId,username){
 commentReplyTo=parentId;const banner=document.getElementById('cmt-reply-banner');
 if(banner){banner.textContent='Replying to '+username+' (tap to cancel)';banner.style.display='block';banner.onclick=clearReplyBanner;}
 const inp=document.getElementById('cmt-modal-input');if(inp){inp.focus();inp.placeholder='Reply…';}
}
function clearReplyBanner(){commentReplyTo=null;const b=document.getElementById('cmt-reply-banner');if(b)b.style.display='none';const i=document.getElementById('cmt-modal-input');if(i)i.placeholder='Add a comment…';}
async function submitModalComment(){
 if(!commentModalSnapId)return;
 const inp=document.getElementById('cmt-modal-input');const text=inp.value.trim();if(!text)return;
 inp.value='';const body={text};if(commentReplyTo)body.parent_id=commentReplyTo;clearReplyBanner();
 try{
  const res=await fetch(`${API}/snaps/${commentModalSnapId}/comments`,{method:'POST',headers:Auth.headers(),body:JSON.stringify(body)});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  await refreshComments(commentModalSnapId);
 }catch(err){showToast(err.message||'Could not post')}
}
async function toggleCommentLike(cid,snapId,btn){
 try{
  const res=await fetch(`${API}/snaps/${snapId}/comments/${cid}/like`,{method:'POST',headers:Auth.headers()});
  const data=await res.json();btn.classList.toggle('liked',data.liked);btn.innerHTML=`<i class="fa-solid fa-heart"></i> ${data.like_count}`;
 }catch{showToast('Could not like')}
}
function closeCommentModal(){document.getElementById('comment-modal').classList.remove('open');document.body.style.overflow='';commentModalSnapId=null;commentReplyTo=null;}

// ── SNAP POST ──
let selectedFiles=[],selectedExpiry='never',snapMode='profile',stfSelectedFriends=new Set(),stfAllFriends=[];
function handleFileSelect(e){Array.from(e.target.files).forEach(f=>{if(f.type.startsWith('image/'))addPreview(f)});e.target.value='';}
function addPreview(file){
 selectedFiles.push(file);
 document.getElementById('camera-idle').style.display='none';document.getElementById('camera-previews').style.display='block';
 const container=document.getElementById('snap-previews');const wrap=document.createElement('div');wrap.className='preview-thumb-wrap';
 const idx=selectedFiles.length-1;const img=document.createElement('img');const url=URL.createObjectURL(file);img.src=url;img.onload=()=>URL.revokeObjectURL(url);
 const rm=document.createElement('button');rm.className='preview-remove';rm.innerHTML='✕';rm.onclick=()=>{selectedFiles.splice(idx,1);wrap.remove();if(!selectedFiles.length)clearSnapForm();};
 wrap.appendChild(img);wrap.appendChild(rm);container.appendChild(wrap);
}
function clearSnapForm(){
 snapMode='profile';setSnapMode('profile');stfSelectedFriends=new Set();selectedFiles=[];selectedExpiry='never';
 document.getElementById('snap-previews').innerHTML='';document.getElementById('camera-previews').style.display='none';document.getElementById('camera-idle').style.display='flex';
 document.getElementById('file-camera').value='';document.getElementById('file-gallery').value='';document.getElementById('caption-input').value='';
}
function setSnapMode(mode){
 snapMode=mode;
 document.getElementById('opt-profile')?.classList.toggle('active',mode==='profile');
 document.getElementById('opt-friends')?.classList.toggle('active',mode==='friends');
 const panel=document.getElementById('send-to-friends-panel');if(panel)panel.style.display=mode==='friends'?'block':'none';
 if(mode==='friends'&&!stfAllFriends.length)loadStfFriends();
}
async function loadStfFriends(){
 try{const res=await fetch(`${API}/users/friends`,{headers:Auth.headers()});const data=await res.json();stfAllFriends=data.friends||[];renderStfList(stfAllFriends);}catch{}
}
function renderStfList(friends){
 const el=document.getElementById('stf-friend-list');if(!el)return;
 if(!friends.length){el.innerHTML='<div class="empty" style="padding:1rem"><p>No friends yet.</p></div>';return;}
 el.innerHTML=friends.map(f=>`<div class="send-friend-item ${stfSelectedFriends.has(f.id)?'selected':''}" onclick="toggleStfFriend(this,${f.id})"><div class="send-friend-check">${stfSelectedFriends.has(f.id)?'✓':''}</div><div class="send-friend-av av${avIdx(f.id)}">${(f.username||'?')[0].toUpperCase()}</div><div class="send-friend-name">${esc(f.username)}</div></div>`).join('');
}
function toggleStfFriend(el,id){el.classList.toggle('selected');if(el.classList.contains('selected'))stfSelectedFriends.add(id);else stfSelectedFriends.delete(id);const c=el.querySelector('.send-friend-check');if(c)c.textContent=el.classList.contains('selected')?'✓':'';}
function toggleStfSelectAll(cb){if(cb.checked)stfSelectedFriends=new Set(stfAllFriends.map(f=>f.id));else stfSelectedFriends=new Set();renderStfList(stfAllFriends);}
function filterStfFriends(e){const q=e.target.value.toLowerCase();renderStfList(q?stfAllFriends.filter(f=>f.username.toLowerCase().includes(q)):stfAllFriends);}
function compressImage(file,maxPx=1200,q=0.82){return new Promise(res=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{URL.revokeObjectURL(url);let{width:w,height:h}=img;if(w<=maxPx&&h<=maxPx){res(file);return}const r=Math.min(maxPx/w,maxPx/h);w=Math.round(w*r);h=Math.round(h*r);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);c.toBlob(b=>res(new File([b],file.name,{type:'image/jpeg'})),'image/jpeg',q);};img.src=url;});}
async function postSnap(){
 if(!selectedFiles.length){showToast('Add at least one photo 📸');return;}
 if(snapMode==='friends'){if(!stfSelectedFriends.size){showToast('Select at least one friend');return;}await postSnapToFriends();return;}
 const caption=document.getElementById('caption-input').value.trim();
 const privacy=document.getElementById('snap-privacy')?.value||'friends';
 const btn=document.getElementById('post-snap-btn');btn.disabled=true;btn.textContent='Posting…';topBar.start();
 try{
  const compressed=await Promise.all(selectedFiles.map(f=>compressImage(f)));
  const fd=new FormData();compressed.forEach(f=>fd.append('photo',f));fd.append('caption',caption);fd.append('privacy',privacy);fd.append('expiry',selectedExpiry);
  const res=await fetch(`${API}/snaps`,{method:'POST',headers:{'Authorization':`Bearer ${Auth.getToken()}`},body:fd});
  const data=await res.json();if(!res.ok)throw new Error(data.error||'Upload failed');
  if(data.streak){localStorage.setItem('ms_streak',JSON.stringify(data.streak));updateSidebarUser();showToast(`Snap posted! 🔥${data.streak.current} day streak!`);}else showToast('Snap posted! ✅');
  clearSnapForm();setTimeout(()=>switchTab('home'),1200);
 }catch(err){showToast(err.message||'Upload failed')}
 finally{btn.disabled=false;btn.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="22 2 15 22 11 13 2 9 22 2"/></svg> Post Snap';topBar.done();}
}
async function postSnapToFriends(){
 const caption=document.getElementById('caption-input').value.trim();
 const btn=document.getElementById('post-snap-btn');btn.disabled=true;btn.textContent='Sending…';topBar.start();
 try{
  const compressed=await Promise.all(selectedFiles.map(f=>compressImage(f)));let sent=0;
  for(const fid of stfSelectedFriends){const fd=new FormData();compressed.forEach(f=>fd.append('photo',f));fd.append('caption',caption||'📸');fd.append('direct_to',fid);const res=await fetch(`${API}/snaps`,{method:'POST',headers:{'Authorization':`Bearer ${Auth.getToken()}`},body:fd});if(res.ok)sent++;}
  showToast(`Sent to ${sent} friend${sent!==1?'s':''}! 📸`);clearSnapForm();stfSelectedFriends=new Set();setSnapMode('profile');setTimeout(()=>switchTab('home'),1200);
 }catch(err){showToast(err.message||'Failed')}
 finally{btn.disabled=false;btn.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="22 2 15 22 11 13 2 9 22 2"/></svg> Post Snap';topBar.done();}
}

// ── DIRECT SNAP ──
let directSnapTargetId=null,directSnapFile=null;
function openDirectSnapModal(friendId,friendName){
 directSnapTargetId=friendId;directSnapFile=null;
 document.getElementById('dsnap-target-name').textContent=`@${friendName}`;
 document.getElementById('dsnap-caption').value='';
 document.getElementById('dsnap-idle').style.display='flex';document.getElementById('dsnap-preview').style.display='none';
 document.getElementById('dsnap-file').value='';document.getElementById('dsnap-gallery').value='';
 const modal=document.getElementById('direct-snap-modal');modal.classList.add('open');modal.style.zIndex='6000'; // FIX 2
}
function closeDirectSnap(){const m=document.getElementById('direct-snap-modal');if(m){m.classList.remove('open');}directSnapTargetId=null;directSnapFile=null;}
function handleDSnapFile(e){const f=e.target.files[0];if(!f)return;directSnapFile=f;const url=URL.createObjectURL(f);document.getElementById('dsnap-img').src=url;document.getElementById('dsnap-idle').style.display='none';document.getElementById('dsnap-preview').style.display='block';e.target.value='';}
function clearDSnap(){directSnapFile=null;document.getElementById('dsnap-idle').style.display='flex';document.getElementById('dsnap-preview').style.display='none';}
async function sendDirectSnap(){
 if(!directSnapFile){showToast('Add a photo first 📸');return;}if(!directSnapTargetId)return;
 const caption=document.getElementById('dsnap-caption').value.trim();
 const btn=document.getElementById('dsnap-send-btn');btn.disabled=true;btn.textContent='Sending…';topBar.start();
 try{
  const compressed=await compressImage(directSnapFile);const fd=new FormData();fd.append('photo',compressed);fd.append('caption',caption||'📸');fd.append('direct_to',directSnapTargetId);
  const res=await fetch(`${API}/snaps`,{method:'POST',headers:{'Authorization':`Bearer ${Auth.getToken()}`},body:fd});const data=await res.json();if(!res.ok)throw new Error(data.error||'Failed');
  showToast('Snap sent! 📸');closeDirectSnap();
 }catch(err){showToast(err.message||'Failed to send')}
 finally{btn.disabled=false;btn.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round"><polyline points="22 2 15 22 11 13 2 9 22 2"/></svg> Send Snap';topBar.done();}
}

// ── MEMORY THREAD ──
let memoryThreadFriendId=null,memoryThreadFriendName='';
let mthYear=new Date().getFullYear(),mthMonth=new Date().getMonth()+1;
let mthDirectSnaps=[];
async function openMemoryThread(friendId,friendName){
 memoryThreadFriendId=friendId;memoryThreadFriendName=friendName;
 mthYear=new Date().getFullYear();mthMonth=new Date().getMonth()+1;
 document.getElementById('mth-title').textContent=friendName+"'s Snaps";
 const calGrid=document.getElementById('mth-cal-grid');const calHead=document.querySelector('.mth-cal-header');const mthNav=document.querySelector('.mth-month-nav');
 if(calGrid)calGrid.style.display='';if(calHead)calHead.style.display='';if(mthNav)mthNav.style.display='';
 const dp=document.getElementById('mth-day-snaps');if(dp){dp.style.display='none';dp.classList.remove('mth-fullscreen');}
 document.getElementById('memory-thread-modal').classList.add('open');document.body.style.overflow='hidden';
 await loadMthSnaps();
}
async function loadMthSnaps(){
 const grid=document.getElementById('mth-cal-grid');if(grid)grid.innerHTML='<div class="loading" style="grid-column:1/-1;padding:2rem"></div>';
 const lbl=document.getElementById('mth-month-label');if(lbl)lbl.textContent=new Date(mthYear,mthMonth-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'});
 try{
  const res=await fetch(`${API}/snaps/direct-thread/${memoryThreadFriendId}`,{headers:Auth.headers()});
  const data=await res.json();mthDirectSnaps=data.snaps||[];mthDirectSnaps.forEach(s=>storeSnap(s));renderMthCal();
 }catch(e){if(grid)grid.innerHTML='<div class="empty" style="grid-column:1/-1"><p>Could not load snaps.</p></div>';}
}
function renderMthCal(){
 const grid=document.getElementById('mth-cal-grid');if(!grid)return;
 const w=grid.parentElement?.offsetWidth||grid.offsetWidth;if(w)grid.style.width=w+'px';
 const prefix=`${mthYear}-${String(mthMonth).padStart(2,'0')}`;
 const map={};mthDirectSnaps.filter(s=>s.snap_date?.startsWith(prefix)).forEach(s=>{if(!map[s.snap_date])map[s.snap_date]=[];map[s.snap_date].push(s);});
 const firstDay=new Date(mthYear,mthMonth-1,1).getDay();const daysInMonth=new Date(mthYear,mthMonth,0).getDate();const today=new Date().toISOString().slice(0,10);
 let h='';for(let i=0;i<firstDay;i++)h+='<div class="cday empty"></div>';
 for(let d=1;d<=daysInMonth;d++){
  const ds=`${mthYear}-${String(mthMonth).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  const snaps=map[ds]||[];const hasSnap=snaps.length>0;const future=ds>today;const isToday=ds===today;
  const firstImg=snaps.find(s=>s.image_url);
  const cls='cday'+(future?' future':hasSnap?' has-snap':' no-snap')+(isToday?' today':'');
  const bg=firstImg?`style="background-image:url('${esc(firstImg.image_url)}');background-size:cover;background-position:center"`:hasSnap?`style="background:linear-gradient(135deg,var(--acc),var(--acc2))"`:'';
  const oc=hasSnap?`onclick="openMthDaySnaps('${ds}',${snaps.length})"`:'' ;
  const cnt=snaps.length>1?`<div class="mth-snap-count">${snaps.length}</div>`:'';
  h+=`<div class="${cls}" ${bg} ${oc} style="position:relative"><span class="cday-n">${d}</span>${cnt}</div>`;
 }
 grid.innerHTML=h;
}
function changeMthMonth(d){
 mthMonth+=d;if(mthMonth>12){mthMonth=1;mthYear++}if(mthMonth<1){mthMonth=12;mthYear--}
 const dp=document.getElementById('mth-day-snaps');if(dp){dp.style.display='none';dp.classList.remove('mth-fullscreen');}
 renderMthCal();
}
function openMthDaySnaps(date,count){
 const snaps=mthDirectSnaps.filter(s=>s.snap_date===date);if(!snaps.length)return;
 document.getElementById('mth-day-label').textContent=new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
 const listEl=document.getElementById('mth-day-snaps-list');const me=Auth.getUser();
 listEl.innerHTML=snaps.map(s=>{
  const isMe=me&&String(s.user_id)===String(me.id);const side=isMe?'mine':'theirs';
  const label=isMe?'You':esc(memoryThreadFriendName);
  const img=s.image_url?`<img class="mth-snap-img" src="${esc(s.image_url)}" alt="snap" onclick="openLightbox(getSnap(${s.id}),{readOnly:true})" loading="lazy">`:`<div class="mth-snap-ph img-${gradClass(s.id)}" onclick="openLightbox(getSnap(${s.id}),{readOnly:true})"></div>`;
  const av=`<div class="mth-snap-av av${avIdx(s.user_id||0)}">${label[0].toUpperCase()}</div>`;
  return`<div class="mth-snap-bubble ${side}">${side==='theirs'?av:''}<div>${img}<div class="mth-snap-time">${label} · ${timeAgo(s.created_at)}</div></div>${side==='mine'?av:''}</div>`;
 }).join('');
 const panel=document.getElementById('mth-day-snaps');panel.style.display='flex';panel.classList.add('mth-fullscreen');listEl.scrollTop=listEl.scrollHeight;
}
function closeMthDaySnaps(){const p=document.getElementById('mth-day-snaps');if(p){p.style.display='none';p.classList.remove('mth-fullscreen');}}

// FIX 3: closeMemoryThread goes straight back — no double-click
function closeMemoryThread(){
 document.getElementById('memory-thread-modal').classList.remove('open');
 document.body.style.overflow='';
 // Restore hidden elements
 const calGrid=document.getElementById('mth-cal-grid');const calHead=document.querySelector('.mth-cal-header');const mthNav=document.querySelector('.mth-month-nav');const mthMainHead=document.querySelector('#memory-thread-modal .mth-head');
 if(calGrid)calGrid.style.display='';if(calHead)calHead.style.display='';if(mthNav)mthNav.style.display='';if(mthMainHead)mthMainHead.style.display='';
 // Restore mth-day-snaps-head to original (back→closeMthDaySnaps, date label)
 const snapHead=document.querySelector('.mth-day-snaps-head');
 if(snapHead){snapHead.innerHTML='<button class="back-btn" onclick="closeMthDaySnaps()"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="15 18 9 12 15 6"/></svg></button><span id="mth-day-label" style="font-size:14px;font-weight:600;color:var(--t1)"></span>';}
 const dp=document.getElementById('mth-day-snaps');if(dp){dp.style.display='none';dp.classList.remove('mth-fullscreen');}
}

async function handleMthCam(e){const f=e.target.files[0];if(!f||!memoryThreadFriendId)return;e.target.value='';const dm=document.getElementById('direct-snap-modal');if(dm)dm.style.zIndex='6000';openDirectSnapModal(memoryThreadFriendId,memoryThreadFriendName);setTimeout(()=>{directSnapFile=f;const url=URL.createObjectURL(f);document.getElementById('dsnap-img').src=url;document.getElementById('dsnap-idle').style.display='none';document.getElementById('dsnap-preview').style.display='block';},80);}

// ── OPEN SNAP CHAT FULL ──
async function openSnapChatFull(friendId,friendName){
 memoryThreadFriendId=friendId;memoryThreadFriendName=friendName;

 const modal=document.getElementById('memory-thread-modal');
 modal.classList.add('open');document.body.style.overflow='hidden';

 // Hide calendar + main head entirely in snap-chat mode
 ['mth-cal-grid'].forEach(id=>{const el=document.getElementById(id);if(el)el.style.display='none';});
 ['.mth-cal-header','.mth-month-nav','#memory-thread-modal .mth-head'].forEach(sel=>{
  const el=document.querySelector(sel);if(el)el.style.display='none';
 });

 // Show the day-snaps panel as full view
 const dayPanel=document.getElementById('mth-day-snaps');
 const listEl=document.getElementById('mth-day-snaps-list');
 if(dayPanel){dayPanel.style.display='flex';dayPanel.classList.add('mth-fullscreen');}

 // Replace the day-snaps header: back→closeMemoryThread, show friend avatar+name
 const snapHead=document.querySelector('.mth-day-snaps-head');
 if(snapHead){
  const fi=avIdx(friendId);
  snapHead.innerHTML=`<button class="back-btn" onclick="closeMemoryThread()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="15 18 9 12 15 6"/></svg></button><div style="display:flex;align-items:center;gap:9px;flex:1;min-width:0"><div class="av${fi}" style="width:32px;height:32px;border-radius:50%;overflow:hidden;border:1.5px solid var(--bd2);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;flex-shrink:0;color:var(--t1)">${esc(friendName)[0].toUpperCase()}</div><span style="font-size:15px;font-weight:700;color:var(--t1);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(friendName)}</span></div>`;
 }

 if(listEl)listEl.innerHTML='<div class="loading"></div>';
 try{
  const res=await fetch(`${API}/snaps/direct-thread/${friendId}`,{headers:Auth.headers()});
  const data=await res.json();mthDirectSnaps=data.snaps||[];mthDirectSnaps.forEach(s=>storeSnap(s));
  const me=Auth.getUser();
  if(!mthDirectSnaps.length){if(listEl)listEl.innerHTML='<div class="empty" style="padding:2rem;text-align:center"><p>No snaps yet! Tap the camera to send one 📸</p></div>';return;}
  let html='';let lastDate='';
  mthDirectSnaps.forEach(s=>{
   if(s.snap_date!==lastDate){
    const lbl=new Date(s.snap_date+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
    html+=`<div class="mth-date-sep">${lbl}</div>`;
    lastDate=s.snap_date;
   }
   const isMe=me&&String(s.user_id)===String(me.id);const side=isMe?'mine':'theirs';
   const img=s.image_url
    ?`<img class="mth-snap-img" src="${esc(s.image_url)}" alt="snap" onclick="openLightbox(getSnap(${s.id}),{readOnly:true})" loading="lazy">`
    :`<div class="mth-snap-ph img-${gradClass(s.id)}" onclick="openLightbox(getSnap(${s.id}),{readOnly:true})"></div>`;
   // FIX 1: avatar FIRST in DOM so row-reverse puts it on the RIGHT for mine
   let avHtml='';
   if(isMe){
    const myUser=Auth.getUser();
    const myAvInner=myUser?.avatar_url
       ?`<img src="${mediaUrl(myUser.avatar_url)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`
     :(myUser?.username||'?')[0].toUpperCase();
    avHtml=`<div class="mth-snap-av av${avIdx(myUser?.id||0)}">${myAvInner}</div>`;
   } else {
    avHtml=`<div class="mth-snap-av av${avIdx(friendId)}">${esc(friendName)[0].toUpperCase()}</div>`;
   }
   // Avatar always FIRST, content SECOND — row-reverse handles right placement for mine
   html+=`<div class="mth-snap-bubble ${side}">${avHtml}<div>${img}<div class="mth-snap-time">${timeAgo(s.created_at)}</div></div></div>`;
  });
  if(listEl){listEl.innerHTML=html;listEl.scrollTop=listEl.scrollHeight;}
 }catch(e){if(listEl)listEl.innerHTML='<div class="empty"><p>Could not load.</p></div>';console.error(e);}
}

async function openTodayThread(friendId,friendName){openSnapChatFull(friendId,friendName);}

// ── AUTH HANDLERS ──
function showAuthModal(tab='login'){document.getElementById('auth-modal').classList.add('open');switchAuthTab(tab);showAuthView('main');}
function hideAuthModal(){document.getElementById('auth-modal').classList.remove('open');document.getElementById('auth-error').textContent='';}
function switchAuthTab(tab){document.querySelectorAll('.auth-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));document.getElementById('form-login').style.display=tab==='login'?'flex':'none';document.getElementById('form-register').style.display=tab==='register'?'flex':'none';}
function showAuthView(v){document.getElementById('auth-main-view').style.display=v==='main'?'block':'none';document.getElementById('auth-forgot-view').style.display=v==='forgot'?'block':'none';const o=document.getElementById('auth-otp-view');if(o)o.style.display=v==='otp'?'block':'none';}
function setAuthError(m){document.getElementById('auth-error').textContent=m||'';}
function handleLogout(){
 window.__msManualLogout=true;
 clearAppIntervals();
 Auth.clear();
 navigate('splash');
 showToast('Signed out 👋');
 setTimeout(()=>{window.__msManualLogout=false;},1200);
}

async function handleLogin(e){
 e.preventDefault();const email=document.getElementById('login-email').value.trim();const pass=document.getElementById('login-pass').value;
 const btn=document.getElementById('login-btn');btn.disabled=true;btn.textContent='Signing in…';setAuthError('');
 try{
  const res=await fetch(`${API}/auth/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:pass})});
  const data=await res.json();if(!res.ok)throw new Error(data.error||'Login failed');
  Auth.save(data.token,data.user);if(data.streak)localStorage.setItem('ms_streak',JSON.stringify(data.streak));
  hideAuthModal();navigate('app');
 }catch(err){setAuthError(err.message)}
 finally{btn.disabled=false;btn.textContent='Sign In';}
}
async function handleRegister(e){
 e.preventDefault();const username=document.getElementById('reg-username').value.trim();const email=document.getElementById('reg-email').value.trim();
 const pass=document.getElementById('reg-pass').value;const fullname=document.getElementById('reg-fullname')?.value.trim()||'';
 const btn=document.getElementById('reg-btn');btn.disabled=true;btn.textContent='Creating…';setAuthError('');
 try{
  const res=await fetch(`${API}/auth/register`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,email,password:pass,full_name:fullname})});
  const data=await res.json();if(!res.ok)throw new Error(data.error||'Registration failed');
  Auth.save(data.token,data.user);hideAuthModal();navigate('app');
 }catch(err){setAuthError(err.message)}
 finally{btn.disabled=false;btn.textContent='Create Account';}
}
async function handleForgotPassword(e){
 e.preventDefault();const email=document.getElementById('forgot-email').value.trim();
 const btn=document.getElementById('forgot-btn');btn.disabled=true;btn.textContent='Sending…';
 try{
  const res=await fetch(`${API}/auth/forgot-password`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});
  const data=await res.json();if(!res.ok)throw new Error(data.error);
  const msg=document.getElementById('forgot-msg');if(msg)msg.textContent='Reset link sent! Check your inbox.';
  if(data._dev_link)console.log('DEV reset:',data._dev_link);
 }catch(err){const msg=document.getElementById('forgot-msg');if(msg)msg.textContent=err.message;}
 finally{btn.disabled=false;btn.textContent='Send Reset Link';}
}
async function handleVerifyOTP(e){e.preventDefault();}
async function resendOTP(){}

// ── SNAP THREAD MODAL ──
async function openSnapThread(friendId,friendName){
 const modal=document.getElementById('snap-thread-modal');
 document.getElementById('st-title').textContent=`📸 ${friendName}`;
 const list=document.getElementById('snap-thread-list');list.innerHTML='<div class="loading"></div>';modal.classList.add('open');
 try{
  const now=new Date();
  const [myRes,theirRes]=await Promise.all([
   fetch(`${API}/snaps/my-calendar?year=${now.getFullYear()}&month=${now.getMonth()+1}`,{headers:Auth.headers()}),
   fetch(`${API}/snaps/user-recent/${friendId}`,{headers:Auth.headers()})
  ]);
  const myData=await myRes.json();const theirData=await theirRes.json();
  const mySnaps=myData.snaps||[];const theirSnaps=theirData.snaps||[];const days={};
  mySnaps.forEach(s=>{storeSnap(s);if(!days[s.snap_date])days[s.snap_date]={mine:[],theirs:[]};days[s.snap_date].mine.push(s);});
  theirSnaps.forEach(s=>{storeSnap(s);if(!days[s.snap_date])days[s.snap_date]={mine:[],theirs:[]};days[s.snap_date].theirs.push(s);});
  const sortedDays=Object.keys(days).sort().reverse();
  if(!sortedDays.length){list.innerHTML='<div class="empty"><p>No snaps shared yet.</p></div>';return;}
  list.innerHTML=sortedDays.slice(0,30).map(date=>{
   const{mine,theirs}=days[date];const allSnaps=[...theirs.map(s=>({...s,who:friendName})),...mine.map(s=>({...s,who:'You'}))];
   const snapHtml=allSnaps.map(s=>{const img=s.image_url?`<img src="${esc(s.image_url)}" style="width:100%;aspect-ratio:1;object-fit:cover;display:block">`:`<div class="img-${gradClass(s.id)}" style="width:100%;aspect-ratio:1"></div>`;return`<div class="st-snap-item" onclick="openLightbox(getSnap(${s.id}))">${img}<div class="st-snap-who">${esc(s.who)}</div></div>`;}).join('');
   const label=new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
   return`<div class="st-day"><div class="st-day-header">${label}</div><div class="st-day-snaps">${snapHtml}</div></div>`;
  }).join('');
 }catch(e){list.innerHTML='<div class="empty"><p>Could not load.</p></div>';console.error(e);}
}
function closeSnapThread(){document.getElementById('snap-thread-modal').classList.remove('open');}

// ── MISC ──
function buildFriendRow(f,i,todaySnap){
 const ai=avIdx(f.id);const ringHtml=(f.streak||0)>0?`<div class="${todaySnap?'ring-green':'ring-gold'}"></div>`:'';
 const statusCls=todaySnap?'friend-status snapped':'friend-status waiting';const statusTxt=todaySnap?'Snapped today ✓':'Waiting for snap…';
 const onlineDot=f.is_online?'<div class="friend-online-dot"></div>':'';
 return`<div class="friend-row" style="animation-delay:${i*.04}s" onclick="openSnapChatFull(${f.id},'${esc(f.username)}')">
  <div class="friend-av-wrap"><div class="friend-av av${ai}" style="position:relative">${ringHtml}${(f.username||'?')[0].toUpperCase()}${onlineDot}</div><div class="friend-streak-sub">🔥${f.streak||0}d</div></div>
  <div class="friend-info"><div class="friend-name">${esc(f.username)}</div><div class="${statusCls}">${statusTxt}</div></div>
  <div class="friend-right">${todaySnap?`<div class="friend-right-btns"><button class="friend-open-snap-btn" onclick="event.stopPropagation();openSnapChatFull(${f.id},'${esc(f.username)}')">Open</button><button class="friend-today-btn" onclick="event.stopPropagation();openSnapChatFull(${f.id},'${esc(f.username)}')">Today</button></div>`:`<button class="friend-memory-btn" onclick="event.stopPropagation();openMemoryThread(${f.id},'${esc(f.username)}')">Memory</button>`}</div>
 </div>`;
}
async function requestCameraPermission(){if(!navigator.mediaDevices?.getUserMedia)return;try{await navigator.mediaDevices.getUserMedia({video:true});}catch{}}
function registerPW(){if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeCommentModal();closeLightbox();closeModal();hideAuthModal();closeSnapThread();closeDirectSnap();closeMemoryThread();closeMthDaySnaps();}});
