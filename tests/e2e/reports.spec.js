const { test, expect } = require('@playwright/test');
const { createBook, createMember, borrow, returnLoan } = require('./helpers');

/**
 * UI / E2E — the Reports tab (member history & stats, top books, overdue list).
 */
test.describe('Reports tab', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.locator('nav button[data-tab="reports"]').click();
    await expect(page.getByRole('heading', { name: 'Member History & Stats' })).toBeVisible();
  });

  test('E2E-G8-04 member history & stats loader shows the loan table and stats line', async ({ page, request }) => {
    const member = await createMember(request);
    const [b1, b2] = [await createBook(request), await createBook(request)];
    await borrow(request, b1.id, member.id);           // active
    const l2 = await borrow(request, b2.id, member.id);
    await returnLoan(request, l2.id);                   // returned

    const histCard = page.locator('.card', { hasText: 'Member History & Stats' });
    await histCard.getByPlaceholder('Member ID').fill(String(member.id));
    await histCard.getByRole('button', { name: 'Load', exact: true }).click();

    // Stats reflect 2 loans: 1 active, 1 returned, no fees.
    await expect(histCard.getByText('Total loans: 2')).toBeVisible();
    await expect(histCard.getByText('Active: 1')).toBeVisible();
    await expect(histCard.getByText('Returned: 1')).toBeVisible();
    // The history table renders one row per loan.
    await expect(histCard.locator('tbody tr')).toHaveCount(2);
  });

  test('E2E-G8-05 top books loader respects the Top N input', async ({ page }) => {
    const topCard = page.locator('.card', { hasText: 'Most Borrowed Books' });
    await topCard.locator('input[type="number"]').fill('5');
    await topCard.getByRole('button', { name: 'Load', exact: true }).click();

    await expect(topCard.locator('tbody tr')).toHaveCount(5);
    await expect(topCard.getByRole('columnheader', { name: 'Loans' })).toBeVisible();
  });

  test('E2E-G8-06 overdue loader lists seeded overdue loans with an accrued fee column', async ({ page }) => {
    const overdueCard = page.locator('.card', { hasText: 'Overdue Loans' });
    await overdueCard.getByRole('button', { name: 'Load Overdue' }).click();

    await expect(overdueCard.getByRole('columnheader', { name: 'Accrued Fee' })).toBeVisible();
    // Seed data guarantees at least one overdue loan.
    const rows = overdueCard.locator('tbody tr');
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeGreaterThan(0);
    // Fees are rendered as euro amounts.
    await expect(overdueCard.getByText(/€\d+\.\d{2}/).first()).toBeVisible();
  });
});
