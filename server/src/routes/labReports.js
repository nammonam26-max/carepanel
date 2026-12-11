import { Router } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import LabReport from '../models/LabReport.js';
import { requireRole } from '../middleware/auth.js';
const router = Router();

// Files are stored in MongoDB GridFS, so they survive redeploys on hosts with temporary disks.
const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'labReportFiles' });
const allowed = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, allowed.has(file.mimetype)),
});

// Basic signature check so a renamed file can't pass as a PDF or image.
function looksLike(mime, buf) {
  if (mime === 'application/pdf') return buf.subarray(0, 5).toString() === '%PDF-';
  if (mime === 'image/png') return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mime === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  return false;
}

router.get('/patient/:patientId', requireRole('staff', 'admin'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.patientId)) return res.status(400).json({ message: 'Invalid patient ID' });
  try {
    const reports = await LabReport.find({ patientId: req.params.patientId }).sort({ createdAt: -1 }).lean();
    res.json(reports);
  } catch { res.status(500).json({ message: 'Unable to retrieve reports' }); }
});

router.post('/patient/:patientId', requireRole('staff', 'admin'), (req, res, next) => {
  upload.single('report')(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.code === 'LIMIT_FILE_SIZE' ? 'File is larger than 10 MB.' : 'Upload failed.' });
    next();
  });
}, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.patientId)) return res.status(400).json({ message: 'Invalid patient ID' });
  if (!req.file) return res.status(400).json({ message: 'Choose a PDF, JPG or PNG report (max 10 MB).' });
  if (!looksLike(req.file.mimetype, req.file.buffer)) return res.status(400).json({ message: 'The file content does not match a PDF, JPG or PNG.' });
  try {
    const stream = bucket().openUploadStream(req.file.originalname, {
      contentType: req.file.mimetype,
      metadata: { patientId: req.params.patientId, uploadedBy: req.user.email },
    });
    await new Promise((resolve, reject) => { stream.on('finish', resolve); stream.on('error', reject); stream.end(req.file.buffer); });
    const report = await LabReport.create({
      patientId: req.params.patientId,
      originalName: req.file.originalname,
      storedName: String(stream.id),
      mimeType: req.file.mimetype,
      size: req.file.size,
      reportDate: req.body.reportDate || undefined,
      notes: req.body.notes || '',
    });
    res.status(201).json(report.toObject());
  } catch (e) { res.status(400).json({ message: e.message }); }
});

// Authenticated download of the stored file.
router.get('/:id/file', requireRole('staff', 'admin'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid report ID' });
  try {
    const report = await LabReport.findById(req.params.id).lean();
    if (!report) return res.status(404).json({ message: 'Report not found' });
    res.setHeader('Content-Type', report.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(report.originalName)}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    bucket().openDownloadStream(new mongoose.Types.ObjectId(report.storedName))
      .on('error', () => { if (!res.headersSent) res.status(404).json({ message: 'File missing' }); else res.end(); })
      .pipe(res);
  } catch { res.status(500).json({ message: 'Unable to download report' }); }
});
export default router;
