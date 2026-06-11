/**
 * E2E fixture helpers. The UI specs seed their own deterministic data through
 * the REST API (via Playwright's APIRequestContext) so assertions on the
 * frontend do not depend on volatile seed rows.
 */
let counter = 0;
function suffix() {
  return `${Date.now().toString().slice(-7)}${process.pid % 1000}${counter++}`;
}

function uniqueToken(prefix = 'E2E') {
  return `${prefix}${suffix()}`;
}

function uniqueIsbn() {
  let s = suffix().replace(/\D/g, '');
  while (s.length < 13) s += Math.floor(Math.random() * 10);
  return s.slice(0, 13);
}

async function createBook(request, overrides = {}) {
  const res = await request.post('/api/books', {
    data: {
      isbn: uniqueIsbn(),
      title: `E2E Book ${uniqueToken()}`,
      author: `E2E Author ${uniqueToken()}`,
      genre: 'E2E',
      year: 2021,
      totalCopies: 3,
      ...overrides
    }
  });
  if (res.status() !== 201) throw new Error(`createBook failed: ${res.status()}`);
  return res.json();
}

async function createMember(request, overrides = {}) {
  const res = await request.post('/api/members', {
    data: {
      name: `E2E Member ${uniqueToken()}`,
      email: `g8.e2e.${suffix()}@example.com`,
      ...overrides
    }
  });
  if (res.status() !== 201) throw new Error(`createMember failed: ${res.status()}`);
  return res.json();
}

async function borrow(request, bookId, memberId) {
  const res = await request.post('/api/loans', { data: { bookId, memberId } });
  if (res.status() !== 201) throw new Error(`borrow failed: ${res.status()}`);
  return res.json();
}

async function returnLoan(request, loanId) {
  const res = await request.post(`/api/loans/${loanId}/return`);
  if (res.status() !== 200) throw new Error(`returnLoan failed: ${res.status()}`);
  return res.json();
}

module.exports = { uniqueToken, uniqueIsbn, createBook, createMember, borrow, returnLoan };
