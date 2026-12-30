import { expect, test } from '@playwright/test';

/**
 * Synthetic / mocked biometric UI workflow tests.
 * No real employee or student biometric samples are stored in fixtures.
 */
test.describe('QR + Face Verification Workflows', () => {
  test('unauthenticated user is redirected from face enrollment to login', async ({ page }) => {
    await page.goto('/dashboard/face/enroll');
    await expect(page).toHaveURL(/\/login|\/auth\/login/);
  });

  test('face verification page renders QR validation fallback when opened directly', async ({
    page,
  }) => {
    const email = process.env.E2E_MEMBER_EMAIL;
    const password = process.env.E2E_MEMBER_PASSWORD;
    test.skip(!email || !password, 'Set E2E_MEMBER_EMAIL and E2E_MEMBER_PASSWORD to run');

    await page.goto('/login');
    await page.getByLabel('Email Address').fill(email!);
    await page.getByLabel('Password').fill(password!);
    await page.getByRole('button', { name: 'Login' }).click();

    await page.goto('/dashboard/face/verify');
    await expect(
      page.getByRole('heading', { name: /QR \+ Face Verification/i })
    ).toBeVisible();
    await expect(page.getByLabel('QR Token')).toBeVisible();
  });

  test('face enrollment page displays privacy notice and consent gate', async ({ page }) => {
    const email = process.env.E2E_MEMBER_EMAIL;
    const password = process.env.E2E_MEMBER_PASSWORD;
    test.skip(!email || !password, 'Set E2E_MEMBER_EMAIL and E2E_MEMBER_PASSWORD to run');

    await page.goto('/login');
    await page.getByLabel('Email Address').fill(email!);
    await page.getByLabel('Password').fill(password!);
    await page.getByRole('button', { name: 'Login' }).click();

    await page.goto('/dashboard/face/enroll');
    await expect(page.getByText(/Biometric Privacy Notice/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Accept Consent/i })).toBeDisabled();
  });
});
