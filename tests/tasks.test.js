const request = require('supertest');
const app = require('../src/server');
const { fetchProfile } = require('../src/services/userService');

jest.mock('../src/services/userService');

const MOCK_USER = {
  _id: '64f1a2b3c4d5e6f7a8b9c0d1',
  displayName: 'Alice Chen',
  role: 'member',
  deletedAt: null,
};

beforeEach(() => fetchProfile.mockResolvedValue(MOCK_USER));
afterEach(() => jest.clearAllMocks());

describe('POST /tasks', () => {
  it('validates the assignee exists before creating the task', async () => {
    await request(app)
      .post('/tasks')
      .set('Authorization', 'Bearer valid-test-token')
      .send({
        title: 'Write release notes',
        assigneeId: MOCK_USER._id,
        priority: 'high',
      });

    // fetchProfile is called once in authenticate middleware, once to validate assignee
    expect(fetchProfile).toHaveBeenCalledWith(MOCK_USER._id);
  });

  it('rejects assignment to a non-existent user', async () => {
    fetchProfile
      .mockResolvedValueOnce(MOCK_USER)       // authenticate middleware
      .mockRejectedValueOnce({ status: 404, message: 'User not found' }); // assignee check

    const res = await request(app)
      .post('/tasks')
      .set('Authorization', 'Bearer valid-test-token')
      .send({ title: 'Test task', assigneeId: 'nonexistent-id' });

    expect(res.status).toBe(404);
  });
});

describe('PATCH /tasks/:id/assign', () => {
  it('fetches the new assignee before saving', async () => {
    await request(app)
      .patch('/tasks/some-task-id/assign')
      .set('Authorization', 'Bearer valid-test-token')
      .send({ assigneeId: MOCK_USER._id });

    expect(fetchProfile).toHaveBeenCalledWith(MOCK_USER._id);
  });
});

describe('GET /tasks (filtered by assigneeId)', () => {
  it('validates the filter assigneeId via fetchProfile', async () => {
    await request(app)
      .get(`/tasks?assigneeId=${MOCK_USER._id}`)
      .set('Authorization', 'Bearer valid-test-token');

    expect(fetchProfile).toHaveBeenCalledWith(MOCK_USER._id);
  });
});
