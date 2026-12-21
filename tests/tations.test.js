import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('GET /api/stations', () => {
  test('returns all stations from the starter data', async () => {
    const response = await request(app).get('/api/stations');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(12);
  });
});

describe('GET /api/stations/:id', () => {
  test('returns one station', async () => {
    const response = await request(app).get('/api/stations/nagoya');

    expect(response.status).toBe(200);
    expect(response.body.name).toBe('Nagoya Station');
    expect(response.body.facilities).toHaveLength(5);
  });

  test('returns 404 for an unknown id', async () => {
    const response = await request(app).get('/api/stations/does-not-exist');

    expect(response.status).toBe(404);
  });
});