const { api, createBook, createMember, borrow, returnLoan } = require('../helpers/client');

/**
 * GET /api/reports/loans/overdue — active loans past their due date.
 * Response contract: an array of active loan rows, each enriched with
 * `accruedFee` calculated up to today.
 */
describe('Overdue report — GET /api/reports/loans/overdue', () => {
  let overdue;

  beforeAll(async () => {
    const res = await api.get('/api/reports/loans/overdue');
    expect(res.status).toBe(200);
    overdue = res.body;
  });

  test('TC-G8-026 returns only active loans whose due date is before today', async () => {
    const today = new Date().toISOString().slice(0, 10);
    expect(Array.isArray(overdue)).toBe(true);
    expect(overdue.length).toBeGreaterThan(0); // seed includes overdue loans

    for (const loan of overdue) {
      expect(loan.status).toBe('active');
      expect(loan.dueDate < today).toBe(true);
    }
  });

  test('TC-G8-027 excludes returned loans entirely', async () => {
    expect(overdue.every(l => l.status !== 'returned')).toBe(true);
  });

  test('TC-G8-028 each overdue loan carries a positive numeric accruedFee', async () => {
    for (const loan of overdue) {
      expect(typeof loan.accruedFee).toBe('number');
      expect(loan.accruedFee).toBeGreaterThan(0); // dueDate is in the past
      expect(loan.accruedFee).toBeLessThanOrEqual(20); // capped at €20.00
    }
  });

  test('TC-G8-029 a freshly borrowed loan (due in the future) does not appear', async () => {
    const book = await createBook();
    const member = await createMember();
    const loan = await borrow(book.id, member.id); // dueDate = today + 14 days

    const res = await api.get('/api/reports/loans/overdue');

    expect(res.body.map(l => l.id)).not.toContain(loan.id);
  });

  test('TC-G8-030 a returned loan does not appear in the overdue report', async () => {
    const book = await createBook();
    const member = await createMember();
    const loan = await borrow(book.id, member.id);
    await returnLoan(loan.id);

    const res = await api.get('/api/reports/loans/overdue');

    expect(res.body.map(l => l.id)).not.toContain(loan.id);
  });
});
