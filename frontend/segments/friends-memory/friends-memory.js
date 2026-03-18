// ═══ friends-memory.js ═══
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
 document.getElementById('memory-thread-modal').classList.remove('open');document.body.style.overflow='';
 const calGrid=document.getElementById('mth-cal-grid');const calHead=document.querySelector('.mth-cal-header');const mthNav=document.querySelector('.mth-month-nav');
 if(calGrid)calGrid.style.display='';if(calHead)calHead.style.display='';if(mthNav)mthNav.style.display='';
 const dp=document.getElementById('mth-day-snaps');if(dp){dp.style.display='none';dp.classList.remove('mth-fullscreen');}
 const header=document.getElementById('msg-tab-header');if(header)header.style.display='';
 const snapPanel=document.getElementById('snap-panel');if(snapPanel)snapPanel.style.display='block';
 const chatPanel=document.getElementById('chat-panel');if(chatPanel)chatPanel.style.display='none';
 const dmThread=document.getElementById('dm-thread');if(dmThread)dmThread.style.display='none';
 document.querySelectorAll('.sc-tab').forEach(b=>b.classList.remove('active'));
 const st=document.getElementById('sc-tab-snap');if(st)st.classList.add('active');
}

async function handleMthCam(e){const f=e.target.files[0];if(!f||!memoryThreadFriendId)return;e.target.value='';const dm=document.getElementById('direct-snap-modal');if(dm)dm.style.zIndex='6000';openDirectSnapModal(memoryThreadFriendId,memoryThreadFriendName);setTimeout(()=>{directSnapFile=f;const url=URL.createObjectURL(f);document.getElementById('dsnap-img').src=url;document.getElementById('dsnap-idle').style.display='none';document.getElementById('dsnap-preview').style.display='block';},80);}

