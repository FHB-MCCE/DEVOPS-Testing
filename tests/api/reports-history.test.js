const { api, createBook, createMember, borrow, returnLoan } = require('../helpers/client');

/**
 * GET /api/reports/members/:id/history — full loan history for a member.
 * Response contract: { member: {...}, loans: [...] }
 */
describe('Member loan history — GET /api/reports/members/:id/history', () => {
  test('TC-G8-015 includes both active and returned loans for the member', async () => {
    const member = await createMember();
    const bookA = await createBook();
    const bookB = await createBook();

    const loanActive = await borrow(bookA.id, member.id);
    const loanReturned = await borrow(bookB.id, member.id);
    await returnLoan(loanReturned.id);

    const res = await api.get(`/api/reports/members/${member.id}/history`);

    expect(res.status).toBe(200);
    expect(res.body.member.id).toBe(member.id);

    const byId = Object.fromEntries(res.body.loans.map(l => [l.id, l]));
    expect(res.body.loans).toHaveLength(2);
    expect(byId[loanActive.id].status).toBe('active');
    expect(byId[loanReturned.id].status).toBe('returned');
  });

  test('TC-G8-016 a member with no loans returns an empty loans array (not 404)', async () => {
    const member = await createMember();

    const res = await api.get(`/api/reports/members/${member.id}/history`);

    expect(res.status).toBe(200);
    expect(res.body.member.id).toBe(member.id);
    expect(res.body.loans).toEqual([]);
  });

  test('TC-G8-017 (negative) returns 404 for a non-existent member id', async () => {
    const res = await api.get('/api/reports/members/999999999/history');

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error');
  });
});
