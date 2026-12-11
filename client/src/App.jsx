import React, { useEffect, useState } from 'react';
import api, { getToken, setToken } from './api.js';
import LoginPage from './components/LoginPage.jsx';
import PatientList from './components/PatientList.jsx';
import PatientWorkspace from './components/PatientWorkspace.jsx';

const patientIdFromPath = () => (location.pathname.match(/^\/patients\/([a-f0-9]{24})/i) || [])[1] || null;

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(!!getToken());
  const [patientId, setPatientId] = useState(patientIdFromPath());

  useEffect(() => {
    if (getToken()) api.get('/auth/me').then(r => setUser(r.data.user)).catch(() => setToken(null)).finally(() => setChecking(false));
    const onLogout = () => setUser(null);
    const onPop = () => setPatientId(patientIdFromPath());
    window.addEventListener('carepanel:logout', onLogout);
    window.addEventListener('popstate', onPop);
    return () => { window.removeEventListener('carepanel:logout', onLogout); window.removeEventListener('popstate', onPop); };
  }, []);

  const go = (id) => { history.pushState(null, '', id ? `/patients/${id}` : '/'); setPatientId(id); };
  const logout = () => { setToken(null); setUser(null); };

  if (checking) return <div className="login-shell"><p className="muted">Loading…</p></div>;
  if (!user) return <LoginPage onLogin={setUser} />;
  if (patientId) return <PatientWorkspace patientId={patientId} onBack={() => go(null)} onLogout={logout} />;
  return <PatientList user={user} onOpen={go} onLogout={logout} />;
}
