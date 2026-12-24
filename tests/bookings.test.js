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

const bookingBody = (passengers) => ({
  scheduleId: 1,
  tripId: 'alpine-panorama',
  ticketClass: 'standard',
  selectedDay: 'monday',
  passengers
});

const updateBody = (overrides = {}) => ({
  ticketClass: 'premium',
  selectedDay: 'tuesday',
  passengers: [passenger('Ada', ada.email)],
  ...overrides
});

const bookTrip = async (passengers) => {
  const response = await request(app).post('/trips/book').send(bookingBody(passengers));

  return response.headers.location.split('/').pop();
};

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

const stored = (id) => getDb().collection('bookings').findOne({ id });

describe('GET /api/bookings', () => {
  test('returns 401 JSON when signed out', async () => {
    const response = await request(app).get('/api/bookings');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: 'Authentication required' });
  });

  test('returns every booking to an admin', async () => {
    await bookTrip([passenger('Ada', ada.email)]);
    await bookTrip([passenger('Grace', 'grace@example.com')]);

    const agent = await signIn({ admin: true });
    const response = await agent.get('/api/bookings');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
  });

  test('returns only their own bookings to a customer, ignoring email case', async () => {
    await bookTrip([passenger('Bob', 'bob@example.com'), passenger('Ada', 'ADA@Example.com')]);
    await bookTrip([passenger('Grace', 'grace@example.com')]);

    const agent = await signIn();
    const response = await agent.get('/api/bookings');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
  });

  test('returns an empty array to a customer with no bookings', async () => {
    await bookTrip([passenger('Grace', 'grace@example.com')]);

    const agent = await signIn();
    const response = await agent.get('/api/bookings');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });
});

describe('POST /trips/book', () => {
  test('creates a booking and redirects to its confirmation page', async () => {
    const created = await request(app).post('/trips/book').send(bookingBody([passenger('Ada', ada.email)]));

    expect(created.status).toBe(302);
    expect(created.headers.location).toMatch(/^\/trips\/confirmation\/JR[A-Z0-9]+$/);

    const page = await request(app).get(created.headers.location);
    expect(page.status).toBe(200);
    expect(page.text).toContain('Ada Tester');

    const agent = await signIn({ admin: true });
    const list = await agent.get('/api/bookings');
    expect(list.body).toHaveLength(1);
    expect(list.body[0].passengers).toHaveLength(1);
  });

  test('returns 400 when passengers are missing', async () => {
    const response = await request(app).post('/trips/book').send({
      scheduleId: 1,
      tripId: 'alpine-panorama',
      ticketClass: 'standard',
      selectedDay: 'monday'
    });

    expect(response.status).toBe(400);
  });
});

describe('booking pages', () => {
  test('confirmation page returns 404 for an unknown booking', async () => {
    const response = await request(app).get('/trips/confirmation/UNKNOWN');

    expect(response.status).toBe(404);
  });

  test('booking page returns 404 for an unknown schedule', async () => {
    const response = await request(app).get('/trips/booking/9999');

    expect(response.status).toBe(404);
  });
});

describe('GET /bookings-admin', () => {
  test('redirects a signed-out visitor to the login page', async () => {
    const response = await request(app).get('/bookings-admin');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/login');
  });

  test('shows the page to a signed-in user', async () => {
    const agent = await signIn();
    const response = await agent.get('/bookings-admin');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Your Bookings');
  });

  test('is linked from the admin dashboard', async () => {
    const agent = await signIn({ admin: true });
    const response = await agent.get('/admin-dashboard');

    expect(response.text).toContain('href="/bookings-admin"');
  });
});

