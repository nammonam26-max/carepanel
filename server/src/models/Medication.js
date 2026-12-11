import mongoose from 'mongoose';
const MedicationSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  medicationName: { type: String, required: true, trim: true },
  activeIngredients: [{ type: String, lowercase: true, trim: true }],
  status: { type: String, enum: ['ongoing','past'], default: 'ongoing' },
  diagnosis: String,
  prescriptionType: String,
  registrationNumber: String,
  startDate: Date,
  endDate: Date,
}, { timestamps: true });
export default mongoose.model('Medication', MedicationSchema);
