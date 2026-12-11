import React, { useState } from 'react';
import { Activity, AlertTriangle, LogIn } from 'lucide-react';
import api, { setToken, errMsg } from '../api.js';

export default function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setToken(data.token);
      onLogin(data.user);
    } catch (e) { setError(errMsg(e, 'Could not sign in. Check that the server is running.')); }
    finally { setBusy(false); }
  }

  return <div className="login-shell">
    <form className="login-card" onSubmit={submit}>
      <div className="brand login-brand"><div className="brand-icon"><Activity size={21} /></div><div><b>CarePanel</b><small>Patient workspace</small></div></div>
      <h1>Sign in</h1>
      <p className="muted">Staff access only.</p>
      {error && <div className="message error"><AlertTriangle size={17} />{error}</div>}
      <label className="field"><span>Email</span><input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label className="field"><span>Password</span><input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
      <button className="primary wide" disabled={busy}><LogIn size={16} /> {busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  </div>;
}
