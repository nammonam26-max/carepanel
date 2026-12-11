import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) }); // server/.env, wherever you start from
import mongoose from 'mongoose';
import app from './app.js';
import { ensureAdminUser } from './routes/auth.js';

const PORT = process.env.PORT || 5000;
try {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set');
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected');
  await ensureAdminUser();
  app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
} catch (error) {
  console.error('Startup failed:', error.message);
  process.exit(1);
}
