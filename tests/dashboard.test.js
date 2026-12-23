import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';

const ada = {
  displayName: 'Ada Lovelace',
  username: 'ada',
  email: 'ada@example.com',
  password: 'password123'
};

const passenger = (firstName, email) => ({
  firstName,
  lastName: 'Tester',
  email,
  phone: '555-0100'
});

const booking = (passengers) => ({
  scheduleId: 1,
  tripId: 'alpine-panorama',
  ticketClass: 'standard',
  selectedDay: 'monday',
  passengers
});

const signIn = async ({ admin = false } = {}) => {
  const agent = request.agent(app);

  await agent.post('/register').type('form').send(ada);

  if (admin) {
    const adminRole = await getDb().collection('roles').findOne({ name: 'admin' });
    await getDb().collection('users').updateOne(
      { email: ada.email },
      { $set: { role: adminRole._id } }
    );
  }

  await agent.post('/login').type('form').send({ email: ada.email, password: ada.password });
  return agent;
};

describe('GET /dashboard', () => {
  test('redirects a signed-out visitor to the login page', async () => {
    const response = await request(app).get('/dashboard');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/login');
  });

  test('welcomes a signed-in user and links to the admin pages', async () => {
    const agent = await signIn();
    const response = await agent.get('/dashboard');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Welcome, Ada Lovelace');
    expect(response.text).toContain('href="/bookings-admin"');
    expect(response.text).toContain('href="/users-admin"');
  });
});

describe('header navigation', () => {
  test('shows Register and Login to a signed-out visitor', async () => {
    const response = await request(app).get('/');

    expect(response.text).toContain('href="/register"');
    expect(response.text).toContain('href="/login"');
    expect(response.text).not.toContain('action="/logout"');
    expect(response.text).not.toContain('>Dashboard<');
  });

  test('shows Dashboard and Logout to a signed-in customer', async () => {
    const agent = await signIn();
    const response = await agent.get('/');

    expect(response.text).toContain('href="/dashboard"');
    expect(response.text).toContain('action="/logout"');
    expect(response.text).not.toContain('href="/register"');
    expect(response.text).not.toContain('href="/login"');
  });

  test('points an admin to the admin dashboard', async () => {
    const agent = await signIn({ admin: true });
    const response = await agent.get('/');

    expect(response.text).toContain('href="/admin-dashboard"');
    expect(response.text).not.toContain('href="/dashboard"');
  });
});

describe('GET /api/bookings/me', () => {
  test('returns 401 JSON when signed out', async () => {
    const response = await request(app).get('/api/bookings/me');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: 'Authentication required' });
  });

  test('returns only bookings where the user is a passenger, ignoring email case', async () => {
    await request(app).post('/trips/book').send(
      booking([passenger('Bob', 'bob@example.com'), passenger('Ada', 'ADA@Example.com')])
    );
    await request(app).post('/trips/book').send(booking([passenger('Grace', 'grace@example.com')]));

    const agent = await signIn();
    const response = await agent.get('/api/bookings/me');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].passengers).toHaveLength(2);
  });

  test('returns an empty array when the user has no bookings', async () => {
    await request(app).post('/trips/book').send(booking([passenger('Grace', 'grace@example.com')]));

    const agent = await signIn();
    const response = await agent.get('/api/bookings/me');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });
});