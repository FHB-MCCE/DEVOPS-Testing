const { api, createBook, createMember, borrow, returnLoan } = require('../helpers/client');

/**
 * GET /api/reports/members/:id/stats — aggregated member statistics.
 * Response contract:
 *   { memberId, totalLoans, activeLoans, returnedLoans, totalFeesPaid }
 */
describe('Member statistics — GET /api/reports/members/:id/stats', () => {
  test('TC-G8-018 aggregates total / active / returned loan counts correctly', async () => {
    const member = await createMember();
    const [b1, b2, b3] = await Promise.all([createBook(), createBook(), createBook()]);

    const l1 = await borrow(b1.id, member.id);
    await borrow(b2.id, member.id);     // stays active
    await borrow(b3.id, member.id);     // stays active
    await returnLoan(l1.id);            // one returned

    const res = await api.get(`/api/reports/members/${member.id}/stats`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      memberId: member.id,
      totalLoans: 3,
      activeLoans: 2,
      returnedLoans: 1
    });
  });

  test('TC-G8-019 totalFeesPaid equals the arithmetic sum of the member\'s returned-loan fees', async () => {
    const member = await createMember();
    const [b1, b2] = await Promise.all([createBook(), createBook()]);

    const l1 = await borrow(b1.id, member.id);
    const l2 = await borrow(b2.id, member.id);
    await returnLoan(l1.id);
    await returnLoan(l2.id);

    // Derive the expected fee total from the history endpoint (single source of truth).
    const history = await api.get(`/api/reports/members/${member.id}/history`);
    const expectedFees = history.body.loans
      .filter(l => l.status === 'returned')
      .reduce((sum, l) => sum + l.fee, 0);

    const stats = await api.get(`/api/reports/members/${member.id}/stats`);

    expect(stats.status).toBe(200);
    expect(stats.body.totalFeesPaid).toBeCloseTo(expectedFees, 2);
    // Returned on borrow day ⇒ no late fee for these fixtures.
    expect(stats.body.totalFeesPaid).toBe(0);
  });

  test('TC-G8-020 stats are consistent with history for an arbitrary existing member', async () => {
    // Pick an existing (seeded) member dynamically — no hardcoded id.
    const members = await api.get('/api/members');
    const target = members.body[0];
    expect(target).toBeDefined();

    const history = await api.get(`/api/reports/members/${target.id}/history`);
    const loans = history.body.loans;
    const expected = {
      totalLoans: loans.length,
      activeLoans: loans.filter(l => l.status === 'active').length,
      returnedLoans: loans.filter(l => l.status === 'returned').length,
      totalFeesPaid: parseFloat(
        loans.filter(l => l.status === 'returned').reduce((s, l) => s + l.fee, 0).toFixed(2)
      )
    };

    const stats = await api.get(`/api/reports/members/${target.id}/stats`);

    expect(stats.status).toBe(200);
    expect(stats.body).toMatchObject(expected);
  });

  test('TC-G8-021 (negative) returns 404 for a non-existent member id', async () => {
    const res = await api.get('/api/reports/members/999999999/stats');

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error');
  });
});
