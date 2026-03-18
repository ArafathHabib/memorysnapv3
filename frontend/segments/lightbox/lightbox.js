// ═══ lightbox.js ═══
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
 // FIX 1: populate avatar, name, date
 const avEl=document.getElementById('lb-av');
 if(avEl){avEl.className=`lbox-av av${avIdx(snap.user_id||0)}`;if(snap.avatar_url){avEl.innerHTML=`<img src="${snap.avatar_url}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;}else{avEl.textContent=(snap.username||'?')[0].toUpperCase();}}
 const nameEl=document.getElementById('lb-name');if(nameEl)nameEl.textContent=snap.username||'';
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
  <div class="cmt-modal-av av${avIdx(c.user_id||0)}">${(c.username||'?')[0].toUpperCase()}</div>
  <div class="cmt-modal-text">
   <div class="cmt-modal-name">${esc(c.username)}</div>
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

