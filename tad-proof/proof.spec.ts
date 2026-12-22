import { test, expect } from '@playwright/test';

async function loginAsHr(page: any) {
  await page.goto('/login');
  await page.locator('#username').fill('hr.funmi');
  await page.locator('#password').fill('shiftly2026');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { name: 'Hours and overtime' })).toBeVisible();
}

test('Done when 1: When a staff record is edited without changing the hourly rate, the saved hourly rate remains the original value (e.g., N1,300) after saving.', async ({ page }) => {
  await loginAsHr(page);
  await page.goto('/staff');

  const row = page.locator('tbody tr', { hasText: 'Musa Ibrahim' });
  await expect(row).toBeVisible();
  const rateBefore = await row.locator('td.rate').innerText();

  await row.getByRole('link', { name: 'Edit' }).click();
  await expect(page.getByRole('heading', { name: 'Edit Musa Ibrahim' })).toBeVisible();
  await page.locator('#phone').fill('0802 937 4416');
  await page.getByRole('button', { name: 'Save' }).click();

  await expect(page.getByRole('status')).toHaveText('Saved Musa Ibrahim.');
  const savedRow = page.locator('tbody tr', { hasText: 'Musa Ibrahim' });
  await expect(savedRow.locator('td.rate')).toHaveText(rateBefore);
  await expect(savedRow.locator('td.rate')).not.toHaveText('₦1.00');
});

test('Done when 2: When a valid hourly rate (e.g., 1300.00) is entered and the staff record is saved, the stored hourly rate reflects the entered amount, not N1.', async ({ page }) => {
  await loginAsHr(page);
  await page.goto('/staff');

  const row = page.locator('tbody tr', { hasText: 'Musa Ibrahim' });
  await expect(row).toBeVisible();
  await row.getByRole('link', { name: 'Edit' }).click();
  await expect(page.getByRole('heading', { name: 'Edit Musa Ibrahim' })).toBeVisible();

  await page.locator('#hourlyRate').fill('1300.00');
  await page.getByRole('button', { name: 'Save' }).click();

  await expect(page.getByRole('status')).toHaveText('Saved Musa Ibrahim.');
  const savedRow = page.locator('tbody tr', { hasText: 'Musa Ibrahim' });
  await expect(savedRow.locator('td.rate')).toHaveText('₦1,300.00');
  await expect(savedRow.locator('td.rate')).not.toHaveText('₦1.00');
});

test('Done when 3: Overtime pay calculations on the hours page use the correct hourly rate after any edit.', async ({ page }) => {
  await loginAsHr(page);
  await page.goto('/staff');

  const staffRow = page.locator('tbody tr', { hasText: 'Tunde Bakare' });
  await expect(staffRow).toBeVisible();
  await staffRow.getByRole('link', { name: 'Edit' }).click();
  await expect(page.getByRole('heading', { name: 'Edit Tunde Bakare' })).toBeVisible();
  await page.locator('#phone').fill('0803 412 7782');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved Tunde Bakare.');

  await page.goto('/hours');
  const hoursRow = page.locator('tbody tr', { hasText: 'Tunde Bakare' });
  await expect(hoursRow).toBeVisible();
  await expect(hoursRow.locator('td.rate')).toHaveText('₦2,500.00');
  await expect(hoursRow.locator('td.overtime')).toHaveText('8');
  await expect(hoursRow.locator('td.pay')).toHaveText('30,000.00');
});