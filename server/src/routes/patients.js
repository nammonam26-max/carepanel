import { Router } from 'express';
import mongoose from 'mongoose';
import Patient from '../models/Patient.js';
import Medication from '../models/Medication.js';
import { requireRole } from '../middleware/auth.js';
const router = Router();

const EDITABLE = ['name', 'age', 'sex', 'religion', 'address', 'bloodGroup', 'emergencyContactNumber', 'severeAllergies', 'photoUrl', 'previousMedicalHistory'];
const pick = (body) => Object.fromEntries(EDITABLE.filter(k => k in body).map(k => [k, body[k]]));
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', requireRole('staff', 'admin'), async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const filter = q ? { name: { $regex: escapeRegex(q), $options: 'i' } } : {};
    const patients = await Patient.find(filter, { name: 1, age: 1, sex: 1, bloodGroup: 1, updatedAt: 1 })
      .sort({ updatedAt: -1 }).limit(200).lean();
    res.json(patients);
  } catch { res.status(500).json({ message: 'Unable to list patients' }); }
});

router.get('/:id', requireRole('staff', 'admin'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid patient ID' });
  try {
    const patient = await Patient.findById(req.params.id).lean();
    if (!patient) return res.status(404).json({ message: 'Patient not found' });
    const medications = await Medication.find({ patientId: patient._id }).sort({ createdAt: -1 }).lean();
    res.json({ patient, medications });
  } catch { res.status(500).json({ message: 'Unable to load patient' }); }
});

router.post('/', requireRole('admin', 'staff'), async (req, res) => {
  try {
    const patient = await Patient.create(pick(req.body));
    res.status(201).json(patient);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.patch('/:id', requireRole('admin', 'staff'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid patient ID' });
  try {
    const patient = await Patient.findByIdAndUpdate(req.params.id, pick(req.body), { returnDocument: 'after', runValidators: true });
    if (!patient) return res.status(404).json({ message: 'Patient not found' });
    res.json(patient);
  } catch (e) { res.status(400).json({ message: e.message }); }
});
export default router;
