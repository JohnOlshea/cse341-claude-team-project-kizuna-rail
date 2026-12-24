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

const grace = {
  displayName: 'Grace Hopper',
  username: 'grace',
  email: 'grace@example.com',
  password: 'password123'
};

const unknownId = '64f1a2b3c4d5e6f7a8b9c0d1';

const register = (user) => request(app).post('/register').type('form').send(user);

const idOf = async (email) => {
  const found = await getDb().collection('users').findOne({ email });
  return found._id.toString();
};

const signIn = async (user, { admin = false } = {}) => {
  const agent = request.agent(app);

  await agent.post('/register').type('form').send(user);

  if (admin) {
    const adminRole = await getDb().collection('roles').findOne({ name: 'admin' });
    await getDb().collection('users').updateOne(
      { email: user.email },
      { $set: { role: adminRole._id } }
    );
  }

  await agent.post('/login').type('form').send({ email: user.email, password: user.password });
  return agent;
};

const body = (overrides = {}) => ({
  displayName: ada.displayName,
  username: ada.username,
  email: ada.email,
  ...overrides
});

describe('GET /users-admin', () => {
  test('redirects a signed-out visitor to the login page', async () => {
    const response = await request(app).get('/users-admin');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/login');
  });

  test('shows the page to a signed-in user', async () => {
    const agent = await signIn(ada);
    const response = await agent.get('/users-admin');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Your Account');
  });

  test('is linked from the admin dashboard', async () => {
    const agent = await signIn(ada, { admin: true });
    const response = await agent.get('/admin-dashboard');

    expect(response.text).toContain('href="/users-admin"');
  });
});

describe('GET /api/users', () => {
  test('returns 401 JSON when signed out', async () => {
    const response = await request(app).get('/api/users');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: 'Authentication required' });
  });

  test('returns only their own user to a customer', async () => {
    await register(grace);
    const agent = await signIn(ada);
    const response = await agent.get('/api/users');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].email).toBe(ada.email);
    expect(response.body[0].role).toBe('customer');
  });

  test('returns every user to an admin, without password hashes', async () => {
    await register(grace);
    const agent = await signIn(ada, { admin: true });
    const response = await agent.get('/api/users');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    response.body.forEach((user) => {
      expect(user).not.toHaveProperty('passwordHash');
    });
  });
});

describe('PUT /api/users/:id', () => {
  test('returns 401 when signed out', async () => {
    const response = await request(app).put(`/api/users/${unknownId}`).send(body());

    expect(response.status).toBe(401);
  });

  test('lets a user update themselves and refreshes the session', async () => {
    const agent = await signIn(ada);
    const adaId = await idOf(ada.email);

    const response = await agent.put(`/api/users/${adaId}`).send(body({ displayName: 'Ada King' }));

    expect(response.status).toBe(200);
    expect(response.body.displayName).toBe('Ada King');

    const dashboard = await agent.get('/dashboard');
    expect(dashboard.text).toContain('Welcome, Ada King');
  });

  test('returns 403 when a customer updates someone else', async () => {
    await register(grace);
    const graceId = await idOf(grace.email);
    const agent = await signIn(ada);

    const response = await agent.put(`/api/users/${graceId}`).send(body({ displayName: 'Hacked' }));

    expect(response.status).toBe(403);

    const stored = await getDb().collection('users').findOne({ email: grace.email });
    expect(stored.displayName).toBe('Grace Hopper');
  });

  test('lets an admin update another user', async () => {
    await register(grace);
    const graceId = await idOf(grace.email);
    const agent = await signIn(ada, { admin: true });

    const response = await agent.put(`/api/users/${graceId}`).send({
      displayName: 'Grace Murray Hopper',
      username: grace.username,
      email: grace.email
    });

    expect(response.status).toBe(200);
    expect(response.body.displayName).toBe('Grace Murray Hopper');
  });

  test('does not allow changing the role through the request', async () => {
    const agent = await signIn(ada);
    const adaId = await idOf(ada.email);

    const response = await agent.put(`/api/users/${adaId}`).send(body({ role: 'admin' }));

    expect(response.status).toBe(200);
    expect(response.body.role).toBe('customer');
  });

  test('returns 409 for an email that is already registered', async () => {
    await register(grace);
    const agent = await signIn(ada);
    const adaId = await idOf(ada.email);

    const response = await agent.put(`/api/users/${adaId}`).send(body({ email: grace.email }));

    expect(response.status).toBe(409);
  });

  test('returns 400 when a field is missing', async () => {
    const agent = await signIn(ada);
    const adaId = await idOf(ada.email);

    const response = await agent.put(`/api/users/${adaId}`).send(body({ username: '' }));

    expect(response.status).toBe(400);
  });

  test('returns 404 for an unknown id and 400 for an invalid id when admin', async () => {
    const agent = await signIn(ada, { admin: true });

    expect((await agent.put(`/api/users/${unknownId}`).send(body())).status).toBe(404);
    expect((await agent.put('/api/users/not-an-id').send(body())).status).toBe(400);
  });
});

describe('DELETE /api/users/:id', () => {
  test('returns 401 when signed out', async () => {
    const response = await request(app).delete(`/api/users/${unknownId}`);

    expect(response.status).toBe(401);
  });

  test('returns 403 when a customer deletes someone else', async () => {
    await register(grace);
    const graceId = await idOf(grace.email);
    const agent = await signIn(ada);

    const response = await agent.delete(`/api/users/${graceId}`);

    expect(response.status).toBe(403);
    expect(await getDb().collection('users').findOne({ email: grace.email })).not.toBeNull();
  });

  test('lets an admin delete another user', async () => {
    await register(grace);
    const graceId = await idOf(grace.email);
    const agent = await signIn(ada, { admin: true });

    const response = await agent.delete(`/api/users/${graceId}`);
    expect(response.status).toBe(204);

    const list = await agent.get('/api/users');
    expect(list.body).toHaveLength(1);
  });

  test('lets a user delete themselves and ends their session', async () => {
    const agent = await signIn(ada);
    const adaId = await idOf(ada.email);

    const response = await agent.delete(`/api/users/${adaId}`);
    expect(response.status).toBe(204);
    expect(await getDb().collection('users').findOne({ email: ada.email })).toBeNull();

    const after = await agent.get('/api/users');
    expect(after.status).toBe(401);
  });

  test('returns 404 for an unknown id when admin', async () => {
    const agent = await signIn(ada, { admin: true });

    const response = await agent.delete(`/api/users/${unknownId}`);

    expect(response.status).toBe(404);
  });
});