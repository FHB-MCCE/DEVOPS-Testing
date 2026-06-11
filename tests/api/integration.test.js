const { api, createBook, createMember, borrow, returnLoan, uniqueToken } = require('../helpers/client');

/**
 * Cross-domain integration scenarios. Group 8's reports are downstream of the
 * Borrowing / Returning / Catalog domains, so these tests assert that a state
 * change in one domain is reflected consistently across the read endpoints.
 */
describe('Integration — reports reflect borrowing/returning state', () => {
  test('TC-G8-031 a new borrow appears as an active loan in history and bumps active stats', async () => {
    const member = await createMember();
    const book = await createBook();

    const before = await api.get(`/api/reports/members/${member.id}/stats`);
    expect(before.body.activeLoans).toBe(0);

    const loan = await borrow(book.id, member.id);

    const history = await api.get(`/api/reports/members/${member.id}/history`);
    const stats = await api.get(`/api/reports/members/${member.id}/stats`);

    expect(history.body.loans.map(l => l.id)).toContain(loan.id);
    expect(stats.body.activeLoans).toBe(1);
    expect(stats.body.totalLoans).toBe(1);
  });

  test('TC-G8-032 returning a loan increments returnedLoans and the book\'s top-report loanCount', async () => {
    const member = await createMember();
    const book = await createBook({ totalCopies: 1 });

    const baselineTop = await api.get('/api/reports/books/top').query({ limit: 1000 });
    const baselineCount = baselineTop.body.find(b => b.id === book.id)?.loanCount ?? 0;

    const loan = await borrow(book.id, member.id);
    await returnLoan(loan.id);

    const stats = await api.get(`/api/reports/members/${member.id}/stats`);
    const top = await api.get('/api/reports/books/top').query({ limit: 1000 });
    const newCount = top.body.find(b => b.id === book.id).loanCount;

    expect(stats.body.returnedLoans).toBe(1);
    expect(newCount).toBe(baselineCount + 1);
  });

  test('TC-G8-033 search availability is consistent with the books endpoint after borrowing', async () => {
    const token = uniqueToken('CONSIST');
    const book = await createBook({ title: `Consistency ${token}`, totalCopies: 1 });
    const member = await createMember();
    await borrow(book.id, member.id); // availableCopies → 0

    const bookView = await api.get(`/api/books/${book.id}`);
    const availableOnly = await api.get('/api/search/books').query({ q: token, available: 'true' });
    const unfiltered = await api.get('/api/search/books').query({ q: token });

    expect(bookView.body.availableCopies).toBe(0);
    expect(availableOnly.body.results.map(b => b.id)).not.toContain(book.id);
    expect(unfiltered.body.results.map(b => b.id)).toContain(book.id);
  });

  test('TC-G8-034 member search → history read pipeline resolves to the same member', async () => {
    const token = uniqueToken('PIPE');
    const member = await createMember({ name: `Pipeline ${token} User` });

    const found = await api.get('/api/search/members').query({ q: token });
    expect(found.body).toHaveLength(1);
    const resolvedId = found.body[0].id;

    const history = await api.get(`/api/reports/members/${resolvedId}/history`);

    expect(history.status).toBe(200);
    expect(history.body.member.id).toBe(member.id);
    expect(history.body.member.name).toContain(token);
  });
});
