import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { sampleProducts } from './seedData.js';

async function seed() {
  try {
    await connectDB();

    await Promise.all([Product.deleteMany({}), User.deleteMany({})]);

    const admin = await User.create({
      name: 'Store Admin',
      email: 'admin@kanso.store',
      password: 'Password123!',
      role: 'admin',
      defaultAddress: {
        fullName: 'Store Admin',
        phone: '+1 555-0100',
        street: '100 Market Street, Suite 400',
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94105',
        country: 'United States',
      },
    });

    const customer = await User.create({
      name: 'Aarav Mehta',
      email: 'customer@kanso.store',
      password: 'Password123!',
      role: 'customer',
      defaultAddress: {
        fullName: 'Aarav Mehta',
        phone: '+1 555-0142',
        street: '420 Evergreen Terrace',
        city: 'Austin',
        state: 'TX',
        postalCode: '78701',
        country: 'United States',
      },
    });

    const createdProducts = await Product.insertMany(sampleProducts);
    console.log(`Seeded ${createdProducts.length} products.`);
    console.log(`Admin login: ${admin.email} / Password123!`);
    console.log(`Customer login: ${customer.email} / Password123!`);

    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    await mongoose.connection.close();
    process.exit(1);
  }
}

seed();
