import { expect, test } from '@playwright/test';

const API_BASE = process.env.E2E_API_URL || 'http://localhost:4000/api/v1';

test.describe('QR Attendance Engine Scenarios', () => {
  test('static QR create, verify, duplicate scan, and revoke', async ({
    request,
  }) => {
    const ts = Date.now();
    const reg = await request.post(`${API_BASE}/auth/register`, {
      data: {
        email: `qr.admin.${ts}@example.com`,
        password: 'StrongPassword!123',
        firstName: 'QR',
        lastName: 'Admin',
        organizationName: `QR Org ${ts}`,
        organizationSlug: `qr-org-${ts}`,
        organizationType: 'CORPORATE',
      },
    });
    const { accessToken, activeOrganizationId } = (await reg.json()).data;
    const headers = {
      Authorization: `Bearer ${accessToken}`,
      'x-organization-id': activeOrganizationId,
    };

    // Create static QR
    const qrRes = await request.post(`${API_BASE}/qr`, {
      headers,
      data: { label: 'Lobby Static QR', type: 'STATIC_LOCATION' },
    });
    expect(qrRes.status()).toBe(201);
    const qr = (await qrRes.json()).data;

    // Valid static QR scan
    const scan1 = await request.post(`${API_BASE}/qr/verify`, {
      headers,
      data: { token: qr.token },
    });
    expect(scan1.status()).toBe(201);

    // Duplicate scan on same day/session
    const scan2 = await request.post(`${API_BASE}/qr/verify`, {
      headers,
      data: { token: qr.token },
    });
    expect(scan2.status()).toBe(409);

    // Revoke QR and attempt scan
    const revokeRes = await request.post(`${API_BASE}/qr/${qr.id}/revoke`, {
      headers,
    });
    expect(revokeRes.status()).toBe(200);

    const scanRevoked = await request.post(`${API_BASE}/qr/verify`, {
      headers,
      data: { token: qr.token },
    });
    expect(scanRevoked.status()).toBe(400);
  });

  test('dynamic QR challenge replay prevention & concurrent scans', async ({
    request,
  }) => {
    const ts = Date.now();
    const reg = await request.post(`${API_BASE}/auth/register`, {
      data: {
        email: `dyn.admin.${ts}@example.com`,
        password: 'StrongPassword!123',
        firstName: 'Dyn',
        lastName: 'Admin',
        organizationName: `Dyn Org ${ts}`,
        organizationSlug: `dyn-org-${ts}`,
        organizationType: 'UNIVERSITY',
      },
    });
    const { accessToken, activeOrganizationId } = (await reg.json()).data;
    const headers = {
      Authorization: `Bearer ${accessToken}`,
      'x-organization-id': activeOrganizationId,
    };

    const qrRes = await request.post(`${API_BASE}/qr`, {
      headers,
      data: { label: 'Lecture Hall Dynamic QR', type: 'DYNAMIC_SESSION' },
    });
    const qr = (await qrRes.json()).data;

    const chalRes = await request.post(`${API_BASE}/qr/challenges`, {
      headers,
      data: { qrCodeId: qr.id, ttlSeconds: 45 },
    });
    expect(chalRes.status()).toBe(201);
    const challenge = (await chalRes.json()).data;

    // Concurrent scan requests: at most 1 may succeed
    const [r1, r2] = await Promise.all([
      request.post(`${API_BASE}/qr/verify`, {
        headers,
        data: { token: challenge.challengeToken },
      }),
      request.post(`${API_BASE}/qr/verify`, {
        headers,
        data: { token: challenge.challengeToken },
      }),
    ]);

    const statuses = [r1.status(), r2.status()].sort();
    expect(statuses[0]).toBe(201);
    expect([400, 409]).toContain(statuses[1]);
  });

  test('invalid QR token returns 404', async ({ request }) => {
    const loginRes = await request.post(`${API_BASE}/auth/login`, {
      data: {
        email: 'sample.admin@dev.qrattend.local',
        password: 'DevSamplePass!2026',
      },
    });
    const { accessToken, activeOrganizationId } = (await loginRes.json()).data;

    const res = await request.post(`${API_BASE}/qr/verify`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'x-organization-id': activeOrganizationId,
      },
      data: { token: 'nonexistent-invalid-token-0000000000' },
    });
    expect(res.status()).toBe(404);
  });

  test('scanner page handles camera unavailable gracefully and shows manual fallback', async ({
    browser,
  }) => {
    const context = await browser.newContext({ permissions: [] });
    const page = await context.newPage();

    await page.goto('/auth/login');
    await page.fill('input[name="email"]', 'sample.admin@dev.qrattend.local');
    await page.fill('input[name="password"]', 'DevSamplePass!2026');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.goto('/dashboard/scanner');
    await expect(page.locator('text=Manual Token Fallback')).toBeVisible();
    await context.close();
  });
});
