import { expect, test } from '@playwright/test';

test.describe('Public Website & Auth Entry Points', () => {
  test('landing page renders all core sections and FAQ accordion works', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: /Smart Attendance\./i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Get Started Free/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Explore Features/i })).toBeVisible();

    await expect(page.getByRole('heading', { name: 'How It Works' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Powerful Features' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Solutions for Every Need' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Static vs Dynamic QR' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Why Choose QR Attend?' })).toBeVisible();

    const secondQuestion = page.getByRole('button', {
      name: /Is a mobile app required for QR scanning\?/i,
    });
    await secondQuestion.click();
    await expect(
      page.getByText(/No mobile app installation is required/i)
    ).toBeVisible();
  });

  test('registration selection navigates to organization and join pages', async ({ page }) => {
    await page.goto('/register');

    await expect(page.getByRole('heading', { name: 'Create Your Account' })).toBeVisible();
    await page.getByRole('link', { name: /Create Organization/i }).click();
    await expect(page).toHaveURL(/\/register\/organization$/);
    await expect(page.getByRole('heading', { name: 'Register Organization' })).toBeVisible();

    await page.goto('/register');
    await page.getByRole('link', { name: /Join Organization/i }).click();
    await expect(page).toHaveURL(/\/register\/join$/);
    await expect(page.getByRole('heading', { name: 'Join Your Organization' })).toBeVisible();
  });

  test('login page validates empty and invalid inputs', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByRole('heading', { name: 'Welcome Back!' })).toBeVisible();
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page.getByText('Email address is required.')).toBeVisible();
    await expect(page.getByText('Password is required.')).toBeVisible();
  });

  test('forgot password page validates email format', async ({ page }) => {
    await page.goto('/forgot-password');

    await expect(page.getByRole('heading', { name: 'Forgot Password' })).toBeVisible();
    await page.getByLabel(/Registered Email Address/i).fill('invalid-email');
    await page.getByRole('button', { name: 'Send Reset Link' }).click();
    await expect(
      page.getByText('Please enter a valid registered email address.')
    ).toBeVisible();
  });
});
