import { test, expect } from '@playwright/test';

const PASSWORD = 'shiftly2026';

function lagosToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function isoWeekday(date: string): number {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

function nextMonday(): string {
  const today = lagosToday();
  return addDays(today, 8 - isoWeekday(today));
}

async function signIn(page: any, username: string) {
  await page.goto('/login');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
}

async function signOut(page: any) {
  await page.getByRole('button', { name: 'Log out' }).click();
}

async function addOpenShift(page: any, date: string, start: string, end: string, note: string) {
  await page.goto('/shifts/new');
  await page.locator('#staffId').selectOption('');
  await page.locator('#date').fill(date);
  await page.locator('#start').fill(start);
  await page.locator('#end').fill(end);
  await page.locator('#position').selectOption('Waiter');
  await page.locator('#note').fill(note);
  await page.getByRole('button', { name: 'Add shift' }).click();
  await expect(page.getByRole('status')).toContainText('Shift added');
}

test('Done when 1: After a user presses "Take this shift", the shift remains assigned to that user on subsequent page loads or refreshes.', async ({ page }) => {
  const date = nextMonday();
  const note = 'QA persistence shift';

  await signIn(page, 'manager.lekki');
  await addOpenShift(page, date, '09:00', '10:00', note);
  await signOut(page);

  await signIn(page, 'funke');
  await page.goto('/my-shifts');
  const openRow = page.locator(`[data-testid='open-shifts'] tr`, { hasText: note });
  await expect(openRow).toHaveCount(1);
  await openRow.getByRole('button', { name: 'Take this shift' }).click();
  await expect(page.getByRole('status')).toContainText('is yours');

  await expect(page.locator(`[data-testid='my-shifts'] tr`, { hasText: '09:00–10:00' })).toHaveCount(1);
  await expect(page.locator(`[data-testid='open-shifts'] tr`, { hasText: note })).toHaveCount(0);

  await page.reload();
  await expect(page.locator(`[data-testid='my-shifts'] tr`, { hasText: '09:00–10:00' })).toHaveCount(1);
  await expect(page.locator(`[data-testid='open-shifts'] tr`, { hasText: note })).toHaveCount(0);

  await page.goto('/my-shifts');
  await expect(page.locator(`[data-testid='my-shifts'] tr`, { hasText: '09:00–10:00' })).toHaveCount(1);
});

test('Done when 2: The shift UI should consistently display the current assignee (e.g., green indicator or user name) and never show two different users as owners of the same shift at the same time.', async ({ page }) => {
  const date = nextMonday();
  const note = 'QA consistency shift';

  await signIn(page, 'manager.lekki');
  await addOpenShift(page, date, '11:00', '12:00', note);
  await signOut(page);

  await signIn(page, 'funke');
  await page.goto('/my-shifts');
  const openRow = page.locator(`[data-testid='open-shifts'] tr`, { hasText: note });
  await expect(openRow).toHaveCount(1);
  await openRow.getByRole('button', { name: 'Take this shift' }).click();
  await expect(page.getByRole('status')).toContainText('is yours');

  await expect(page.locator(`[data-testid='my-shifts'] tr`, { hasText: '11:00–12:00' })).toHaveCount(1);
  await page.reload();
  await expect(page.locator(`[data-testid='my-shifts'] tr`, { hasText: '11:00–12:00' })).toHaveCount(1);

  await page.goto(`/rota?week=${date}`);
  const funkeRow = page.locator('tr', { hasText: 'Funke Adeyemi' });
  const musaRow = page.locator('tr', { hasText: 'Musa Ibrahim' });
  const openRotaRow = page.locator('tr.open-row');

  await expect(page.locator(`td[data-date='${date}']`, { hasText: '11:00–12:00' })).toHaveCount(1);
  await expect(funkeRow.locator(`td[data-date='${date}']`)).toContainText('11:00–12:00');
  await expect(musaRow.locator(`td[data-date='${date}']`)).not.toContainText('11:00–12:00');
  await expect(openRotaRow.locator(`td[data-date='${date}']`)).not.toContainText('11:00–12:00');
});
