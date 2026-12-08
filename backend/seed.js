require('dotenv').config();
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const seedData = async () => {
  await connectDB();

  await Hub.deleteMany({});
  const hubs = await Hub.insertMany([
    {
      name: 'Ahmedabad Central Hub',
      city: 'Ahmedabad',
      pincode: '380001',
      isOperational: true,
    },
    {
      name: 'Surat Diamond Hub',
      city: 'Surat',
      pincode: '395003',
      isOperational: true,
    },
    {
      name: 'Vadodara Express Hub',
      city: 'Vadodara',
      pincode: '390001',
      isOperational: true,
    },
    {
      name: 'Rajkot Maintenance Hub',
      city: 'Rajkot',
      pincode: '360001',
      isOperational: false,
    },
  ]);

  console.log(`Seeded ${hubs.length} hubs (including 1 non-operational hub).`);

  // Seed a sample customer and agent if they don't already exist
  const existingAgent = await Customer.findOne({ email: 'agent@swiftparcel.in' });
  if (!existingAgent) {
    const hashedPassword = await bcrypt.hash('Agent@123', 10);
    await Customer.create({
      name: 'Ravi Agent',
      email: 'agent@swiftparcel.in',
      password: hashedPassword,
      phone: '9876543210',
      role: 'agent',
    });
    console.log('Seeded agent account: agent@swiftparcel.in / Agent@123');
  }

  const existingCustomer = await Customer.findOne({ email: 'customer@swiftparcel.in' });
  if (!existingCustomer) {
    const hashedPassword = await bcrypt.hash('Customer@123', 10);
    await Customer.create({
      name: 'Aarav Patel',
      email: 'customer@swiftparcel.in',
      password: hashedPassword,
      phone: '9876501234',
      role: 'customer',
    });
    console.log('Seeded customer account: customer@swiftparcel.in / Customer@123');
  }

  process.exit(0);
};

seedData().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
