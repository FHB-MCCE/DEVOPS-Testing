/**
 * Shared HTTP client and fixture factory for the API / integration tests.
 *
 * Design goals (see Test Strategy §3.1.5):
 *  - No hardcoded seed IDs. Every test that needs a specific row creates its own
 *    fixture through the public API and uses the returned id.
 *  - Globally unique ISBNs / emails so fixtures never collide across files or
 *    parallel Jest workers running against the same shared database.
 *  - Assertions in the tests stay scoped to the data the test created, so the
 *    suite tolerates the accumulating state of a long-lived seeded SUT.
 */
const supertest = require('supertest');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const api = supertest(BASE_URL);

// ── unique value generators ────────────────────────────────────────────────
let counter = 0;
function uniqueSuffix() {
  // Date.now + process pid + monotonic counter ⇒ unique across workers & calls.
  return `${Date.now().toString().slice(-7)}${process.pid % 1000}${counter++}`;
}

/** A syntactically valid, unique 13-digit ISBN (passes the SUT's ^\d{13}$ rule). */
function uniqueIsbn() {
  let s = uniqueSuffix().replace(/\D/g, '');
  while (s.length < 13) s += Math.floor(Math.random() * 10);
  return s.slice(0, 13);
}

/** A unique, valid email address. */
function uniqueEmail(label = 'member') {
  return `g8.${label}.${uniqueSuffix()}@example.com`;
}

/** A unique title/marker token used to make search results deterministic. */
function uniqueToken(prefix = 'TKN') {
  return `${prefix}${uniqueSuffix()}`;
}

// ── fixture factories ──────────────────────────────────────────────────────

async function createBook(overrides = {}) {
  const body = {
    isbn: uniqueIsbn(),
    title: `Fixture Book ${uniqueToken()}`,
    author: `Fixture Author ${uniqueToken()}`,
    genre: 'Fixture',
    year: 2020,
    totalCopies: 3,
    ...overrides
  };
  const res = await api.post('/api/books').send(body);
  if (res.status !== 201) {
    throw new Error(`createBook fixture failed (${res.status}): ${JSON.stringify(res.body)}`);
  }
  return res.body;
}

async function createMember(overrides = {}) {
  const body = {
    name: `Fixture Member ${uniqueToken()}`,
    email: uniqueEmail(),
    ...overrides
  };
  const res = await api.post('/api/members').send(body);
  if (res.status !== 201) {
    throw new Error(`createMember fixture failed (${res.status}): ${JSON.stringify(res.body)}`);
  }
  return res.body;
}

async function borrow(bookId, memberId) {
  const res = await api.post('/api/loans').send({ bookId, memberId });
  if (res.status !== 201) {
    throw new Error(`borrow fixture failed (${res.status}): ${JSON.stringify(res.body)}`);
  }
  return res.body;
}

async function returnLoan(loanId) {
  const res = await api.post(`/api/loans/${loanId}/return`);
  if (res.status !== 200) {
    throw new Error(`returnLoan fixture failed (${res.status}): ${JSON.stringify(res.body)}`);
  }
  return res.body;
}

module.exports = {
  BASE_URL,
  api,
  uniqueIsbn,
  uniqueEmail,
  uniqueToken,
  createBook,
  createMember,
  borrow,
  returnLoan
};
