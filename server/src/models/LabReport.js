import mongoose from 'mongoose';
const LabReportSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  originalName: { type: String, required: true },
  storedName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: Number,
  reportDate: Date,
  notes: String,
}, { timestamps: true });
export default mongoose.model('LabReport', LabReportSchema);
