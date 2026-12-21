import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';

const validBooking = {
  scheduleId: 1,
  tripId: 'alpine-panorama',
  ticketClass: 'standard',
  selectedDay: 'monday',
  passengers: [
    { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', phone: '555-0100' }
  ]
};

describe('GET /api/bookings', () => {
  test('returns an empty array when there are no bookings', async () => {
    const response = await request(app).get('/api/bookings');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });
});

describe('POST /trips/book', () => {
  test('creates a booking and redirects to its confirmation page', async () => {
    const created = await request(app).post('/trips/book').send(validBooking);

    expect(created.status).toBe(302);
    expect(created.headers.location).toMatch(/^\/trips\/confirmation\/JR[A-Z0-9]+$/);

    const page = await request(app).get(created.headers.location);
    expect(page.status).toBe(200);
    expect(page.text).toContain('Ada Lovelace');

    const list = await request(app).get('/api/bookings');
    expect(list.body).toHaveLength(1);
    expect(list.body[0].passengers).toHaveLength(1);
  });

  test('returns 400 when passengers are missing', async () => {
    const { passengers, ...withoutPassengers } = validBooking;
    const response = await request(app).post('/trips/book').send(withoutPassengers);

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