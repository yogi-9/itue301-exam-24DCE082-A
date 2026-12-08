import 'dotenv/config';
import mongoose from 'mongoose';
import Customer from '../models/Customer.js';
import Hub from '../models/Hub.js';
import Parcel from '../models/Parcel.js';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/swiftparcel';

const line = (t = '') => console.log(t);
const head = (t) => {
  line();
  console.log('='.repeat(66));
  console.log(`  ${t}`);
  console.log('='.repeat(66));
};

async function main() {
  await mongoose.connect(MONGO_URI);
  line(`[db] connected to ${MONGO_URI}`);

  /* ---------- 1. countDocuments — simple counts ---------- */
  head('1. countDocuments() — collection sizes');
  const [customers, agents, hubs, operationalHubs, parcels] = await Promise.all([
    Customer.countDocuments({}),
    Customer.countDocuments({ role: 'agent' }),
    Hub.countDocuments({}),
    Hub.countDocuments({ isOperational: true }),
    Parcel.countDocuments({}),
  ]);
  console.table([
    { collection: 'customers', count: customers },
    { collection: '…agents only', count: agents },
    { collection: 'hubs', count: hubs },
    { collection: '…operational', count: operationalHubs },
    { collection: 'parcels', count: parcels },
  ]);

  /* ---------- 2. find + sort + projection ---------- */
  head('2. find() with .sort() and .select() — 5 newest parcels');
  const newest = await Parcel.find({})
    .sort({ createdAt: -1 })
    .limit(5)
    .select('trackingId destinationCity weight serviceType charge status createdAt')
    .populate('customer', 'name')
    .populate('originHub', 'name city');
  console.table(
    newest.map((p) => ({
      trackingId: p.trackingId,
      to: p.destinationCity,
      customer: p.customer?.name,
      hub: p.originHub?.name,
      kg: p.weight,
      service: p.serviceType,
      charge: p.charge,
      status: p.status,
    }))
  );

  /* ---------- 3. findOne + named static ---------- */
  head('3. findOne / static findByTracking()');
  const any = await Parcel.findOne({});
  if (any) {
    const found = await Parcel.findByTracking(any.trackingId);
    console.log(`findByTracking('${any.trackingId}') ->`, {
      _id: found._id,
      status: found.status,
      isTerminal: found.isTerminal, // virtual
      isCancellable: found.isCancellable, // virtual
      charge: found.charge,
    });
  }

  /* ---------- 4. $eq / $in / $nin — status filtering ---------- */
  head('4. $in / $nin operators — parcels by status group');
  const [active, terminal] = await Promise.all([
    Parcel.countDocuments({ status: { $in: ['booked', 'in-transit', 'out-for-delivery'] } }),
    Parcel.countDocuments({ status: { $nin: ['booked', 'in-transit', 'out-for-delivery'] } }),
  ]);
  console.table([{ stage: 'active (booked..out-for-delivery)', count: active }, { stage: 'terminal (delivered/cancelled)', count: terminal }]);

  /* ---------- 5. $gte / $lte — weight ranges ---------- */
  head('5. $gte / $lte operators — parcels by weight band');
  const [light, medium, heavy] = await Promise.all([
    Parcel.countDocuments({ weight: { $gte: 0.1, $lt: 2 } }),
    Parcel.countDocuments({ weight: { $gte: 2, $lt: 10 } }),
    Parcel.countDocuments({ weight: { $gte: 10, $lte: 30 } }),
  ]);
  console.table([
    { band: '0.1–2 kg', count: light },
    { band: '2–10 kg', count: medium },
    { band: '10–30 kg', count: heavy },
  ]);

  /* ---------- 6. AGGREGATION: revenue by serviceType ---------- */
  head('6. aggregate() $group — revenue per service type');
  const revenue = await Parcel.aggregate([
    { $match: { status: { $ne: 'cancelled' } } },
    {
      $group: {
        _id: '$serviceType',
        parcels: { $sum: 1 },
        totalRevenue: { $sum: '$charge' },
        avgCharge: { $avg: '$charge' },
      },
    },
    { $sort: { totalRevenue: -1 } },
  ]);
  console.table(
    revenue.map((r) => ({
      service: r._id,
      parcels: r.parcels,
      totalRevenue: `₹${r.totalRevenue}`,
      avgCharge: `₹${r.avgCharge.toFixed(1)}`,
    }))
  );

  /* ---------- 7. AGGREGATION with $lookup (join) ---------- */
  head('7. aggregate() $lookup — parcels per origin hub');
  const perHub = await Parcel.aggregate([
    {
      $group: {
        _id: '$originHub',
        parcels: { $sum: 1 },
        revenue: { $sum: '$charge' },
      },
    },
    { $lookup: { from: 'hubs', localField: '_id', foreignField: '_id', as: 'hub' } },
    { $unwind: '$hub' },
    { $project: { hub: '$hub.name', city: '$hub.city', parcels: 1, revenue: 1 } },
    { $sort: { parcels: -1 } },
  ]);
  console.table(
    perHub.map((h) => ({ hub: h.hub, city: h.city, parcels: h.parcels, revenue: `₹${h.revenue}` }))
  );

  /* ---------- 8. AGGREGATION: status pipeline breakdown ---------- */
  head('8. aggregate() — parcels per status');
  const perStatus = await Parcel.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  console.table(perStatus.map((s) => ({ status: s._id, count: s.count })));

  /* ---------- 9. populate — referenced documents ---------- */
  head('9. populate() — one customer with their parcels (ref join)');
  const cust = await Customer.findOne({ role: 'customer' });
  if (cust) {
    const withParcels = await Parcel.find({ customer: cust._id })
      .select('trackingId status charge serviceType')
      .sort({ createdAt: -1 });
    console.log(`Customer: ${cust.name} <${cust.email}> (role: ${cust.role})`);
    console.table(
      withParcels.map((p) => ({
        trackingId: p.trackingId,
        service: p.serviceType,
        charge: p.charge,
        status: p.status,
      }))
    );
  }

  /* ---------- 10. Validation in action (deliberate, rolled back) ---------- */
  head('10. Schema validation — a rule-breaking insert is REJECTED');
  try {
    await Parcel.create({
      customer: cust?._id,
      originHub: (await Hub.findOne())?._id,
      destinationCity: 'X',
      weight: 55, // over the 30 kg cap
      serviceType: 'express',
      charge: 5, // wrong: must match the formula
    });
  } catch (err) {
    console.log(`Rejected as expected:`);
    console.log(`  ${err.name}: ${err.message}`);
    Object.values(err.errors).forEach((e) => console.log(`   - ${e.message}`));
  }

  /* ---------- 11. distinct ---------- */
  head('11. distinct() — unique destination cities served');
  const cities = await Parcel.distinct('destinationCity');
  console.table(cities.map((c) => ({ city: c })));

  await mongoose.disconnect();
  line();
  console.log('[done] all queries executed read-only. Re-run any time: npm run queries');
}

main().catch((err) => {
  console.error('[queries] failed:', err.message);
  process.exit(1);
});
