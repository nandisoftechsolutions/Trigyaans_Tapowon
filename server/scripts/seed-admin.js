import 'dotenv/config';
import mongoose from 'mongoose';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import Admin from '../src/models/Admin.js';

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI missing.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ MongoDB connected');

  const rl = readline.createInterface({ input, output });
  const name = (await rl.question('Admin name: ')).trim();
  const email = (await rl.question('Admin email: ')).trim().toLowerCase();
  const password = (await rl.question('Admin password (min 8): ')).trim();
  rl.close();

  if (!name || !email || password.length < 8) {
    console.error('Invalid input. Name/email required, password 8+ chars.');
    process.exit(1);
  }

  const exists = await Admin.findOne({ email });
  if (exists) {
    console.error('❌ Admin with that email already exists.');
    process.exit(1);
  }

  const admin = await Admin.create({
    name,
    email,
    passwordHash: password, // hashed automatically by pre-save hook
    role: 'superadmin',
  });

  console.log('✅ Admin created:', admin.toSafeJSON());
  await mongoose.connection.close();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});