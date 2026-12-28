import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';

const names = (response) => response.body.data.map((train) => train.name);

describe('GET /api/trains keyword search', () => {
  test('finds trains by a word in their name or type', async () => {
    const response = await request(app).get('/api/trains?q=steam');

    expect(response.status).toBe(200);
    expect(names(response)).toEqual(['C11 Heritage Steam Set']);
    expect(response.body.query).toEqual({ q: 'steam', sort: 'name', order: 'asc' });
  });

  test('finds trains by operator, description and best-for text', async () => {
    const operator = await request(app).get('/api/trains?q=hokkaido');
    const mountain = await request(app).get('/api/trains?q=mountain');

    expect(names(operator)).toEqual(['KiHa 261 North Scenic']);
    expect(names(mountain)).toEqual(['Series E353 Limited Express']);
  });

  test('matches a word that appears in several trains', async () => {
    const response = await request(app).get('/api/trains?q=express');

    expect(names(response)).toEqual([
      'KiHa 261 North Scenic',
      'Series 287 Coastal Arrow',
      'Series E353 Limited Express'
    ]);
  });

  test('matches any of several words', async () => {
    const response = await request(app).get('/api/trains?q=steam%20hokkaido');

    expect(names(response)).toEqual(['C11 Heritage Steam Set', 'KiHa 261 North Scenic']);
  });

  test('returns 200 with an empty list when nothing matches', async () => {
    const response = await request(app).get('/api/trains?q=zzzz');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 10,
      totalItems: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false
    });
  });

  test('returns 400 for an invalid search text', async () => {
    const empty = await request(app).get('/api/trains?q=');
    const blank = await request(app).get('/api/trains?q=%20%20');
    const tooLong = await request(app).get(`/api/trains?q=${'a'.repeat(101)}`);
    const repeated = await request(app).get('/api/trains?q=a&q=b');

    for (const response of [empty, blank, tooLong, repeated]) {
      expect(response.status).toBe(400);
      expect(response.body.errors[0].field).toBe('q');
    }
  });
});

describe('GET /api/trains power source filter', () => {
  test('returns only trains with that power source, ignoring case', async () => {
    const response = await request(app).get('/api/trains?powerSource=electric');

    expect(response.status).toBe(200);
    expect(names(response)).toEqual(['Series 287 Coastal Arrow', 'Series E353 Limited Express']);
    expect(response.body.query.powerSource).toBe('Electric');
  });

  test('combines with the keyword search', async () => {
    const diesel = await request(app).get('/api/trains?q=express&powerSource=Diesel');
    const electric = await request(app).get('/api/trains?q=express&powerSource=Electric');

    expect(names(diesel)).toEqual(['KiHa 261 North Scenic']);
    expect(electric.body.pagination.totalItems).toBe(2);
  });

  test('counts only the matching trains when paging', async () => {
    const first = await request(app).get('/api/trains?powerSource=Electric&limit=1');
    const second = await request(app).get('/api/trains?powerSource=Electric&limit=1&page=2');

    expect(first.body.data).toHaveLength(1);
    expect(first.body.pagination).toEqual({
      page: 1,
      limit: 1,
      totalItems: 2,
      totalPages: 2,
      hasNextPage: true,
      hasPreviousPage: false
    });
    expect(second.body.data[0].id).not.toBe(first.body.data[0].id);
    expect(second.body.pagination.hasNextPage).toBe(false);
  });

  test('returns 400 for a power source that is not supported', async () => {
    const response = await request(app).get('/api/trains?powerSource=Hybrid');

    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe('powerSource');
  });
});

describe('GET /api/trains sorting', () => {
  test('sorts by capacity in both directions', async () => {
    const ascending = await request(app).get('/api/trains?sort=capacity&order=asc');
    const descending = await request(app).get('/api/trains?sort=capacity&order=desc');

    expect(ascending.body.data.map((train) => train.capacity)).toEqual([180, 290, 330, 360]);
    expect(descending.body.data.map((train) => train.capacity)).toEqual([360, 330, 290, 180]);
  });

  test('sorts by top speed and reports the applied sort', async () => {
    const response = await request(app).get('/api/trains?sort=maxSpeedKmh&order=desc');

    expect(response.body.data.map((train) => train.maxSpeedKmh)).toEqual([130, 130, 120, 65]);
    expect(response.body.query).toEqual({ sort: 'maxSpeedKmh', order: 'desc' });
  });

  test('sorts by name descending', async () => {
    const response = await request(app).get('/api/trains?order=desc');

    expect(names(response)[0]).toBe('Series E353 Limited Express');
  });

  test('returns 400 for a field or direction that is not supported', async () => {
    const field = await request(app).get('/api/trains?sort=password');
    const direction = await request(app).get('/api/trains?order=sideways');

    expect(field.status).toBe(400);
    expect(field.body.errors[0].field).toBe('sort');
    expect(direction.status).toBe(400);
    expect(direction.body.errors[0].field).toBe('order');
  });
});

describe('GET /api/trains combined query', () => {
  test('applies search, filter, sort and paging together', async () => {
    const response = await request(app).get(
      '/api/trains?q=express&powerSource=Electric&sort=capacity&order=desc&limit=1'
    );

    expect(response.status).toBe(200);
    expect(names(response)).toEqual(['Series E353 Limited Express']);
    expect(response.body.query).toEqual({
      q: 'express',
      powerSource: 'Electric',
      sort: 'capacity',
      order: 'desc'
    });
    expect(response.body.pagination.totalItems).toBe(2);
  });

  test('reports every invalid parameter at once', async () => {
    const response = await request(app).get('/api/trains?page=0&q=&powerSource=Hybrid&sort=x&order=y');

    expect(response.status).toBe(400);
    expect(response.body.errors.map((error) => error.field)).toEqual([
      'page',
      'q',
      'powerSource',
      'sort',
      'order'
    ]);
  });
});