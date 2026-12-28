import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';

const sortedNames = [
  'C11 Heritage Steam Set',
  'KiHa 261 North Scenic',
  'Series 287 Coastal Arrow',
  'Series E353 Limited Express'
];

describe('GET /api/trains', () => {
  test('returns a successful JSON response with data, query and pagination', async () => {
    const response = await request(app).get('/api/trains');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body.data).toBeInstanceOf(Array);
    expect(response.body.query).toEqual({ sort: 'name', order: 'asc' });
    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 10,
      totalItems: 4,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false
    });
  });

  test('returns the trains from the starter data, sorted by name', async () => {
    const response = await request(app).get('/api/trains');

    expect(response.status).toBe(200);
    expect(response.body.data.map((train) => train.name)).toEqual(sortedNames);
    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'series-e353',
          name: 'Series E353 Limited Express',
          powerSource: 'Electric'
        })
      ])
    );
  });

  test('returns a train added to the test database', async () => {
    await getDb().collection('trains').insertOne({
      id: 'test-express',
      name: 'Test Express',
      operator: 'Test Railway'
    });

    const response = await request(app).get('/api/trains');

    expect(response.status).toBe(200);
    expect(response.body.pagination.totalItems).toBe(5);
    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'test-express',
          name: 'Test Express'
        })
      ])
    );
  });
});

describe('GET /api/trains pagination', () => {
  test('returns only the requested number of trains', async () => {
    const response = await request(app).get('/api/trains?limit=2');

    expect(response.status).toBe(200);
    expect(response.body.data.map((train) => train.name)).toEqual(sortedNames.slice(0, 2));
    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 2,
      totalItems: 4,
      totalPages: 2,
      hasNextPage: true,
      hasPreviousPage: false
    });
  });

  test('returns different trains on the next page', async () => {
    const response = await request(app).get('/api/trains?page=2&limit=2');

    expect(response.status).toBe(200);
    expect(response.body.data.map((train) => train.name)).toEqual(sortedNames.slice(2));
    expect(response.body.pagination.hasNextPage).toBe(false);
    expect(response.body.pagination.hasPreviousPage).toBe(true);
  });

  test('never repeats a train across pages', async () => {
    const ids = [];

    for (const page of [1, 2, 3, 4]) {
      const response = await request(app).get(`/api/trains?page=${page}&limit=1`);
      ids.push(response.body.data[0].id);
    }

    expect(new Set(ids).size).toBe(4);
  });

  test('returns an empty page past the last page', async () => {
    const response = await request(app).get('/api/trains?page=3&limit=2');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
    expect(response.body.pagination.totalItems).toBe(4);
  });

  test('returns 400 for invalid page or limit values', async () => {
    const attempts = [
      ['page=abc', 'page'],
      ['page=0', 'page'],
      ['page=-1', 'page'],
      ['page=1&page=2', 'page'],
      ['limit=0', 'limit'],
      ['limit=51', 'limit'],
      ['limit=1.5', 'limit'],
      ['limit=', 'limit']
    ];

    for (const [query, field] of attempts) {
      const response = await request(app).get(`/api/trains?${query}`);

      expect(response.status).toBe(400);
      expect(response.body.errors[0].field).toBe(field);
    }
  });

  test('reports every invalid parameter', async () => {
    const response = await request(app).get('/api/trains?page=0&limit=100');

    expect(response.status).toBe(400);
    expect(response.body.errors.map((error) => error.field)).toEqual(['page', 'limit']);
  });

  test('accepts the maximum limit', async () => {
    const response = await request(app).get('/api/trains?limit=50');

    expect(response.status).toBe(200);
    expect(response.body.pagination.limit).toBe(50);
  });
});