describe('PUT /api/bookings/:id', () => {
  test('returns 401 when signed out', async () => {
    const id = await bookTrip([passenger('Ada', ada.email)]);
    const response = await request(app).put(`/api/bookings/${id}`).send(updateBody());

    expect(response.status).toBe(401);
  });

  test('lets a passenger update their booking', async () => {
    const id = await bookTrip([passenger('Ada', 'ADA@Example.com')]);
    const agent = await signIn();

    const response = await agent.put(`/api/bookings/${id}`).send(updateBody());

    expect(response.status).toBe(200);
    expect(response.body.ticketClass).toBe('premium');
    expect(response.body.selectedDay).toBe('tuesday');
    expect((await stored(id)).ticketClass).toBe('premium');
  });

  test('returns 403 when the user is not a passenger', async () => {
    const id = await bookTrip([passenger('Grace', 'grace@example.com')]);
    const agent = await signIn();

    const response = await agent.put(`/api/bookings/${id}`).send(updateBody());

    expect(response.status).toBe(403);
    expect((await stored(id)).ticketClass).toBe('standard');
  });

  test('lets an admin update any booking', async () => {
    const id = await bookTrip([passenger('Grace', 'grace@example.com')]);
    const agent = await signIn({ admin: true });

    const response = await agent.put(`/api/bookings/${id}`).send(
      updateBody({ passengers: [passenger('Grace', 'grace@example.com')] })
    );

    expect(response.status).toBe(200);
    expect(response.body.ticketClass).toBe('premium');
  });

  test('ignores attempts to change the trip or schedule', async () => {
    const id = await bookTrip([passenger('Ada', ada.email)]);
    const agent = await signIn();

    const response = await agent.put(`/api/bookings/${id}`).send(
      updateBody({ tripId: 'gorge-explorer', scheduleId: 7 })
    );

    expect(response.status).toBe(200);
    expect(response.body.tripId).toBe('alpine-panorama');
    expect(response.body.scheduleId).toBe(1);
  });

  test('returns 400 for invalid booking information', async () => {
    const id = await bookTrip([passenger('Ada', ada.email)]);
    const agent = await signIn();

    const badDay = await agent.put(`/api/bookings/${id}`).send(updateBody({ selectedDay: 'funday' }));
    const noPassengers = await agent.put(`/api/bookings/${id}`).send(updateBody({ passengers: [] }));
    const noPhone = await agent.put(`/api/bookings/${id}`).send(
      updateBody({ passengers: [{ firstName: 'Ada', lastName: 'Tester', email: ada.email, phone: '' }] })
    );
    const noTicket = await agent.put(`/api/bookings/${id}`).send(updateBody({ ticketClass: '' }));

    expect(badDay.status).toBe(400);
    expect(noPassengers.status).toBe(400);
    expect(noPhone.status).toBe(400);
    expect(noTicket.status).toBe(400);
    expect((await stored(id)).selectedDay).toBe('monday');
  });

  test('returns 404 for an unknown booking', async () => {
    const agent = await signIn({ admin: true });

    const response = await agent.put('/api/bookings/UNKNOWN').send(updateBody());

    expect(response.status).toBe(404);
  });
});

describe('DELETE /api/bookings/:id', () => {
  test('returns 401 when signed out', async () => {
    const id = await bookTrip([passenger('Ada', ada.email)]);
    const response = await request(app).delete(`/api/bookings/${id}`);

    expect(response.status).toBe(401);
    expect(await stored(id)).not.toBeNull();
  });

  test('lets a passenger delete their booking', async () => {
    const id = await bookTrip([passenger('Bob', 'bob@example.com'), passenger('Ada', ada.email)]);
    const agent = await signIn();

    const response = await agent.delete(`/api/bookings/${id}`);

    expect(response.status).toBe(204);
    expect(await stored(id)).toBeNull();
  });

  test('returns 403 when the user is not a passenger', async () => {
    const id = await bookTrip([passenger('Grace', 'grace@example.com')]);
    const agent = await signIn();

    const response = await agent.delete(`/api/bookings/${id}`);

    expect(response.status).toBe(403);
    expect(await stored(id)).not.toBeNull();
  });

  test('lets an admin delete any booking', async () => {
    const id = await bookTrip([passenger('Grace', 'grace@example.com')]);
    const agent = await signIn({ admin: true });

    const response = await agent.delete(`/api/bookings/${id}`);

    expect(response.status).toBe(204);
    expect(await stored(id)).toBeNull();
  });

  test('returns 404 for an unknown booking', async () => {
    const agent = await signIn({ admin: true });

    const response = await agent.delete('/api/bookings/UNKNOWN');

    expect(response.status).toBe(404);
  });
});