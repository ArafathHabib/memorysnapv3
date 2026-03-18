// backend/email.js — Gmail email service via nodemailer
const nodemailer = require('nodemailer');

let _transporter = null;

function getTransporter() {
  if (_transporter) return _transporter;
  const user = String(process.env.GMAIL_USER || '').trim();
  // Gmail app passwords are often copied with spaces; remove them safely.
  const pass = String(process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  if (!user || !pass || user.includes('your_gmail')) {
    console.warn('  ⚠️  Gmail not configured.');
    return null;
  }
  _transporter = nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
  return _transporter;
}

async function sendOTP(toEmail, otp, name) {
  const t = getTransporter();
  if (!t) {
    console.log(`\n  🔑 [DEV] OTP for ${toEmail}: ${otp}\n`);
    return { sent: false, reason: 'Gmail not configured' };
  }
  try {
    await t.sendMail({
      from: `"MemorySnap 📸" <${process.env.GMAIL_USER}>`,
      to: toEmail,
      subject: `${otp} — Your MemorySnap login code`,
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:420px;margin:0 auto;background:#07080F;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,0.08)">
          <div style="background:linear-gradient(135deg,#6366F1,#8B5CF6);padding:28px 32px;text-align:center">
            <div style="font-size:32px;margin-bottom:6px">📸</div>
            <div style="font-size:22px;font-weight:800;color:white;letter-spacing:-0.5px">MemorySnap</div>
          </div>
          <div style="padding:32px;text-align:center">
            <p style="font-size:15px;color:rgba(255,255,255,0.6);margin:0 0 20px">Hi <strong style="color:white">${name}</strong>, here is your login verification code:</p>
            <div style="background:rgba(99,102,241,0.15);border:2px solid rgba(99,102,241,0.4);border-radius:14px;padding:22px;margin-bottom:20px">
              <div style="font-size:44px;font-weight:900;letter-spacing:12px;color:white;font-family:monospace">${otp}</div>
              <div style="font-size:12px;color:rgba(255,255,255,0.4);margin-top:8px">Expires in 10 minutes</div>
            </div>
            <p style="font-size:13px;color:rgba(255,255,255,0.35);margin:0">If you didn't try to sign in, ignore this email.</p>
          </div>
        </div>`
    });
    console.log(`  ✅ OTP sent to ${toEmail}`);
    return { sent: true };
  } catch (err) {
    console.error('  ❌ OTP send failed:', err.message);
    return { sent: false, reason: err.message };
  }
}

async function sendPasswordReset(toEmail, resetLink, username) {
  const t = getTransporter();
  if (!t) {
    console.log(`\n  🔑 [DEV] Password reset for ${toEmail}:\n  ${resetLink}\n`);
    return { sent: false, reason: 'Gmail not configured' };
  }
  try {
    await t.sendMail({
      from: `"MemorySnap 📸" <${process.env.GMAIL_USER}>`,
      to: toEmail,
      subject: 'Reset your MemorySnap password',
      html: `
        <div style="font-family:Georgia,serif;max-width:480px;margin:0 auto;background:#FAFAF8;border-radius:16px;overflow:hidden;border:1px solid rgba(0,0,0,0.1)">
          <div style="background:#1A0800;padding:28px 32px;text-align:center">
            <div style="font-size:32px;margin-bottom:4px">📸</div>
            <div style="font-size:22px;font-weight:800;color:white;letter-spacing:-0.5px">MemorySnap</div>
          </div>
          <div style="padding:32px">
            <h2 style="font-size:20px;color:#111;margin:0 0 8px">Password reset request</h2>
            <p style="font-size:14px;color:#666;margin:0 0 24px;line-height:1.6">Hi <strong>${username}</strong>, click below to reset your password. Link expires in 1 hour.</p>
            <a href="${resetLink}" style="display:block;background:#D97706;color:white;text-decoration:none;text-align:center;padding:14px 24px;border-radius:10px;font-size:15px;font-weight:700">Reset my password →</a>
            <p style="font-size:12px;color:#999;margin:20px 0 0;line-height:1.6">If you didn't request this, ignore this email.</p>
          </div>
        </div>`
    });
    console.log(`  ✅ Password reset email sent to ${toEmail}`);
    return { sent: true };
  } catch (err) {
    console.error('  ❌ Email send failed:', err.message);
    return { sent: false, reason: err.message };
  }
}

module.exports = { sendOTP, sendPasswordReset };
