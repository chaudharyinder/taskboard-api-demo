const request = require('supertest');
const app = require('../src/server');
const { fetchUser, fetchUsers } = require('../src/services/userService');

jest.mock('../src/services/userService');

const ALICE = {
  _id: '64f1a2b3c4d5e6f7a8b9c0d1',
  email: 'alice@example.com',
  displayName: 'Alice Chen',
  role: 'member',
  deletedAt: null,
};

const BOB = {
  _id: '64f1a2b3c4d5e6f7a8b9c0d2',
  email: 'bob@example.com',
  displayName: 'Bob Singh',
  role: 'admin',
  deletedAt: null,
};

beforeEach(() => {
  fetchUser.mockResolvedValue(ALICE);
  fetchUsers.mockResolvedValue([ALICE, BOB]);
});

afterEach(() => jest.clearAllMocks());

describe('GET /users/:id', () => {
  it('returns the user', async () => {
    const res = await request(app)
      .get(`/users/${ALICE._id}`)
      .set('Authorization', 'Bearer valid-test-token');

    expect(res.status).toBe(200);
    expect(fetchUser).toHaveBeenCalledWith(ALICE._id);
    expect(res.body.user.email).toBe('alice@example.com');
  });

  it('propagates 404 when fetchUser throws', async () => {
    fetchUser.mockRejectedValueOnce({ status: 404, message: 'User not found' });

    const res = await request(app)
      .get('/users/nonexistent')
      .set('Authorization', 'Bearer valid-test-token');

    expect(res.status).toBe(404);
  });
});

describe('GET /users?ids=...', () => {
  it('returns multiple users', async () => {
    const res = await request(app)
      .get(`/users?ids=${ALICE._id},${BOB._id}`)
      .set('Authorization', 'Bearer valid-test-token');

    expect(res.status).toBe(200);
    expect(fetchUsers).toHaveBeenCalledWith([ALICE._id, BOB._id]);
    expect(res.body.users).toHaveLength(2);
  });
});

describe('GET /users/:id/tasks', () => {
  it('calls fetchUser to hydrate the user before querying tasks', async () => {
    const res = await request(app)
      .get(`/users/${ALICE._id}/tasks`)
      .set('Authorization', 'Bearer valid-test-token');

    expect(fetchUser).toHaveBeenCalledWith(
      ALICE._id,
      expect.objectContaining({ lean: true })
    );
  });
});
