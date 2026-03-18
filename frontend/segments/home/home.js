// ═══ home.js ═══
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
 // Friends stories — show those who snapped in last 24h
 const storiesHTML=friends.map(f=>{
  const snaps=snapsByUser[f.id]||[];
  const todaySnap=snaps.find(s=>s.snap_date===today&&!s.is_direct);
  const initials=(f.username||'?')[0].toUpperCase();
  const hasSnap=!!todaySnap;
  return`<div class="story-item" onclick="${hasSnap?`openLightboxById(${todaySnap.id})`:`openMemoryThread(${f.id},'${esc(f.username)}')`}">
   <div class="story-ring${hasSnap?'':' unseen'}"><div class="story-av av${avIdx(f.id)}">${initials}${hasSnap&&todaySnap.image_url?`<img src="${esc(todaySnap.image_url)}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0;border-radius:50%" onerror="this.remove()">`||'':''}</div></div>
   <span class="story-name">${esc(f.username)}</span></div>`;
 }).join('');
 row.innerHTML=myStory+storiesHTML;
}

function buildFeedCard(s,i){
 if(!s)return'';
 const img=s.image_url?`<img src="${esc(s.image_url)}" alt="snap" loading="lazy">`
  :`<div class="img-${gradClass(s.id)}" style="width:100%;height:100%"></div>`;
 const initials=(s.username||'?')[0].toUpperCase();
 return`<div class="feed-post-card" style="animation-delay:${i*.06}s">
  <div class="feed-card-img" onclick="openLightboxById(${s.id})">${img}<div class="feed-card-overlay"></div>
   <div class="feed-card-bottom"><div class="feed-card-user">
    <div class="feed-card-av av${avIdx(s.user_id)}" onclick="event.stopPropagation();viewProfile('${esc(s.username)}')">${initials}</div>
    <div><div class="feed-card-name">${esc(s.username)}</div><div class="feed-card-time">${timeAgo(s.created_at)}</div></div>
    <div class="feed-card-streak">🔥${s.streak||0}d</div>
   </div></div></div>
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

