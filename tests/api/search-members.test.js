const { api, createMember, uniqueToken } = require('../helpers/client');

/**
 * GET /api/search/members — member search.
 * Response contract: a plain JSON array of member rows.
 */
describe('Search members — GET /api/search/members', () => {
  test('TC-G8-011 returns HTTP 200 and an empty array when nothing matches (never 404)', async () => {
    const res = await api.get('/api/search/members').query({ q: uniqueToken('NOONE') });

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(0);
  });

  test('TC-G8-012 matches a member name partially and case-insensitively', async () => {
    const token = uniqueToken('NAME');
    const member = await createMember({ name: `Gregor ${token} Samsa` });

    const res = await api.get('/api/search/members').query({ q: token.toLowerCase() });

    expect(res.status).toBe(200);
    expect(res.body.map(m => m.id)).toEqual([member.id]);
    expect(res.body[0].name).toContain(token);
  });

  test('TC-G8-013 matches a member by an email fragment', async () => {
    const member = await createMember();
    const localPart = member.email.split('@')[0]; // unique by construction

    const res = await api.get('/api/search/members').query({ q: localPart });

    expect(res.status).toBe(200);
    expect(res.body.map(m => m.id)).toContain(member.id);
  });

  test('TC-G8-014 an empty query returns the full member list (includes a freshly created member)', async () => {
    const member = await createMember();

    const res = await api.get('/api/search/members');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.map(m => m.id)).toContain(member.id);
  });
});
