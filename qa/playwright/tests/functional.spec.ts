import { expect, test } from '@playwright/test';

const API_BASE = process.env.E2E_API_URL || 'http://localhost:4000/api/v1';

test.describe('Functional Attendance, Leave & Export Scenarios', () => {
  test('office check-in, check-out, leave approval, and CSV/PDF exports', async ({
    request,
  }) => {
    const ts = Date.now();
    const reg = await request.post(`${API_BASE}/auth/register`, {
      data: {
        email: `func.owner.${ts}@example.com`,
        password: 'StrongPassword!123',
        firstName: 'Func',
        lastName: 'Owner',
        organizationName: `Func Org ${ts}`,
        organizationSlug: `func-org-${ts}`,
        organizationType: 'CORPORATE',
      },
    });
    expect(reg.status()).toBe(201);
    const { accessToken, activeOrganizationId } = (await reg.json()).data;
    const headers = {
      Authorization: `Bearer ${accessToken}`,
      'x-organization-id': activeOrganizationId,
    };

    // Office Check-In & Check-Out
    const checkInRes = await request.post(`${API_BASE}/attendance/check-in`, {
      headers,
      data: {},
    });
    expect(checkInRes.status()).toBe(201);

    const checkOutRes = await request.post(`${API_BASE}/attendance/check-out`, {
      headers,
      data: { breakMinutes: 30 },
    });
    expect(checkOutRes.status()).toBe(200);

    // Leave request & approval
    const today = new Date().toISOString().slice(0, 10);
    const leaveRes = await request.post(`${API_BASE}/leave`, {
      headers,
      data: {
        leaveType: 'ANNUAL',
        startDate: today,
        endDate: today,
        reason: 'Scheduled personal day',
      },
    });
    expect(leaveRes.status()).toBe(201);
    const leaveId = (await leaveRes.json()).data.id as string;

    const approveRes = await request.patch(`${API_BASE}/leave/${leaveId}/review`, {
      headers,
      data: { status: 'APPROVED' },
    });
    expect(approveRes.status()).toBe(200);

    // Reports & CSV / PDF export
    const analyticsRes = await request.get(`${API_BASE}/reports/analytics`, {
      headers,
    });
    expect(analyticsRes.status()).toBe(200);

    const csvRes = await request.get(
      `${API_BASE}/reports/export?format=csv&reportType=daily`,
      { headers }
    );
    expect(csvRes.status()).toBe(200);
    expect(csvRes.headers()['content-type']).toContain('text/csv');

    const pdfRes = await request.get(
      `${API_BASE}/reports/export?format=pdf&reportType=daily`,
      { headers }
    );
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()['content-type']).toContain('application/pdf');
  });
});
