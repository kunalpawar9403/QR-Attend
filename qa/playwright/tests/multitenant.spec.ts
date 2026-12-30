import { expect, test } from '@playwright/test';

const API_BASE = process.env.E2E_API_URL || 'http://localhost:4000/api/v1';

test.describe('Multi-Tenant Isolation & Authorization', () => {
  test('Company A cannot access Company B via x-organization-id header', async ({
    request,
  }) => {
    const ts = Date.now();
    const regA = await request.post(`${API_BASE}/auth/register`, {
      data: {
        email: `owner.a.${ts}@example.com`,
        password: 'StrongPassword!123',
        firstName: 'Owner',
        lastName: 'Alpha',
        organizationName: `Company Alpha ${ts}`,
        organizationSlug: `company-alpha-${ts}`,
        organizationType: 'CORPORATE',
      },
    });
    expect(regA.status()).toBe(201);
    const dataA = (await regA.json()).data;

    const regB = await request.post(`${API_BASE}/auth/register`, {
      data: {
        email: `owner.b.${ts}@example.com`,
        password: 'StrongPassword!123',
        firstName: 'Owner',
        lastName: 'Beta',
        organizationName: `Company Beta ${ts}`,
        organizationSlug: `company-beta-${ts}`,
        organizationType: 'CORPORATE',
      },
    });
    expect(regB.status()).toBe(201);
    const dataB = (await regB.json()).data;

    const crossTenantRes = await request.get(`${API_BASE}/employees`, {
      headers: {
        Authorization: `Bearer ${dataA.accessToken}`,
        'x-organization-id': dataB.activeOrganizationId,
      },
    });
    expect(crossTenantRes.status()).toBe(403);
  });

  test('employee cannot access admin-only endpoints or exports without permission', async ({
    request,
  }) => {
    const loginRes = await request.post(`${API_BASE}/auth/login`, {
      data: {
        email: 'sample.student@dev.qrattend.local',
        password: 'DevSamplePass!2026',
      },
    });
    const { accessToken, activeOrganizationId } = (await loginRes.json()).data;

    const exportRes = await request.get(
      `${API_BASE}/reports/export?format=csv&reportType=daily`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'x-organization-id': activeOrganizationId,
        },
      }
    );
    expect(exportRes.status()).toBe(403);
  });
});
