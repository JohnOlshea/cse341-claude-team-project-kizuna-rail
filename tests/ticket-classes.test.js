import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('GET /api/ticket-classes', () => {
  test('returns all ticket classes, cheapest first', async () => {
    const response = await request(app).get('/api/ticket-classes');

    expect(response.status).toBe(200);
    expect(response.body.map((ticketClass) => ticketClass.class)).toEqual([
      'standard',
      'premium',
      'first'
    ]);
  });

  test('excludes first class on a day it is not available', async () => {
    const response = await request(app).get('/api/ticket-classes?day=monday');

    expect(response.status).toBe(200);
    expect(response.body.map((ticketClass) => ticketClass.class)).toEqual([
      'standard',
      'premium'
    ]);
  });

  test('includes first class on a day it is available, ignoring case', async () => {
    const response = await request(app).get('/api/ticket-classes?day=SATURDAY');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(3);
  });

  test('returns 400 for an invalid day', async () => {
    const response = await request(app).get('/api/ticket-classes?day=funday');

    expect(response.status).toBe(400);
  });
});

describe('GET /trips/booking/:scheduleId', () => {
  test('renders the ticket options from the ticket-class model', async () => {
    const response = await request(app).get('/trips/booking/3');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Standard Class');
    expect(response.text).toContain('First Class');
  });
});