import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

import Hub from '../models/Hub.js';
import Customer from '../models/Customer.js';
import Parcel from '../models/Parcel.js';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/swiftparcel';

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('[db] connected');

  // wipe demo data only (idempotent re-seed)
  await Promise.all([Hub.deleteMany({}), Customer.deleteMany({}), Parcel.deleteMany({})]);

  // --- 3+ hubs (one non-operational, so the UI's '(Closed)' state is real) ---
  const hubs = await Hub.insertMany([
    { name: 'Ahmedabad Central Hub', city: 'Ahmedabad', isOperational: true },
    { name: 'Mumbai Andheri Hub', city: 'Mumbai', isOperational: true },
    { name: 'Surat Ring Road Hub', city: 'Surat', isOperational: true },
    { name: 'Rajkot Maintenance Hub', city: 'Rajkot', isOperational: false },
  ]);
  console.log(`[seed] ${hubs.length} hubs`);

  // --- users: one agent, two customers ---
  const [agentHash, custHash] = await Promise.all([
    bcrypt.hash('agent123', 10),
    bcrypt.hash('cust123', 10),
  ]);

  const [agent, cust] = await Customer.create([
    { name: 'Ravi Agent', email: 'agent@swift.test', password: agentHash, phone: '9812345670', role: 'agent' },
    { name: 'Test Customer', email: 'cust@swift.test', password: custHash, phone: '9876543210', role: 'customer' },
  ]);
  console.log('[seed] agent: agent@swift.test / agent123');
  console.log('[seed] customer: cust@swift.test / cust123');

  // --- two starter parcels with the server-computed charge ---
  await Parcel.create([
    {
      customer: cust._id,
      originHub: hubs[0]._id,
      destinationCity: 'Mumbai',
      weight: 2.5,
      serviceType: 'standard', // 50 + 20*2.5 = 100
      charge: Math.round(50 + 20 * 2.5),
    },
    {
      customer: cust._id,
      originHub: hubs[1]._id,
      destinationCity: 'Pune',
      weight: 1.2,
      serviceType: 'express', // (50 + 20*1.2) * 1.5 = 111
      charge: Math.round((50 + 20 * 1.2) * 1.5),
    },
  ]);
  console.log('[seed] 2 parcels');

  await mongoose.disconnect();
  console.log('[seed] done');
}

seed().catch((err) => {
  console.error('[seed] failed:', err.message);
  process.exit(1);
});
