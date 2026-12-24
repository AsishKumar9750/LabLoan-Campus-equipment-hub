import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { connectMongo, disconnectMongo } from '../src/db/index.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

let mongod: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await connectMongo(mongod.getUri());
});

afterAll(async () => {
  await disconnectMongo();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  await mongoose.connection.dropDatabase();
  await seedDatabase();
});

async function loginAs(email: string) {
  const res = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
  expect(res.status).toBe(200);
  return res.body.token as string;
}

describe('LabLoan REST API integration', () => {
  it('returns health check and handles login/register/me', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Clara Student',
      email: 'clara@labloan.edu',
      password: 'password123',
      student_id: 'STU-2026-999',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.user.role).toBe('student');

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${reg.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('clara@labloan.edu');
  });

  it('enforces instant booking overlap 409, overdue filter, and RBAC across endpoints', async () => {
    const aliceToken = await loginAs('alice@labloan.edu');
    const bobToken = await loginAs('bob@labloan.edu');
    const adminToken = await loginAs('admin@labloan.edu');
    const eceTechToken = await loginAs('tech.ece@labloan.edu');

    // Student cannot access admin users list
    expect((await request(app).get('/api/users').set('Authorization', `Bearer ${aliceToken}`)).status).toBe(403);
    // Student cannot access damage reports
    expect((await request(app).get('/api/damage-reports').set('Authorization', `Bearer ${aliceToken}`)).status).toBe(403);

    // Overdue items exist from seed
    const overdueRes = await request(app)
      .get('/api/bookings?overdue=true')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overdueRes.status).toBe(200);
    expect(overdueRes.body.bookings.length).toBeGreaterThanOrEqual(2);

    // Find an available CS item (CS-SEN-001)
    const eqRes = await request(app).get('/api/equipment?q=DHT22').set('Authorization', `Bearer ${aliceToken}`);
    expect(eqRes.status).toBe(200);
    const sensorId = eqRes.body.equipment[0].id as string;

    const start = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const end = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();

    const book1 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ equipment_id: sensorId, purpose: 'Demo test', start_time: start, end_time: end });
    expect(book1.status).toBe(201);

    // Overlapping booking blocked
    const bookOverlap = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ equipment_id: sensorId, purpose: 'Overlap', start_time: start, end_time: end });
    expect(bookOverlap.status).toBe(409);

    // ECE tech cannot checkout CS sensor
    const forbiddenCheckout = await request(app)
      .post(`/api/bookings/${book1.body.booking.id}/checkout`)
      .set('Authorization', `Bearer ${eceTechToken}`);
    expect(forbiddenCheckout.status).toBe(403);

    // Admin checks out and returns as damaged -> quarantine
    const okCheckout = await request(app)
      .post(`/api/bookings/${book1.body.booking.id}/checkout`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(okCheckout.status).toBe(200);
    expect(okCheckout.body.booking.status).toBe('checked_out');

    const okReturn = await request(app)
      .post(`/api/bookings/${book1.body.booking.id}/return`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ return_condition: 'damaged', severity: 'moderate', return_notes: 'Bent pin' });
    expect(okReturn.status).toBe(200);
    expect(okReturn.body.damage_report.status).toBe('open');

    // Summary reflects updated state
    const summary = await request(app).get('/api/dashboard/summary').set('Authorization', `Bearer ${adminToken}`);
    expect(summary.status).toBe(200);
    expect(summary.body.totals.equipment).toBeGreaterThanOrEqual(16);
  });
});
