// auth.js — MemorySnap v2 — complete rewrite with OTP login + register verification
const API = window.location.origin + '/api';

/* ── PAGE VISIBILITY ── */
function showApp() {
  const splash = document.getElementById('page-splash');
  const app    = document.getElementById('page-app');
  if (splash) { splash.style.display = 'none'; splash.classList.remove('active'); }
  if (app)    { app.style.display    = 'block'; app.classList.add('active'); }
}
function showSplash() {
  const splash = document.getElementById('page-splash');
  const app    = document.getElementById('page-app');
  if (splash) { splash.style.display = 'flex'; splash.classList.add('active'); }
  if (app)    { app.style.display    = 'none'; app.classList.remove('active'); }
}

/* ── XSS ── */
function esc(s) {
  return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}

/* ── AUTH STORE ── */
const Auth = {
  getToken:   () => localStorage.getItem('ms_token'),
  getUser:    () => JSON.parse(localStorage.getItem('ms_user') || 'null'),
  isLoggedIn: () => !!localStorage.getItem('ms_token'),
  save(token, user) { localStorage.setItem('ms_token', token); localStorage.setItem('ms_user', JSON.stringify(user)); },
  clear()    { localStorage.removeItem('ms_token'); localStorage.removeItem('ms_user'); localStorage.removeItem('ms_streak'); },
  headers()  { return { 'Content-Type': 'application/json', 'Authorization': `Bearer ${Auth.getToken()}` }; }
};

/* ── GLOBAL 401 INTERCEPTOR ── */
const _origFetch = window.fetch.bind(window);
window.fetch = async function(url, opts) {
  const res = await _origFetch(url, opts);
  if (res.status === 401 && typeof url === 'string' && url.includes('/api/')) {
    const clone = res.clone();
    const body  = await clone.json().catch(() => ({}));
    const safe  = ['/auth/login','/auth/register','/auth/google','/auth/forgot',
                   '/auth/send-otp','/auth/verify-otp','/auth/send-reg-otp','/auth/verify-reg-otp'];
    if (!safe.some(p => url.includes(p))) {
      if (typeof window.clearAppIntervals === 'function') {
        window.clearAppIntervals();
      }
      Auth.clear();
      // ← KEY FIX: don't show "session expired" toast on manual logout
      if (!window.__msManualLogout) {
        showToastTop('Session expired — please sign in again', 'error');
      }
      setTimeout(() => { showSplash(); if (typeof showAuthModal === 'function') showAuthModal('login'); }, 900);
    }
    return new Response(JSON.stringify(body), { status: 401, headers: { 'Content-Type': 'application/json' } });
  }
  return res;
};

/* ── PREMIUM TOP TOAST ── */
function showToastTop(msg, type = 'info') {
  // Remove existing toasts
  document.querySelectorAll('.toast-top').forEach(t => t.remove());

  const icons = { success: '✓', error: '✗', info: '●', love: '♥', snap: '📸' };
  const colors = {
    success: 'var(--green)',
    error:   'var(--rose)',
    info:    'var(--acc)',
    love:    '#FB7185',
    snap:    'var(--acc)'
  };
  const icon  = icons[type]  || icons.info;
  const color = colors[type] || colors.info;

  const toast = document.createElement('div');
  toast.className = 'toast-top';
  toast.innerHTML = `
    <div class="toast-top-inner" style="--toast-color:${color}">
      <span class="toast-top-icon">${icon}</span>
      <span class="toast-top-msg">${esc(msg)}</span>
      <div class="toast-top-bar"></div>
    </div>`;
  document.body.appendChild(toast);

  // Animate in
  requestAnimationFrame(() => toast.classList.add('show'));

  // Bar animation
  const bar = toast.querySelector('.toast-top-bar');
  if (bar) {
    bar.style.transition = 'width 3s linear';
    requestAnimationFrame(() => { requestAnimationFrame(() => { bar.style.width = '0%'; }); });
  }

  // Remove after 3s
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 350);
  }, 3000);
}

// Keep old showToast working (used in app.js)
function showToast(msg) { showToastTop(msg, 'info'); }
function showToastGlobal(msg) { showToastTop(msg, 'info'); }

/* ── LAUNCH APP ── */
function launchApp() {
  window.__msAuthBootHandled = true;
  window.__msAppVisible = true;
  showApp();
  if (typeof initApp === 'function') initApp();
  else setTimeout(() => { if (typeof initApp === 'function') initApp(); }, 60);
}

/* ── AUTH MODAL ── */
function showAuthModal(tab = 'login') {
  document.getElementById('auth-modal').classList.add('open');
  switchAuthTab(tab);
  showAuthView('main');
}
function hideAuthModal() {
  document.getElementById('auth-modal').classList.remove('open');
  const e = document.getElementById('auth-error'); if (e) e.textContent = '';
  showAuthView('main');
  _otpEmail = null; _pendingRegData = null;
}
function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  const fl = document.getElementById('form-login');    if (fl) fl.style.display = tab === 'login'    ? 'flex' : 'none';
  const fr = document.getElementById('form-register'); if (fr) fr.style.display = tab === 'register' ? 'flex' : 'none';
}
function showAuthView(view) {
  ['main','forgot','otp'].forEach(v => {
    const el = document.getElementById('auth-' + v + '-view');
    if (el) el.style.display = v === view ? 'block' : 'none';
  });
}

