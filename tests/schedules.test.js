import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('GET /api/trips/:id/schedules', () => {
  test('returns all schedules for a trip', async () => {
    const response = await request(app).get('/api/trips/alpine-panorama/schedules');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
  });

  test('returns schedules when the trip operates in the month', async () => {
    const response = await request(app).get('/api/trips/alpine-panorama/schedules?month=5');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
  });

  test('returns an empty array when the trip does not operate in the month', async () => {
    const response = await request(app).get('/api/trips/alpine-panorama/schedules?month=1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  test('returns 400 for an invalid month', async () => {
    const tooHigh = await request(app).get('/api/trips/alpine-panorama/schedules?month=13');
    const notANumber = await request(app).get('/api/trips/alpine-panorama/schedules?month=abc');

    expect(tooHigh.status).toBe(400);
    expect(notANumber.status).toBe(400);
  });

  test('returns 404 for an unknown trip', async () => {
    const response = await request(app).get('/api/trips/does-not-exist/schedules');

    expect(response.status).toBe(404);
  });
});