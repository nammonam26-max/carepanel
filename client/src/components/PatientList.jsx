import React, { useEffect, useState } from 'react';
import { Activity, AlertTriangle, ChevronRight, LogOut, Plus, Search, UserRound, Users, X } from 'lucide-react';
import api, { errMsg } from '../api.js';

export default function PatientList({ user, onOpen, onLogout }) {
  const [patients, setPatients] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', age: '', sex: '' });

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [q]);

  async function load() {
    setLoading(true); setError('');
    try { const { data } = await api.get('/patients', { params: { q } }); setPatients(data); }
    catch (e) { setError(errMsg(e, 'Could not load patients.')); }
    finally { setLoading(false); }
  }

  async function create(e) {
    e.preventDefault(); setError('');
    try {
      const body = { name: form.name, ...(form.age !== '' && { age: Number(form.age) }), ...(form.sex && { sex: form.sex }) };
      const { data } = await api.post('/patients', body);
      onOpen(data._id);
    } catch (e) { setError(errMsg(e, 'Could not create patient.')); }
  }

  return <div className="list-shell">
    <header className="list-top">
      <div className="brand dark"><div className="brand-icon"><Activity size={21} /></div><div><b>CarePanel</b><small>Patient workspace</small></div></div>
      <div className="user-chip"><UserRound size={16} /> {user?.name} <button className="link-btn" onClick={onLogout}><LogOut size={15} /> Sign out</button></div>
    </header>
    <div className="content">
      <div className="section-intro">
        <div><h2>Patients</h2><p className="muted">Search for a patient or add a new record.</p></div>
        <button className="primary" onClick={() => setCreating(c => !c)}>{creating ? <><X size={16} /> Cancel</> : <><Plus size={16} /> New patient</>}</button>
      </div>
      {error && <div className="message error"><AlertTriangle size={17} />{error}</div>}
      {creating && <form className="panel" onSubmit={create}>
        <h3 className="panel-title">New patient</h3>
        <div className="form-grid three">
          <label className="field"><span>Full name</span><input required autoFocus value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
          <label className="field"><span>Age</span><input type="number" min="0" value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} /></label>
          <label className="field"><span>Sex</span><select value={form.sex} onChange={e => setForm({ ...form, sex: e.target.value })}><option value="">Select</option>{['Female', 'Male', 'Other', 'Prefer not to say'].map(x => <option key={x}>{x}</option>)}</select></label>
        </div>
        <div className="form-footer"><span>You can add the rest of the details on the next screen.</span><button className="primary">Create and open</button></div>
      </form>}
      <div className="panel">
        <div className="search-box"><Search size={16} /><input placeholder="Search by name" value={q} onChange={e => setQ(e.target.value)} /></div>
        {loading ? <div className="empty">Loading…</div>
          : patients.length === 0 ? <div className="empty"><Users size={22} />{q ? 'No patients match that name.' : 'No patients yet. Add your first one.'}</div>
          : patients.map(p => <button key={p._id} className="patient-row" onClick={() => onOpen(p._id)}>
            <div className="avatar"><UserRound size={18} /></div>
            <div className="grow"><b>{p.name}</b><small>{[p.age != null && `${p.age} yrs`, p.sex, p.bloodGroup].filter(Boolean).join(' · ') || 'No details yet'}</small></div>
            <ChevronRight size={16} />
          </button>)}
      </div>
    </div>
  </div>;
}
