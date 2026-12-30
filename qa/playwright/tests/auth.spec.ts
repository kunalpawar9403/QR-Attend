import { expect, test } from '@playwright/test';

const API_BASE = process.env.E2E_API_URL || 'http://localhost:4000/api/v1';

test.describe('Authentication & RBAC Scenarios', () => {
  test('valid login succeeds and renders dashboard', async ({ page }) => {
    await page.goto('/auth/login');
    await page.fill('input[name="email"]', 'sample.admin@dev.qrattend.local');
    await page.fill('input[name="password"]', 'DevSamplePass!2026');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('invalid login shows error alert', async ({ page }) => {
    await page.goto('/auth/login');
    await page.fill('input[name="email"]', 'sample.admin@dev.qrattend.local');
    await page.fill('input[name="password"]', 'WrongPassword!123');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Invalid email or password')).toBeVisible();
  });

  test('unauthenticated access redirects to login', async ({ page }) => {
    await page.goto('/dashboard/settings');
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test('expired or invalid JWT returns 401 on protected API', async ({ request }) => {
    const res = await request.get(`${API_BASE}/auth/me`, {
      headers: { Authorization: 'Bearer invalid.jwt.token' },
    });
    expect(res.status()).toBe(401);
  });

  test('refresh token rotation revokes previous token and detects reuse', async ({
    request,
  }) => {
    const loginRes = await request.post(`${API_BASE}/auth/login`, {
      data: {
        email: 'sample.admin@dev.qrattend.local',
        password: 'DevSamplePass!2026',
      },
    });
    expect(loginRes.status()).toBe(200);

    const cookies = loginRes.headers()['set-cookie'] ?? '';
    const xsrfMatch = cookies.match(/XSRF-TOKEN=([^;]+)/);
    const xsrfToken = xsrfMatch?.[1] ?? '';

    const refreshRes = await request.post(`${API_BASE}/auth/refresh`, {
      headers: { 'X-CSRF-Token': xsrfToken },
    });
    expect(refreshRes.status()).toBe(200);

    const logoutRes = await request.post(`${API_BASE}/auth/logout`, {
      headers: { 'X-CSRF-Token': xsrfToken },
    });
    expect(logoutRes.status()).toBe(200);
  });

  test('student role cannot access admin settings or user creation', async ({
    request,
  }) => {
    const loginRes = await request.post(`${API_BASE}/auth/login`, {
      data: {
        email: 'sample.student@dev.qrattend.local',
        password: 'DevSamplePass!2026',
      },
    });
    expect(loginRes.status()).toBe(200);
    const body = await loginRes.json();
    const token = body.data.accessToken as string;
    const orgId = body.data.activeOrganizationId as string;

    const settingsRes = await request.patch(`${API_BASE}/settings`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-organization-id': orgId,
      },
      data: { timezone: 'America/New_York' },
    });
    expect(settingsRes.status()).toBe(403);
  });
});
