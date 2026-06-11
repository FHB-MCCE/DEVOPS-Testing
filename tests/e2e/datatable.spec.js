const { test, expect } = require('@playwright/test');
const { uniqueToken, createBook } = require('./helpers');

/**
 * UI / E2E — the reusable DataTable used across every list view. Group 8 owns
 * the column filters and the column-header sorting behaviour, exercised here on
 * the Books list.
 */
test.describe('DataTable column filters & sorting (Books list)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.locator('nav button[data-tab="books"]').click();
    await expect(page.getByRole('heading', { name: /All Books/ })).toBeVisible();
  });

  test('E2E-G8-07 a column filter narrows the table to matching rows', async ({ page, request }) => {
    const token = uniqueToken('DTFILTER');
    const book = await createBook(request, { title: `Filterable ${token} Edition` });

    // Re-render the list so the new book is present, then filter by Title.
    await page.locator('nav button[data-tab="books"]').click();
    const booksCard = page.locator('.card', { hasText: 'All Books' });

    // Filter inputs (text columns) in order: ISBN, Title, Author, Year ⇒ Title = index 1.
    await booksCard.locator('.dt-filter-inp').nth(1).fill(token);

    await expect(booksCard.locator('.dt-count')).toContainText('Showing 1 of');
    await expect(booksCard.getByText(book.title)).toBeVisible();
  });

  test('E2E-G8-08 clicking a sortable column header toggles the sort indicator', async ({ page }) => {
    const booksCard = page.locator('.card', { hasText: 'All Books' });
    const titleHeader = booksCard.locator('th.dt-sortable', { hasText: 'Title' });

    await titleHeader.click();
    await expect(titleHeader).toContainText('▲'); // ascending

    await titleHeader.click();
    await expect(titleHeader).toContainText('▼'); // descending
  });
});
