// ═══ core.js ═══
// -- TOP DROPDOWN --
function toggleTopDropdown(){document.getElementById('top-dropdown-wrap')?.classList.toggle('open')}

// -- PUSH NOTIFICATIONS --
async function requestPushPermission(){if(!('Notification' in window))return;if(Notification.permission==='default')await Notification.requestPermission()}

function sendPushNotif(title,body){if(Notification.permission!=='granted')return;try{if('serviceWorker' in navigator&&navigator.serviceWorker.controller){navigator.serviceWorker.ready.then(reg=>reg.showNotification(title,{body,icon:'/icons/icon-192.png',badge:'/icons/icon-192.png',vibrate:[200,100,200]})).catch(()=>new Notification(title,{body,icon:'/icons/icon-192.png'}))}else{new Notification(title,{body,icon:'/icons/icon-192.png'})}}catch{}}

function renderAvatarEl(el,user){
 if(!el)return;
 if(user?.avatar_url){el.innerHTML=`<img src="${user.avatar_url}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" alt="avatar">`;el.style.backgroundImage='';}
 else{el.textContent=(user?.username||'?')[0].toUpperCase()}
}

// ── UTILS ──
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}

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

function storeSnap(s){if(s?.id)snapStore.set(s.id,s);return s}

function getSnap(id){return snapStore.get(parseInt(id))}

function gradClass(id){return GRAD[(id||0)%GRAD.length]}

function avIdx(id){return((id||0)%6)+1}

// ── THEME ──
function getTheme(){return document.documentElement.getAttribute('data-theme')||'dark'}

function setTheme(t){document.documentElement.setAttribute('data-theme',t);localStorage.setItem('ms_theme',t);const m=document.getElementById('theme-color-meta');if(m)m.content=t==='light'?'#F5F2EE':'#07080F'}

function toggleTheme(btn){const n=getTheme()==='dark'?'light':'dark';setTheme(n);if(btn)btn.classList.toggle('on',n==='dark')}

function initThemeToggle(){const btn=document.getElementById('dark-mode-toggle');if(btn)btn.classList.toggle('on',getTheme()==='dark')}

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

function switchTab(tab){
 document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
 document.querySelectorAll('.slink,.mnav').forEach(l=>l.classList.toggle('active',l.dataset.tab===tab));
 const el=document.getElementById('tab-'+tab);if(el)el.classList.add('active');
 if(TAB_ACTIONS[tab])TAB_ACTIONS[tab]();
}

// ── INIT ──
async function initApp(){
 setDateLabels();updateSidebarUser();loadNotifCount();initThemeToggle();initLang();
 switchTab('home');registerPW();requestPushPermission();requestCameraPermission();
 fetch(API+'/users/me/activity',{method:'POST',headers:Auth.headers()}).catch(()=>{});
 setInterval(()=>fetch(API+'/users/me/activity',{method:'POST',headers:Auth.headers()}).catch(()=>{}),120000);
 setInterval(loadNotifCount,30000);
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

function registerPW(){if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});}

async function requestCameraPermission(){if(!navigator.mediaDevices?.getUserMedia)return;try{await navigator.mediaDevices.getUserMedia({video:true});}catch{}}

function compressImage(file,maxPx=1200,q=0.82){return new Promise(res=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{URL.revokeObjectURL(url);let{width:w,height:h}=img;if(w<=maxPx&&h<=maxPx){res(file);return}const r=Math.min(maxPx/w,maxPx/h);w=Math.round(w*r);h=Math.round(h*r);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);c.toBlob(b=>res(new File([b],file.name,{type:'image/jpeg'})),'image/jpeg',q);};img.src=url;});}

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

