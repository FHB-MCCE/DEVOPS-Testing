const { api, createBook, createMember, borrow, returnLoan } = require('../helpers/client');

/**
 * GET /api/reports/books/top — most-borrowed books ranking.
 * Response contract: an array of book rows each enriched with a `loanCount`,
 * ordered by loanCount descending, sliced to `limit` (default 10).
 */
describe('Top books report — GET /api/reports/books/top', () => {
  test('TC-G8-022 counts ALL loans for a book, including returned ones', async () => {
    const book = await createBook({ totalCopies: 1 });
    const member = await createMember();

    // Borrow → return three times. Each return restores the single copy
    // (no reservation waiting), so the same member can borrow it again.
    for (let i = 0; i < 3; i++) {
      const loan = await borrow(book.id, member.id);
      await returnLoan(loan.id); // loan ends up 'returned', not 'active'
    }

    // Ask for a large slice so our fresh book is guaranteed to be included.
    const res = await api.get('/api/reports/books/top').query({ limit: 1000 });
    const row = res.body.find(b => b.id === book.id);

    expect(res.status).toBe(200);
    expect(row).toBeDefined();
    expect(row.loanCount).toBe(3); // all three returned loans are counted
  });

  test('TC-G8-023 respects the limit parameter', async () => {
    const res = await api.get('/api/reports/books/top').query({ limit: 5 });

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(5); // seed provides 60+ books
  });

  test('TC-G8-024 defaults to a limit of 10 when none is supplied', async () => {
    const res = await api.get('/api/reports/books/top');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(10);
  });

  test('TC-G8-025 results are ordered by loanCount descending', async () => {
    const res = await api.get('/api/reports/books/top').query({ limit: 15 });

    const counts = res.body.map(b => b.loanCount);
    const sortedDesc = [...counts].sort((a, b) => b - a);
    expect(counts).toEqual(sortedDesc);
  });
});
