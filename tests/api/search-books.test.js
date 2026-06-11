const { api, createBook, createMember, borrow, uniqueToken } = require('../helpers/client');

/**
 * GET /api/search/books — book search & filtering.
 * Response contract: { total, page, limit, results: [...] }
 */
describe('Search books — GET /api/search/books', () => {
  test('TC-G8-001 returns HTTP 200 with an empty result set when nothing matches (never 404)', async () => {
    const res = await api.get('/api/search/books').query({ q: uniqueToken('NOMATCH') });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 0 });
    expect(Array.isArray(res.body.results)).toBe(true);
    expect(res.body.results).toHaveLength(0);
  });

  test('TC-G8-002 matches a title partially and case-insensitively', async () => {
    const token = uniqueToken('TITLE');
    const book = await createBook({ title: `Midnight ${token} Chronicles` });

    // Search with a lower-cased fragment of the title.
    const res = await api.get('/api/search/books').query({ q: token.toLowerCase() });

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.results.map(b => b.id)).toContain(book.id);
  });

  test('TC-G8-003 matches an author partially', async () => {
    const token = uniqueToken('AUTH');
    const book = await createBook({ author: `Jane ${token} Doe` });

    const res = await api.get('/api/search/books').query({ q: token });

    expect(res.status).toBe(200);
    expect(res.body.results.map(b => b.id)).toEqual([book.id]);
  });

  test('TC-G8-004 matches an ISBN fragment', async () => {
    const book = await createBook();
    const fragment = book.isbn.slice(3, 11); // an interior slice of the 13-digit ISBN

    const res = await api.get('/api/search/books').query({ q: fragment });

    expect(res.status).toBe(200);
    expect(res.body.results.map(b => b.id)).toContain(book.id);
  });

  test('TC-G8-005 genre filter narrows results to the requested genre', async () => {
    const genre = uniqueToken('GENRE');
    const book = await createBook({ genre });

    const res = await api.get('/api/search/books').query({ genre });

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.results).toHaveLength(1);
    expect(res.body.results[0].id).toBe(book.id);
    expect(res.body.results[0].genre).toBe(genre);
  });

  test('TC-G8-006 available=true excludes books with availableCopies === 0', async () => {
    const token = uniqueToken('AVAIL');
    const book = await createBook({ title: `Sold Out ${token}`, totalCopies: 1 });
    const member = await createMember();
    await borrow(book.id, member.id); // drives availableCopies from 1 → 0

    const withoutFilter = await api.get('/api/search/books').query({ q: token });
    const withFilter = await api.get('/api/search/books').query({ q: token, available: 'true' });

    // Visible normally, but hidden once availability is required.
    expect(withoutFilter.body.results.map(b => b.id)).toContain(book.id);
    expect(withFilter.body.total).toBe(0);
    expect(withFilter.body.results).toHaveLength(0);
  });

  test('TC-G8-007 available=true keeps books that still have copies', async () => {
    const token = uniqueToken('INSTOCK');
    const book = await createBook({ title: `In Stock ${token}`, totalCopies: 2 });

    const res = await api.get('/api/search/books').query({ q: token, available: 'true' });

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.results[0].id).toBe(book.id);
    expect(res.body.results[0].availableCopies).toBeGreaterThan(0);
  });

  test('TC-G8-008 pagination slices the result set while total reflects the full match count', async () => {
    const shared = uniqueToken('PAGE');
    // Three books that all match on author, each with a distinct title.
    const created = [];
    for (let i = 0; i < 3; i++) {
      created.push(await createBook({ author: `Pagination ${shared}`, title: `Vol ${i} ${uniqueToken()}` }));
    }
    const createdIds = created.map(b => b.id).sort();

    const page1 = await api.get('/api/search/books').query({ q: shared, limit: 2, page: 1 });
    const page2 = await api.get('/api/search/books').query({ q: shared, limit: 2, page: 2 });

    expect(page1.body.total).toBe(3);
    expect(page2.body.total).toBe(3);
    expect(page1.body.results).toHaveLength(2);
    expect(page2.body.results).toHaveLength(1);

    // The two pages together cover exactly the three created books, no overlap.
    const seen = [...page1.body.results, ...page2.body.results].map(b => b.id).sort();
    expect(seen).toEqual(createdIds);
  });

  test('TC-G8-009 echoes the requested page and limit, defaulting to page 1 / limit 20', async () => {
    const custom = await api.get('/api/search/books').query({ q: 'a', page: 2, limit: 5 });
    expect(custom.body.page).toBe(2);
    expect(custom.body.limit).toBe(5);

    const defaults = await api.get('/api/search/books').query({ q: 'a' });
    expect(defaults.body.page).toBe(1);
    expect(defaults.body.limit).toBe(20);
  });

  test('TC-G8-010 (boundary) only available=true filters — available=false leaves out-of-stock books visible', async () => {
    const token = uniqueToken('FALSEFILTER');
    const book = await createBook({ title: `Edge ${token}`, totalCopies: 1 });
    const member = await createMember();
    await borrow(book.id, member.id); // availableCopies → 0

    const res = await api.get('/api/search/books').query({ q: token, available: 'false' });

    expect(res.status).toBe(200);
    expect(res.body.results.map(b => b.id)).toContain(book.id);
  });
});
