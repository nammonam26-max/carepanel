import { Router } from 'express';
import mongoose from 'mongoose';
import Medication from '../models/Medication.js';
import { checkMedicationSafety } from '../services/medicationSafetyService.js';
import { requireRole } from '../middleware/auth.js';
const router = Router();

const EDITABLE = ['patientId', 'medicationName', 'activeIngredients', 'status', 'diagnosis', 'prescriptionType', 'registrationNumber', 'startDate', 'endDate'];
const pick = (body) => Object.fromEntries(EDITABLE.filter(k => k in body).map(k => [k, body[k]]));

router.get('/patient/:patientId', requireRole('staff', 'admin'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.patientId)) return res.status(400).json({ message: 'Invalid patient ID' });
  try {
    const rows = await Medication.find({ patientId: req.params.patientId }).sort({ createdAt: -1 }).lean();
    res.json(rows);
  } catch { res.status(500).json({ message: 'Unable to load medications' }); }
});

router.post('/check', requireRole('staff', 'admin'), async (req, res) => {
  try {
    const { patientId, medicationName, activeIngredients = [] } = req.body;
    if (!patientId || !medicationName) return res.status(400).json({ message: 'patientId and medicationName are required' });
    if (!mongoose.isValidObjectId(patientId)) return res.status(400).json({ message: 'Invalid patient ID' });
    const existing = await Medication.find({ patientId, status: 'ongoing' }).lean();
    const result = await checkMedicationSafety({ newMedication: { medicationName, activeIngredients }, existingMedications: existing });
    res.json(result);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.post('/', requireRole('staff', 'admin'), async (req, res) => {
  try {
    const medication = await Medication.create(pick(req.body));
    res.status(201).json(medication);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

// Mark a medication ongoing/past.
router.patch('/:id', requireRole('staff', 'admin'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid medication ID' });
  try {
    const { patientId, ...rest } = pick(req.body);
    const medication = await Medication.findByIdAndUpdate(req.params.id, rest, { returnDocument: 'after', runValidators: true });
    if (!medication) return res.status(404).json({ message: 'Medication not found' });
    res.json(medication);
  } catch (e) { res.status(400).json({ message: e.message }); }
});
export default router;
