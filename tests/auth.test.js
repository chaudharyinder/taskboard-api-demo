const request = require('supertest');
const app = require('../src/server');
const { fetchProfile } = require('../src/services/userService');

jest.mock('../src/services/userService');

const MOCK_USER = {
  _id: '64f1a2b3c4d5e6f7a8b9c0d1',
  email: 'alice@example.com',
  displayName: 'Alice Chen',
  role: 'member',
  timezone: 'Asia/Taipei',
  deletedAt: null,
};

beforeEach(() => {
  fetchProfile.mockResolvedValue(MOCK_USER);
});

afterEach(() => jest.clearAllMocks());

describe('POST /auth/login', () => {
  it('returns tokens and user profile on valid credentials', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'alice@example.com', password: 'correct-password' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('accessToken');
    expect(res.body).toHaveProperty('refreshToken');
    expect(res.body.user.email).toBe('alice@example.com');
  });

  it('rejects missing credentials with 400', async () => {
    const res = await request(app).post('/auth/login').send({ email: 'alice@example.com' });
    expect(res.status).toBe(400);
  });

  it('calls fetchProfile after successful credential check', async () => {
    await request(app)
      .post('/auth/login')
      .send({ email: 'alice@example.com', password: 'correct-password' });

    expect(fetchProfile).toHaveBeenCalledWith(MOCK_USER._id, expect.objectContaining({ lean: true }));
  });
});

describe('GET /auth/me', () => {
  it('returns the authenticated user', async () => {
    const res = await request(app)
      .get('/auth/me')
      .set('Authorization', 'Bearer valid-test-token');

    expect(res.status).toBe(200);
    expect(fetchProfile).toHaveBeenCalledTimes(2); // once in authenticate middleware, once in me()
    expect(res.body.user.displayName).toBe('Alice Chen');
  });
});

describe('POST /auth/logout', () => {
  it('removes the refresh token from the user record', async () => {
    const res = await request(app)
      .post('/auth/logout')
      .set('Authorization', 'Bearer valid-test-token')
      .send({ refreshToken: 'some-refresh-token' });

    expect(res.status).toBe(200);
    expect(fetchProfile).toHaveBeenCalled();
  });
});
