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

const validUpdate = (overrides = {}) => ({
  name: 'Alpine Panorama Express',
  description: 'Journey through the Japanese Alps with stunning mountain views and traditional villages.',
  region: 'central',
  startStation: 'nagoya',
  endStation: 'toyama',
  duration: '4.5 hours',
  distance: 180,
  bestSeason: 'autumn',
  operatingMonths: [4, 5, 6, 7, 8, 9, 10, 11],
  highlights: ['Mount Tateyama views', 'Hida River gorge', 'Traditional alpine villages'],
  imageUrl: '/images/routes/alpine-panorama.png',
  ...overrides
});

describe('GET /trips-admin', () => {
  test('redirects a signed-out visitor to the login page', async () => {
    const response = await request(app).get('/trips-admin');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/login');
  });

  test('returns 403 for a signed-in customer', async () => {
    const agent = await signIn();
    const response = await agent.get('/trips-admin');

    expect(response.status).toBe(403);
    expect(response.text).toContain('permission');
  });

  test('shows the page to an admin', async () => {
    const agent = await signIn({ admin: true });
    const response = await agent.get('/trips-admin');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Trip Administration');
  });

  test('is linked from the admin dashboard', async () => {
    const agent = await signIn({ admin: true });
    const response = await agent.get('/admin-dashboard');

    expect(response.text).toContain('href="/trips-admin"');
  });
});

describe('GET /api/schedules', () => {
  test('returns every schedule from the starter data', async () => {
    const response = await request(app).get('/api/schedules');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(14);
  });
});

describe('PUT /api/trips/:id', () => {
  test('returns 401 when signed out', async () => {
    const response = await request(app).put('/api/trips/alpine-panorama').send(validUpdate());

    expect(response.status).toBe(401);
  });

  test('returns 403 for a customer', async () => {
    const agent = await signIn();
    const response = await agent.put('/api/trips/alpine-panorama').send(validUpdate());

    expect(response.status).toBe(403);
  });

  test('lets an admin update a trip', async () => {
    const agent = await signIn({ admin: true });
    const response = await agent.put('/api/trips/alpine-panorama').send(
      validUpdate({ name: 'Alpine Express', region: 'Central', operatingMonths: [11, 4, 4] })
    );

    expect(response.status).toBe(200);
    expect(response.body.name).toBe('Alpine Express');
    expect(response.body.region).toBe('central');
    expect(response.body.operatingMonths).toEqual([4, 11]);

    const fetched = await request(app).get('/api/trips/alpine-panorama');
    expect(fetched.body.name).toBe('Alpine Express');
  });

  test('never changes the id', async () => {
    const agent = await signIn({ admin: true });
    const response = await agent.put('/api/trips/alpine-panorama').send(validUpdate({ id: 'hacked' }));

    expect(response.status).toBe(200);
    expect(response.body.id).toBe('alpine-panorama');
    expect((await request(app).get('/api/trips/hacked')).status).toBe(404);
  });

  test('lets an admin choose different existing stations', async () => {
    const agent = await signIn({ admin: true });
    const response = await agent.put('/api/trips/alpine-panorama').send(
      validUpdate({ startStation: 'osaka', endStation: 'akita' })
    );

    expect(response.status).toBe(200);
    expect(response.body.startStation).toBe('osaka');
    expect(response.body.endStation).toBe('akita');
  });

  test('moves existing schedules onto the trip', async () => {
    const agent = await signIn({ admin: true });
    const response = await agent.put('/api/trips/alpine-panorama').send(
      validUpdate({ addScheduleIds: [3] })
    );

    expect(response.status).toBe(200);

    const alpine = await request(app).get('/api/trips/alpine-panorama/schedules');
    const coastal = await request(app).get('/api/trips/coastal-breeze/schedules');

    expect(alpine.body).toHaveLength(3);
    expect(coastal.body).toHaveLength(1);
  });

  test('returns 400 for a station or schedule that does not exist', async () => {
    const agent = await signIn({ admin: true });

    const badStation = await agent.put('/api/trips/alpine-panorama').send(
      validUpdate({ startStation: 'nowhere' })
    );
    const badSchedule = await agent.put('/api/trips/alpine-panorama').send(
      validUpdate({ addScheduleIds: [9999] })
    );

    expect(badStation.status).toBe(400);
    expect(badSchedule.status).toBe(400);
  });

  test('returns 400 for invalid trip information', async () => {
    const agent = await signIn({ admin: true });
    const attempts = [
      validUpdate({ name: '' }),
      validUpdate({ distance: -5 }),
      validUpdate({ distance: 'far' }),
      validUpdate({ bestSeason: 'monsoon' }),
      validUpdate({ operatingMonths: [13] }),
      validUpdate({ highlights: [''] })
    ];

    for (const body of attempts) {
      const response = await agent.put('/api/trips/alpine-panorama').send(body);
      expect(response.status).toBe(400);
    }

    const fetched = await request(app).get('/api/trips/alpine-panorama');
    expect(fetched.body.name).toBe('Alpine Panorama Express');
  });

  test('returns 404 for an unknown trip', async () => {
    const agent = await signIn({ admin: true });
    const response = await agent.put('/api/trips/does-not-exist').send(validUpdate());

    expect(response.status).toBe(404);
  });
});

describe('DELETE /api/trips/:id', () => {
  test('returns 401 when signed out', async () => {
    const response = await request(app).delete('/api/trips/winter-wetlands');

    expect(response.status).toBe(401);
  });

  test('returns 403 for a customer', async () => {
    const agent = await signIn();
    const response = await agent.delete('/api/trips/winter-wetlands');

    expect(response.status).toBe(403);
    expect((await request(app).get('/api/trips/winter-wetlands')).status).toBe(200);
  });

  test('returns 404 for an unknown trip', async () => {
    const agent = await signIn({ admin: true });
    const response = await agent.delete('/api/trips/does-not-exist');

    expect(response.status).toBe(404);
  });

  test('deletes the trip and its schedules but keeps its bookings', async () => {
    await request(app).post('/trips/book').send({
      scheduleId: 10,
      tripId: 'winter-wetlands',
      ticketClass: 'standard',
      selectedDay: 'monday',
      passengers: [{ firstName: 'Ada', lastName: 'Tester', email: ada.email, phone: '555-0100' }]
    });

    const agent = await signIn({ admin: true });
    const response = await agent.delete('/api/trips/winter-wetlands');

    expect(response.status).toBe(204);
    expect((await request(app).get('/api/trips/winter-wetlands')).status).toBe(404);
    expect(await getDb().collection('schedules').countDocuments({ tripId: 'winter-wetlands' })).toBe(0);
    expect(await getDb().collection('bookings').countDocuments({ tripId: 'winter-wetlands' })).toBe(1);
  });
});