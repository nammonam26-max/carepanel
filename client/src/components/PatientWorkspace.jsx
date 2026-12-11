import React, { useEffect, useState } from 'react';
import api, { errMsg } from '../api.js';
import { UserRound, FileText, Pill, ClipboardList, Bell, Plus, Upload, AlertTriangle, Activity, ShieldCheck, Search, CalendarDays, ChevronRight, ArrowLeft, LogOut } from 'lucide-react';

const demoPatient = {
  name: 'Demo Patient', age: 45, sex: 'Prefer not to say', religion: '', address: '',
  bloodGroup: '', emergencyContactNumber: '', severeAllergies: [], previousMedicalHistory: []
};
const nav = [
  ['details','Basic details',UserRound], ['history','Previous medical history',ClipboardList],
  ['labs','Lab reports',FileText], ['meds','Medications & prescriptions',Pill],
  ['add','Add new',Plus], ['reminders','Reminders',Bell]
];

export default function PatientWorkspace({ patientId, onBack, onLogout }) {
  const [section,setSection] = useState('details');
  const [patient,setPatient] = useState(demoPatient);
  const [medications,setMedications] = useState([]);
  const [reports,setReports] = useState([]);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [alerts,setAlerts] = useState([]);
  const [medForm,setMedForm] = useState({ medicationName:'', activeIngredients:'', diagnosis:'', prescriptionType:'', registrationNumber:'', status:'ongoing' });
  const [file,setFile] = useState(null);

  useEffect(() => { loadPatient(); }, [patientId]);
  async function loadPatient() {
    setLoading(true); setError('');
    try {
      const [{data}, lab] = await Promise.all([api.get(`/patients/${patientId}`), api.get(`/lab-reports/patient/${patientId}`)]);
      setPatient(data.patient); setMedications(data.medications || []);
      setReports(lab.data || []);
    } catch (e) {
      setError(errMsg(e, 'Could not load this patient.'));
    } finally { setLoading(false); }
  }
  const updatePatient = (key,value) => setPatient(p => ({...p,[key]:value}));
  async function saveDetails(e) {
    e.preventDefault(); setNotice(''); setError('');
    try {
      const {data} = await api.patch(`/patients/${patientId}`,patient);
      setPatient(data); setNotice('Patient details saved.');
    } catch(e) { setError(errMsg(e, 'Could not save details.')); }
  }
  async function uploadReport(e) {
    e.preventDefault(); if (!file) return setError('Select a lab report first.');
    const form = new FormData(); form.append('report',file);
    try {
      const {data} = await api.post(`/lab-reports/patient/${patientId}`,form);
      setReports(r => [data,...r]); setFile(null); e.target.reset(); setNotice('Lab report uploaded.');
    } catch(e) { setError(errMsg(e, 'Upload failed.')); }
  }
  async function openReport(r) {
    const win = window.open('', '_blank');
    try {
      const res = await api.get(`/lab-reports/${r._id}/file`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      if (win) win.location.href = url; else window.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch(e) { if (win) win.close(); setError('Could not open report.'); }
  }
  async function toggleMedStatus(m) {
    const status = m.status === 'ongoing' ? 'past' : 'ongoing';
    try {
      const {data} = await api.patch(`/medications/${m._id}`, { status });
      setMedications(list => list.map(x => x._id === m._id ? data : x));
    } catch(e) { setError(errMsg(e, 'Could not update medication.')); }
  }
  async function checkMedication() {
    setAlerts([]); setError('');
    try {
      const ingredients = medForm.activeIngredients.split(',').map(x=>x.trim()).filter(Boolean);
      const {data} = await api.post(`/medications/check`,{patientId,medicationName:medForm.medicationName,activeIngredients:ingredients});
      setAlerts(data.alerts || []);
      if (!data.alerts?.length) setNotice(data.disclaimer || 'No configured rule matched. This does not establish safety.');
    } catch(e) { setError(errMsg(e, 'Could not check medication.')); }
  }
  async function saveMedication(e) {
    e.preventDefault(); setError(''); setNotice('');
    try {
      const payload = {...medForm,patientId,activeIngredients:medForm.activeIngredients.split(',').map(x=>x.trim()).filter(Boolean)};
      const {data} = await api.post(`/medications`,payload);
      setMedications(m => [data,...m]); setNotice('Medication record saved.'); setSection('meds');
      setMedForm({ medicationName:'', activeIngredients:'', diagnosis:'', prescriptionType:'', registrationNumber:'', status:'ongoing' }); setAlerts([]);
    } catch(e) { setError(errMsg(e, 'Could not save medication.')); }
  }
  const field = (label,key,opts={}) => <label className="field"><span>{label}</span>{opts.multiline ? <textarea value={patient[key] || ''} onChange={e=>updatePatient(key,e.target.value)} /> : <input type={opts.type || 'text'} value={patient[key] || ''} onChange={e=>updatePatient(key,e.target.value)} placeholder={opts.placeholder || ''}/>}</label>;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon"><Activity size={21}/></div><div><b>CarePanel</b><small>Patient workspace</small></div></div>
      <div className="patient-mini"><div className="avatar"><UserRound/></div><div><b>{patient.name || 'Patient profile'}</b><small>Patient record</small></div></div>
      <div className="nav-label">PATIENT MENU</div>
      {nav.map(([id,label,Icon])=><button key={id} className={`nav-item ${section===id?'active':''}`} onClick={()=>{setSection(id);setError('');setNotice('');}}><Icon size={18}/><span>{label}</span><ChevronRight size={15}/></button>)}
      <div className="sidebar-foot"><button className="nav-item" onClick={onBack}><ArrowLeft size={18}/><span>All patients</span></button><button className="nav-item" onClick={onLogout}><LogOut size={18}/><span>Sign out</span></button></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><div className="eyebrow">PATIENT MANAGEMENT</div><h1>{nav.find(n=>n[0]===section)?.[1]}</h1></div><button className="top-actions back-btn" onClick={onBack}><ArrowLeft size={14}/> All patients</button></header>
      <div className="content">
        {error && <div className="message error"><AlertTriangle size={17}/>{error}</div>}
        {notice && <div className="message success"><ShieldCheck size={17}/>{notice}</div>}
        {loading && <div className="message">Loading patient record…</div>}
        {section==='details' && <><div className="section-intro"><div><h2>Basic details</h2><p>Patient identity and essential contact information.</p></div><div className="photo"><UserRound size={28}/><small>Patient photo</small></div></div>
          <form className="panel" onSubmit={saveDetails}><div className="form-grid">
            {field('Name','name')}{field('Age','age',{type:'number'})}
            <label className="field"><span>Sex</span><select value={patient.sex||''} onChange={e=>updatePatient('sex',e.target.value)}><option value="">Select</option>{['Female','Male','Other','Prefer not to say'].map(x=><option key={x}>{x}</option>)}</select></label>
            {field('Religion','religion')}{field('Blood group','bloodGroup')}
            {field('Emergency contact number','emergencyContactNumber',{type:'tel'})}
            <div className="field full">{field('Address','address',{multiline:true})}</div>
            <div className="field full"><span>Severe allergies</span><input value={(patient.severeAllergies||[]).join(', ')} onChange={e=>updatePatient('severeAllergies',e.target.value.split(',').map(x=>x.trim()).filter(Boolean))} placeholder="Enter allergies separated by commas"/></div>
          </div><div className="form-footer"><span>Changes are saved to the patient record.</span><button className="primary">Save details</button></div></form></>}
        {section==='history' && <div className="panel"><h2>Previous medical history</h2><p className="muted">Add relevant past diagnoses, surgeries and medical conditions.</p>{(patient.previousMedicalHistory||[]).map((x,i)=><div className="history-row" key={i}><ClipboardList size={17}/>{x}</div>)}<HistoryEditor onAdd={async value=>{const updated=[...(patient.previousMedicalHistory||[]),value];updatePatient('previousMedicalHistory',updated);try{await api.patch(`/patients/${patientId}`,{previousMedicalHistory:updated});setNotice('History updated.')}catch(e){setError('Could not save history.')}}}/></div>}
        {section==='labs' && <><div className="section-intro"><div><h2>Lab reports</h2><p>Upload and organize laboratory results for this patient.</p></div><div className="stat"><FileText/><b>{reports.length}</b><small>Uploaded reports</small></div></div><form className="panel upload-panel" onSubmit={uploadReport}><div className="upload-icon"><Upload/></div><h3>Upload lab result</h3><p className="muted">Supported formats: PDF, JPG, PNG · Maximum 10 MB</p><input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={e=>setFile(e.target.files?.[0]||null)}/>{file&&<p className="selected-file">{file.name}</p>}<button className="primary" type="submit"><Upload size={16}/> Upload report</button></form><div className="panel"><h3>Uploaded reports</h3>{reports.length===0?<div className="empty">No lab reports uploaded yet.</div>:reports.map(r=><div className="report-row" key={r._id}><div className="file-icon"><FileText/></div><div className="grow"><b>{r.originalName}</b><small>{new Date(r.createdAt).toLocaleString()} · {Math.max(1,Math.round((r.size||0)/1024))} KB</small></div><button type="button" className="link-btn" onClick={()=>openReport(r)}>Open</button></div>)}</div></>}
        {section==='meds' && <div className="panel"><div className="panel-heading"><div><h2>Medications & prescriptions</h2><p className="muted">Past and ongoing medication records.</p></div><button className="primary" onClick={()=>{setSection('add');setNotice('');setError('');}}><Plus size={16}/> Add medication</button></div>{medications.length===0?<div className="empty">No medication records yet.</div>:medications.map(m=><div className="med-row" key={m._id}><div className="file-icon"><Pill/></div><div className="grow"><b>{m.medicationName}</b><small>{m.diagnosis || 'Diagnosis not entered'} · {m.status}</small></div><span className={`pill ${m.status}`}>{m.status}</span><button type="button" className="link-btn small" onClick={()=>toggleMedStatus(m)}>Mark {m.status==='ongoing'?'past':'ongoing'}</button></div>)}</div>}
        {section==='add' && <div className="panel"><h2>Add new prescription</h2><p className="muted">Enter the prescription details. Safety screening is a support tool, not a prescribing decision.</p><form onSubmit={saveMedication}><div className="form-grid">
          <label className="field"><span>Registration number</span><input value={medForm.registrationNumber} onChange={e=>setMedForm({...medForm,registrationNumber:e.target.value})}/></label>
          <label className="field"><span>Prescription type</span><select value={medForm.prescriptionType} onChange={e=>setMedForm({...medForm,prescriptionType:e.target.value})}><option value="">Select type</option><option>General OPD</option><option>Specialty</option><option>Follow-up</option></select></label>
          <label className="field full"><span>Medication name</span><input required value={medForm.medicationName} onChange={e=>setMedForm({...medForm,medicationName:e.target.value})} placeholder="Enter generic or brand name"/></label>
          <label className="field full"><span>Verified active ingredients (comma separated)</span><input value={medForm.activeIngredients} onChange={e=>setMedForm({...medForm,activeIngredients:e.target.value})} placeholder="Enter verified ingredient names"/></label>
          <label className="field"><span>Diagnosis</span><input value={medForm.diagnosis} onChange={e=>setMedForm({...medForm,diagnosis:e.target.value})}/></label>
          <label className="field"><span>Medication status</span><select value={medForm.status} onChange={e=>setMedForm({...medForm,status:e.target.value})}><option value="ongoing">Ongoing</option><option value="past">Past</option></select></label>
        </div><div className="form-footer"><button type="button" className="secondary" onClick={checkMedication}>Check configured safety rules</button><button className="primary">Save medication</button></div></form>
          {alerts.map((a,i)=><div className="message warning" key={i}><AlertTriangle/ ><div><b>{a.message}</b><p>Existing record: {a.existingMedication} · Ingredients: {a.matchedIngredients.join(', ')}</p><small>Requires clinician review.</small></div></div>)}
        </div>}
        {section==='reminders' && <div className="panel"><h2>Reminders</h2><p className="muted">Appointment and follow-up reminders can be connected to your existing scheduling service.</p><div className="empty"><CalendarDays size={25}/>No reminders configured.</div></div>}
      </div>
    </main>
  </div>;
}
function HistoryEditor({onAdd}) { const [value,setValue]=useState(''); return <form className="inline-add" onSubmit={e=>{e.preventDefault();if(value.trim()){onAdd(value.trim());setValue('');}}}><input value={value} onChange={e=>setValue(e.target.value)} placeholder="Add diagnosis, surgery or condition"/><button className="primary"><Plus size={16}/> Add</button></form>; }