/* ── OTP STATE ── */
let _otpEmail    = null;  // for login OTP
let _otpType     = 'login'; // 'login' | 'register'
let _pendingRegData = null; // pending register payload

/* ── LOGIN: Step 1 — send OTP ── */
async function handleLogin(e) {
  e.preventDefault();
  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-pass').value;
  const btn      = document.getElementById('login-btn');
  const errEl    = document.getElementById('auth-error');
  errEl.textContent = '';
  btn.textContent = 'Sending code…'; btn.disabled = true;
  try {
    const res  = await _origFetch(`${API}/auth/send-otp`, {
      method: 'POST', headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    _otpEmail = email;
    _otpType  = 'login';
    // Show message and dev hint
    const lbl = document.getElementById('otp-email-label');
    if (lbl) lbl.textContent = data.message || `Code sent to ${email}`;
    const hint = document.getElementById('otp-dev-hint');
    if (hint) { hint.textContent = data._dev_otp ? `Dev mode — code: ${data._dev_otp}` : ''; hint.style.display = data._dev_otp ? 'block' : 'none'; }
    const otpErr = document.getElementById('otp-error'); if (otpErr) otpErr.textContent = '';
    const otpInp = document.getElementById('otp-input');  if (otpInp) otpInp.value = '';
    const otpBtn = document.getElementById('otp-btn'); if (otpBtn) otpBtn.textContent = 'Verify & Sign In';
    showAuthView('otp');
    setTimeout(() => document.getElementById('otp-input')?.focus(), 150);
  } catch (err) { errEl.textContent = err.message; }
  finally { btn.textContent = 'Sign In'; btn.disabled = false; }
}

/* ── LOGIN: Step 2 — verify OTP ── */
async function handleVerifyOTP(e) {
  e.preventDefault();
  const otp   = document.getElementById('otp-input').value.trim();
  const btn   = document.getElementById('otp-btn');
  const errEl = document.getElementById('otp-error');
  errEl.textContent = '';
  btn.textContent = 'Verifying…'; btn.disabled = true;
  try {
    if (_otpType === 'register') {
      // Verify register OTP, then actually create account
      const res  = await _origFetch(`${API}/auth/verify-reg-otp`, {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ email: _otpEmail, otp })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Verification failed');
      // Now register
      const regRes  = await _origFetch(`${API}/auth/register`, {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify(_pendingRegData)
      });
      const regData = await regRes.json();
      if (!regRes.ok) throw new Error(regData.error || 'Registration failed');
      _otpEmail = null; _pendingRegData = null;
      Auth.save(regData.token, regData.user);
      hideAuthModal();
      launchApp();
      showToastTop('Welcome to MemorySnap! 🎉', 'success');
    } else {
      // Login OTP
      const res  = await _origFetch(`${API}/auth/verify-otp`, {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ email: _otpEmail, otp })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Verification failed');
      _otpEmail = null;
      Auth.save(data.token, data.user);
      hideAuthModal();
      launchApp();
      showToastTop('Signed in successfully ✓', 'success');
    }
  } catch (err) { errEl.textContent = err.message; }
  finally { btn.textContent = _otpType === 'register' ? 'Create Account' : 'Verify & Sign In'; btn.disabled = false; }
}

async function resendOTP() {
  if (!_otpEmail) return;
  const btn = document.getElementById('resend-otp-btn');
  if (btn) { btn.textContent = 'Sending…'; btn.disabled = true; }
  try {
    const endpoint = _otpType === 'register' ? `${API}/auth/send-reg-otp` : `${API}/auth/send-otp`;
    const body     = _otpType === 'register'
      ? { email: _otpEmail }
      : { email: _otpEmail, password: document.getElementById('login-pass')?.value || '' };
    const res  = await _origFetch(endpoint, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not resend code');
    if (data._dev_otp) { const h=document.getElementById('otp-dev-hint'); if(h){h.textContent=`Dev mode — code: ${data._dev_otp}`;h.style.display='block';} }
    showToastTop('New code sent! Check your email 📧', 'info');
  } catch (err) { showToastTop(err.message || 'Could not resend. Try again.', 'error'); }
  finally { if (btn) { btn.textContent = 'Resend code'; btn.disabled = false; } }
}

/* ── REGISTER: Step 1 — send OTP to email first ── */
async function handleRegister(e) {
  e.preventDefault();
  const full_name = document.getElementById('reg-fullname')?.value.trim() || '';
  const username  = document.getElementById('reg-username').value.trim();
  const email     = document.getElementById('reg-email').value.trim();
  const password  = document.getElementById('reg-pass').value;
  const btn       = document.getElementById('reg-btn');
  const errEl     = document.getElementById('auth-error');
  errEl.textContent = '';
  // Basic client-side validation first
  if (!username || username.length < 3) { errEl.textContent = 'Username must be at least 3 characters'; return; }
  if (!/^[a-z0-9._]+$/i.test(username)) { errEl.textContent = 'Username: letters, numbers, dots, underscores only'; return; }
  if (!email) { errEl.textContent = 'Email is required'; return; }
  if (password.length < 6) { errEl.textContent = 'Password must be at least 6 characters'; return; }
  btn.textContent = 'Sending code…'; btn.disabled = true;
  try {
    // Send OTP to verify email ownership before creating account
    const res  = await _origFetch(`${API}/auth/send-reg-otp`, {
      method: 'POST', headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ email, username })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not send code');
    // Store the pending registration data
    _pendingRegData = { full_name, username, email, password };
    _otpEmail = email;
    _otpType  = 'register';
    const lbl = document.getElementById('otp-email-label');
    if (lbl) lbl.textContent = data.message || `Verification code sent to ${email}`;
    const hint = document.getElementById('otp-dev-hint');
    if (hint) { hint.textContent = data._dev_otp ? `Dev mode — code: ${data._dev_otp}` : ''; hint.style.display = data._dev_otp ? 'block' : 'none'; }
    const otpErr = document.getElementById('otp-error'); if (otpErr) otpErr.textContent = '';
    const otpInp = document.getElementById('otp-input');  if (otpInp) otpInp.value = '';
    const otpBtn = document.getElementById('otp-btn'); if (otpBtn) otpBtn.textContent = 'Create Account';
    showAuthView('otp');
    setTimeout(() => document.getElementById('otp-input')?.focus(), 150);
  } catch (err) { errEl.textContent = err.message; }
  finally { btn.textContent = 'Create Account'; btn.disabled = false; }
}

/* ── FORGOT PASSWORD ── */
async function handleForgotPassword(e) {
  e.preventDefault();
  const email = document.getElementById('forgot-email').value.trim();
  const btn   = document.getElementById('forgot-btn');
  const msg   = document.getElementById('forgot-msg');
  if (msg) { msg.textContent = ''; msg.className = 'forgot-msg'; }
  btn.textContent = 'Sending…'; btn.disabled = true;
  try {
    const res  = await _origFetch(`${API}/auth/forgot-password`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({email}) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not send reset link');
    if (msg) { msg.textContent = data.message; msg.classList.add('ok'); }
    if (data._dev_link && msg) msg.innerHTML += `<br><a href="${data._dev_link}" target="_blank" style="color:var(--acc);font-size:.8rem">Dev link →</a>`;
  } catch (err) { if (msg) { msg.textContent = err.message; msg.classList.add('err'); } }
  finally { btn.textContent = 'Send Reset Link'; btn.disabled = false; }
}

/* ── GOOGLE ── */
function initGoogleAuth() {
  if (!window.google) return;
  const clientId = window.GOOGLE_CLIENT_ID || '';
  if (!clientId || clientId.includes('your_google')) {
    document.querySelector('.auth-divider') && (document.querySelector('.auth-divider').style.display='none');
    const g = document.getElementById('google-signin-btn'); if (g) g.style.display='none';
    return;
  }
  google.accounts.id.initialize({ client_id: clientId, callback: handleGoogleCredential });
  google.accounts.id.renderButton(document.getElementById('google-signin-btn'), { theme:'outline', size:'large', width:320, text:'continue_with' });
}
async function handleGoogleCredential(response) {
  try {
    const res  = await _origFetch(`${API}/auth/google`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({id_token: response.credential}) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    Auth.save(data.token, data.user);
    hideAuthModal();
    launchApp();
    showToastTop('Signed in with Google ✓', 'success');
  } catch (err) { const e=document.getElementById('auth-error'); if(e) e.textContent=err.message; }
}

/* ── LOGOUT — no session-expired flash ── */
let _manualLogout = false;
function handleLogout() {
  _manualLogout = true;
  window.__msManualLogout = true;
  Auth.clear();
  showSplash();
  setTimeout(() => { _manualLogout = false; window.__msManualLogout = false; }, 1000);
}

/* ── BOOT ── */
document.addEventListener('DOMContentLoaded', () => {
  window.__msAuthBootHandled = true;
  if (Auth.isLoggedIn()) launchApp();
  else showSplash();
  // Init Google auth safely — retry a few times in case script loads late
  let _gTries = 0;
  function _tryInitGoogle() {
    if (window.google && window.google.accounts) { try { initGoogleAuth(); } catch(e) {} return; }
    if (_gTries++ < 10) setTimeout(_tryInitGoogle, 500);
  }
  setTimeout(_tryInitGoogle, 300);
});
