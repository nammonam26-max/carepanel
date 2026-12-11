import mongoose from 'mongoose';
const PatientSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  age: { type: Number, min: 0 },
  sex: { type: String, enum: ['Female','Male','Other','Prefer not to say'] },
  religion: String,
  address: String,
  bloodGroup: String,
  emergencyContactNumber: String,
  severeAllergies: [String],
  photoUrl: String,
  previousMedicalHistory: [{ type: String }],
}, { timestamps: true });
export default mongoose.model('Patient', PatientSchema);
