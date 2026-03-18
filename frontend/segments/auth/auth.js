// ═══ auth.js ═══
// ── AUTH HANDLERS ──
function showAuthModal(tab='login'){document.getElementById('auth-modal').classList.add('open');switchAuthTab(tab);showAuthView('main');}

function hideAuthModal(){document.getElementById('auth-modal').classList.remove('open');document.getElementById('auth-error').textContent='';}

function switchAuthTab(tab){document.querySelectorAll('.auth-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));document.getElementById('form-login').style.display=tab==='login'?'flex':'none';document.getElementById('form-register').style.display=tab==='register'?'flex':'none';}

function showAuthView(v){document.getElementById('auth-main-view').style.display=v==='main'?'block':'none';document.getElementById('auth-forgot-view').style.display=v==='forgot'?'block':'none';const o=document.getElementById('auth-otp-view');if(o)o.style.display=v==='otp'?'block':'none';}

function setAuthError(m){document.getElementById('auth-error').textContent=m||'';}

function handleLogout(){Auth.clear();navigate('splash');showToast('Signed out 👋');}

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

