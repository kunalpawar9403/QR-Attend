import { expect, test } from '@playwright/test';

const API_BASE = process.env.E2E_API_URL || 'http://localhost:4000/api/v1';

async function registerOrg(
  request: Parameters<Parameters<typeof test>[1]>[0]['request'],
  orgType: 'CORPORATE' | 'SCHOOL' | 'COLLEGE' | 'COACHING'
) {
  const ts = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const res = await request.post(`${API_BASE}/auth/register`, {
    data: {
      email: `${orgType.toLowerCase()}.${ts}@example.com`,
      password: 'StrongPassword!123',
      firstName: orgType,
      lastName: 'Owner',
      organizationName: `${orgType} Org ${ts}`,
      organizationSlug: `${orgType.toLowerCase()}-org-${ts}`,
      organizationType: orgType,
    },
  });
  expect(res.status()).toBe(201);
  return (await res.json()).data as {
    accessToken: string;
    activeOrganizationId: string;
    user: { email: string };
  };
}

test.describe('Organization-Type Dashboards, Route Guards & API Enforcement', () => {
  test('CORPORATE API rejects education-only endpoints with 403', async ({ request }) => {
    const corp = await registerOrg(request, 'CORPORATE');
    const headers = {
      Authorization: `Bearer ${corp.accessToken}`,
      'x-organization-id': corp.activeOrganizationId,
    };

    // Allowed corporate endpoints
    expect((await request.get(`${API_BASE}/employees`, { headers })).status()).toBe(200);
    expect((await request.get(`${API_BASE}/departments`, { headers })).status()).toBe(200);
    expect((await request.get(`${API_BASE}/settings/shifts`, { headers })).status()).toBe(200);

    // Rejected education endpoints
    const stuRes = await request.get(`${API_BASE}/students`, { headers });
    expect(stuRes.status()).toBe(403);
    expect((await stuRes.json()).error.code).toBe('ORGANIZATION_TYPE_FORBIDDEN');

    expect((await request.get(`${API_BASE}/classes`, { headers })).status()).toBe(403);
    expect((await request.get(`${API_BASE}/batches`, { headers })).status()).toBe(403);
    expect((await request.get(`${API_BASE}/settings/schedules`, { headers })).status()).toBe(403);
  });

  test('SCHOOL, COLLEGE, and COACHING APIs reject corporate-only endpoints with 403', async ({
    request,
  }) => {
    for (const orgType of ['SCHOOL', 'COLLEGE', 'COACHING'] as const) {
      const org = await registerOrg(request, orgType);
      const headers = {
        Authorization: `Bearer ${org.accessToken}`,
        'x-organization-id': org.activeOrganizationId,
      };

      expect((await request.get(`${API_BASE}/students`, { headers })).status()).toBe(200);
      expect((await request.get(`${API_BASE}/classes`, { headers })).status()).toBe(200);
      expect((await request.get(`${API_BASE}/settings/schedules`, { headers })).status()).toBe(200);

      const empRes = await request.get(`${API_BASE}/employees`, { headers });
      expect(empRes.status()).toBe(403);
      expect((await empRes.json()).error.code).toBe('ORGANIZATION_TYPE_FORBIDDEN');

      expect((await request.get(`${API_BASE}/settings/shifts`, { headers })).status()).toBe(403);
    }
  });

  test('CORPORATE UI shows Employees/Shifts and blocks direct URL to /dashboard/students', async ({
    page,
  }) => {
    const ts = Date.now();
    await page.goto('/auth/register');
    await page.fill('input[name="firstName"]', 'Corp');
    await page.fill('input[name="lastName"]', 'Admin');
    await page.fill('input[name="organizationName"]', `Corp UI ${ts}`);
    await page.selectOption('#organizationType', 'CORPORATE');
    await page.fill('input[name="email"]', `corp.ui.${ts}@example.com`);
    await page.fill('input[name="password"]', 'StrongPassword!123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard$/);

    await expect(page.locator('aside a:has-text("Employees")')).toBeVisible();
    await expect(page.locator('aside a:has-text("Shifts")')).toBeVisible();
    await expect(page.locator('aside a:has-text("Students")')).toHaveCount(0);
    await expect(page.locator('aside a:has-text("Batches")')).toHaveCount(0);

    await page.goto('/dashboard/students');
    await expect(page.locator('text=Module Unavailable')).toBeVisible();
  });

  test('COACHING UI shows Courses, Batches, Lecture Scheduling and blocks /dashboard/employees', async ({
    page,
  }) => {
    const ts = Date.now();
    await page.goto('/auth/register');
    await page.fill('input[name="firstName"]', 'Coach');
    await page.fill('input[name="lastName"]', 'Admin');
    await page.fill('input[name="organizationName"]', `Coach UI ${ts}`);
    await page.selectOption('#organizationType', 'COACHING');
    await page.fill('input[name="email"]', `coach.ui.${ts}@example.com`);
    await page.fill('input[name="password"]', 'StrongPassword!123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard$/);

    await expect(page.locator('aside a:has-text("Courses")')).toBeVisible();
    await expect(page.locator('aside a:has-text("Batches")')).toBeVisible();
    await expect(page.locator('aside a:has-text("Lecture Scheduling")')).toBeVisible();
    await expect(page.locator('aside a:has-text("Employees")')).toHaveCount(0);

    await page.goto('/dashboard/employees');
    await expect(page.locator('text=Module Unavailable')).toBeVisible();
  });
});
