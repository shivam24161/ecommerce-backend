import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import Product from '../src/models/Product.js';
import User from '../src/models/User.js';
import { sampleProducts } from '../src/seed/seedData.js';

let mongod;
let customerToken;
let adminToken;
let seededProduct;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  await User.create({
    name: 'Admin Tester',
    email: 'admin@test.com',
    password: 'Password123!',
    role: 'admin',
  });

  const products = await Product.insertMany(sampleProducts.slice(0, 3));
  seededProduct = products[0];
});

after(async () => {
  await mongoose.connection.close();
  if (mongod) await mongod.stop();
});

describe('E-commerce API with Joi validation and Mongoose', () => {
  it('rejects invalid registration payload via Joi', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.ok(Array.isArray(res.body.errors));
    assert.ok(res.body.errors.length >= 2);
  });

  it('registers a customer and logs in admin', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Maya Patel',
      email: 'maya@test.com',
      password: 'Password123!',
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.body.data.token);
    customerToken = reg.body.data.token;

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@test.com',
      password: 'Password123!',
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.data.token;
  });

  it('lists and filters products with pagination', async () => {
    const res = await request(app).get('/api/products?category=Electronics&sort=price_asc');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.products.length, 2);
    assert.ok(res.body.data.products[0].price <= res.body.data.products[1].price);
  });

  it('blocks non-admin from creating product and lets admin create one', async () => {
    const forbidden = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        name: 'Test Item',
        description: 'A long enough product description for Joi',
        price: 50,
        category: 'Accessories',
        brand: 'TestBrand',
        images: ['/products/watch.svg'],
        stock: 5,
      });
    assert.equal(forbidden.status, 403);

    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Canvas Tote Bag',
        description: 'Heavyweight everyday carryall tote bag in natural cotton.',
        price: 45,
        category: 'Accessories',
        brand: 'Trail & Co',
        images: ['/products/duffel.svg'],
        stock: 10,
      });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.product.slug, 'canvas-tote-bag');
  });

  it('manages cart items and enforces stock validation', async () => {
    const addRes = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: seededProduct._id.toString(), quantity: 2 });
    assert.equal(addRes.status, 200);
    assert.equal(addRes.body.data.itemCount, 2);

    const overStock = await request(app)
      .put(`/api/cart/items/${seededProduct._id}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ quantity: 99 });
    assert.equal(overStock.status, 400);
  });

  it('creates an order, decrements stock, clears cart, and allows customer review', async () => {
    const initialStock = seededProduct.stock;

    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        orderItems: [{ product: seededProduct._id.toString(), quantity: 2 }],
        shippingAddress: {
          fullName: 'Maya Patel',
          phone: '555-0199',
          street: '742 Maple Ave',
          city: 'Seattle',
          state: 'WA',
          postalCode: '98101',
          country: 'United States',
        },
        paymentMethod: 'card',
      });

    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.body.data.order.isPaid, true);
    assert.equal(orderRes.body.data.order.status, 'processing');

    const refreshedProduct = await Product.findById(seededProduct._id);
    assert.equal(refreshedProduct.stock, initialStock - 2);

    const cartRes = await request(app)
      .get('/api/cart')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(cartRes.body.data.itemCount, 0);

    const reviewRes = await request(app)
      .post(`/api/products/${seededProduct._id}/reviews`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 5, comment: 'Crisp studio sound and very comfortable.' });
    assert.equal(reviewRes.status, 201);
    assert.equal(reviewRes.body.data.product.numReviews, 1);
    assert.equal(reviewRes.body.data.product.rating, 5);
  });
});
