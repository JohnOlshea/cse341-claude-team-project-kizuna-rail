import { describe, expect, test, vi } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';
import {
  requireApiLogin,
  requireApiRole,
  requirePageLogin,
  requirePageRole
} from '../src/middleware/auth.js';

const ada = {
  displayName: 'Ada Lovelace',
  username: 'ada',
  email: 'ada@example.com',
  password: 'password123'
};

const register = (agent, body = ada) => agent.post('/register').type('form').send(body);
const login = (agent, email = ada.email, password = ada.password) => {
  return agent.post('/login').type('form').send({ email, password });
};

const makeAdmin = async (email) => {
  const adminRole = await getDb().collection('roles').findOne({ name: 'admin' });
  await getDb().collection('users').updateOne({ email }, { $set: { role: adminRole._id } });
};

describe('registration', () => {
  test('shows the register and login forms', async () => {
    expect((await request(app).get('/register')).status).toBe(200);
    expect((await request(app).get('/login')).status).toBe(200);
  });

  test('creates a customer with a hashed password', async () => {
    const response = await register(request(app));

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/login?registered=1');

    const stored = await getDb().collection('users').findOne({ email: ada.email });
    const customer = await getDb().collection('roles').findOne({ name: 'customer' });

    expect(stored.passwordHash).not.toBe(ada.password);
    expect(stored.passwordHash.startsWith('$2')).toBe(true);
    expect(stored.role.toString()).toBe(customer._id.toString());
  });

  test('ignores a role sent in the request', async () => {
    await register(request(app), { ...ada, role: 'admin' });

    const stored = await getDb().collection('users').findOne({ email: ada.email });
    const customer = await getDb().collection('roles').findOne({ name: 'customer' });

    expect(stored.role.toString()).toBe(customer._id.toString());
  });

  test('returns 409 for a duplicate email or username', async () => {
    await register(request(app));

    const sameEmail = await register(request(app), { ...ada, username: 'other' });
    const sameUsername = await register(request(app), { ...ada, email: 'other@example.com' });

    expect(sameEmail.status).toBe(409);
    expect(sameUsername.status).toBe(409);
  });

  test('returns 400 for missing fields or a short password', async () => {
    const missing = await register(request(app), { ...ada, username: '' });
    const short = await register(request(app), { ...ada, password: 'short' });

    expect(missing.status).toBe(400);
    expect(short.status).toBe(400);
  });
});

describe('login and logout', () => {
  test('returns 401 for a wrong password or an unknown email', async () => {
    await register(request(app));

    const wrongPassword = await login(request(app), ada.email, 'wrong-password');
    const unknownEmail = await login(request(app), 'nobody@example.com');

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
  });

  test('redirects a customer to the user dashboard after login', async () => {
    await register(request(app));
    const response = await login(request(app));

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/dashboard');
  });

  test('redirects an admin to the admin dashboard after login', async () => {
    await register(request(app));
    await makeAdmin(ada.email);
    const response = await login(request(app));

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/admin-dashboard');
  });

  test('ends the session on logout', async () => {
    const agent = request.agent(app);
    await register(agent);
    await makeAdmin(ada.email);
    await login(agent);

    expect((await agent.get('/admin-dashboard')).status).toBe(200);

    const loggedOut = await agent.post('/logout');
    expect(loggedOut.status).toBe(302);
    expect(loggedOut.headers.location).toBe('/login');

    const after = await agent.get('/admin-dashboard');
    expect(after.status).toBe(302);
    expect(after.headers.location).toBe('/login');
  });
});

describe('GET /admin-dashboard', () => {
  test('redirects a signed-out visitor to the login page', async () => {
    const response = await request(app).get('/admin-dashboard');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/login');
  });

  test('returns 403 for a signed-in customer', async () => {
    const agent = request.agent(app);
    await register(agent);
    await login(agent);

    const response = await agent.get('/admin-dashboard');

    expect(response.status).toBe(403);
    expect(response.text).toContain('permission');
  });

  test('shows the dashboard to an admin', async () => {
    const agent = request.agent(app);
    await register(agent);
    await makeAdmin(ada.email);
    await login(agent);

    const response = await agent.get('/admin-dashboard');

    expect(response.status).toBe(200);
    expect(response.text).toContain('Welcome to the Admin Dashboard');
  });
});

describe('auth middleware', () => {
  const createRes = () => {
    const res = { statusCode: null, body: null, redirectedTo: null, rendered: null };
    res.status = (code) => {
      res.statusCode = code;
      return res;
    };
    res.json = (body) => {
      res.body = body;
      return res;
    };
    res.redirect = (path) => {
      res.redirectedTo = path;
      return res;
    };
    res.render = (view) => {
      res.rendered = view;
      return res;
    };
    return res;
  };

  const customer = { id: '1', role: 'customer' };
  const admin = { id: '2', role: 'admin' };

  test('requireApiLogin returns 401 JSON without a user and continues with one', () => {
    const res = createRes();
    const next = vi.fn();

    requireApiLogin({ user: null }, res, next);
    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ message: 'Authentication required' });
    expect(next).not.toHaveBeenCalled();

    requireApiLogin({ user: customer }, createRes(), next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  test('requirePageLogin redirects to /login without a user and continues with one', () => {
    const res = createRes();
    const next = vi.fn();

    requirePageLogin({ user: null }, res, next);
    expect(res.redirectedTo).toBe('/login');
    expect(next).not.toHaveBeenCalled();

    requirePageLogin({ user: customer }, createRes(), next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  test('requireApiRole returns 401 without a user, 403 for the wrong role, and continues for the right role', () => {
    const guard = requireApiRole('admin');
    const next = vi.fn();

    const signedOut = createRes();
    guard({ user: null }, signedOut, next);
    expect(signedOut.statusCode).toBe(401);

    const wrongRole = createRes();
    guard({ user: customer }, wrongRole, next);
    expect(wrongRole.statusCode).toBe(403);
    expect(wrongRole.body).toEqual({ message: 'Forbidden' });
    expect(next).not.toHaveBeenCalled();

    guard({ user: admin }, createRes(), next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  test('requirePageRole redirects without a user, renders 403 for the wrong role, and continues for the right role', () => {
    const guard = requirePageRole('admin');
    const next = vi.fn();

    const signedOut = createRes();
    guard({ user: null }, signedOut, next);
    expect(signedOut.redirectedTo).toBe('/login');

    const wrongRole = createRes();
    guard({ user: customer }, wrongRole, next);
    expect(wrongRole.statusCode).toBe(403);
    expect(wrongRole.rendered).toBe('errors/403');
    expect(next).not.toHaveBeenCalled();

    guard({ user: admin }, createRes(), next);
    expect(next).toHaveBeenCalledTimes(1);
  });
});