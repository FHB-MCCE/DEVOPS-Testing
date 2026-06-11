const { test, expect } = require('@playwright/test');
const { uniqueToken, createBook, createMember, borrow } = require('./helpers');

/**
 * UI / E2E — the Search tab (book search, availability filter, member search).
 */
test.describe('Search tab', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.locator('nav button[data-tab="search"]').click();
    await expect(page.getByRole('heading', { name: 'Search Books' })).toBeVisible();
  });

  test('E2E-G8-01 book search by title shows the matching result', async ({ page, request }) => {
    const token = uniqueToken('UITITLE');
    const book = await createBook(request, { title: `Searchable ${token} Tale` });

    const searchCard = page.locator('.card', { hasText: 'Search Books' });
    await searchCard.getByPlaceholder('Title, author, or ISBN…').fill(token);
    await searchCard.getByRole('button', { name: 'Search', exact: true }).click();

    await expect(searchCard.getByText('1 result(s)')).toBeVisible();
    await expect(searchCard.getByText(book.title)).toBeVisible();
  });

  test('E2E-G8-02 "Available only" filter hides an out-of-stock book', async ({ page, request }) => {
    const token = uniqueToken('UIAVAIL');
    const book = await createBook(request, { title: `Filtered ${token}`, totalCopies: 1 });
    const member = await createMember(request);
    await borrow(request, book.id, member.id); // availableCopies → 0

    const searchCard = page.locator('.card', { hasText: 'Search Books' });
    const term = searchCard.getByPlaceholder('Title, author, or ISBN…');

    // Unfiltered: the book is found.
    await term.fill(token);
    await searchCard.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(searchCard.getByText('1 result(s)')).toBeVisible();

    // With "Available only" checked: the out-of-stock book disappears.
    await page.locator('#avail-cb').check();
    await searchCard.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(searchCard.getByText('0 result(s)')).toBeVisible();
    await expect(searchCard.getByText(book.title)).toHaveCount(0);
  });

  test('E2E-G8-03 member search by name shows the matching member', async ({ page, request }) => {
    const token = uniqueToken('UIMEMBER');
    const member = await createMember(request, { name: `Searchable ${token} Person` });

    const memberCard = page.locator('.card', { hasText: 'Search Members' });
    await memberCard.getByPlaceholder('Name or email…').fill(token);
    await memberCard.getByRole('button', { name: 'Search', exact: true }).click();

    await expect(memberCard.getByText(member.name)).toBeVisible();
    await expect(memberCard.getByText(member.memberNumber)).toBeVisible();
  });
});
