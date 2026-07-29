require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Service = require('../models/Service');
const { generateSlotsForService } = require('../utils/generateSlots');

const services = [
  {
    name: 'Senior Wellness Check-In',
    category: 'Senior Wellness',
    description:
      'A gentle one-on-one wellness assessment covering vitals, mobility range, and general health guidance for seniors.',
    durationMinutes: 30,
    price: 500,
    capacityPerSlot: 1,
    imageUrl: '',
  },
  {
    name: 'Mobility & Balance Training',
    category: 'Mobility Program',
    description:
      'Supervised group session focused on improving balance, gait, and fall-prevention for older adults.',
    durationMinutes: 45,
    price: 700,
    capacityPerSlot: 6,
    imageUrl: '',
  },
  {
    name: 'Post-Surgery Physiotherapy',
    category: 'Physiotherapy',
    description:
      'One-on-one physiotherapy session tailored to post-surgical recovery and joint rehabilitation.',
    durationMinutes: 60,
    price: 1200,
    capacityPerSlot: 1,
    imageUrl: '',
  },
  {
    name: 'Chair Yoga & Stretching',
    category: 'Fitness',
    description:
      'Low-impact seated yoga and stretching class designed for flexibility and joint health in seniors.',
    durationMinutes: 45,
    price: 400,
    capacityPerSlot: 10,
    imageUrl: '',
  },
  {
    name: 'Home Safety & Mobility Assessment',
    category: 'Mobility Program',
    description:
      'An expert visits/consults to assess mobility aids, home safety hazards, and independence-friendly modifications.',
    durationMinutes: 60,
    price: 900,
    capacityPerSlot: 2,
    imageUrl: '',
  },
];

const run = async () => {
  await connectDB();
  console.log('Seeding KineticAge services...');

  await Service.deleteMany({});
  const created = await Service.insertMany(services);
  console.log(`Inserted ${created.length} services.`);

  for (const service of created) {
    const count = await generateSlotsForService(service, 3);
    console.log(`Generated slots for "${service.name}" (${count} new slot ops).`);
  }

  console.log('Seeding complete.');
  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
