import { expect, test } from '@playwright/test';

const API_BASE = process.env.E2E_API_URL || 'http://localhost:4000/api/v1';

test.describe('Registration, Admin Approval, QR Security & Check-In/Out State Machine', () => {
  test('owner registers org, employee joins pending, admin approves, and employee checks in/out', async ({
    request,
  }) => {
    const ts = Date.now();

    // 1. Organization Owner Registration
    const regOwner = await request.post(`${API_BASE}/auth/register`, {
      data: {
        email: `owner.flow.${ts}@example.com`,
        password: 'StrongPassword!123',
        firstName: 'Org',
        lastName: 'Owner',
        organizationName: `Flow Org ${ts}`,
        organizationSlug: `flow-org-${ts}`,
        organizationType: 'CORPORATE',
      },
    });
    expect(regOwner.status()).toBe(201);
    const ownerData = (await regOwner.json()).data;
    const ownerHeaders = {
      Authorization: `Bearer ${ownerData.accessToken}`,
      'x-organization-id': ownerData.activeOrganizationId,
    };

    // Fetch organization joinCode from settings
    const settingsRes = await request.get(`${API_BASE}/settings`, {
      headers: ownerHeaders,
    });
    expect(settingsRes.status()).toBe(200);
    const joinCode = (await settingsRes.json()).data.joinCode as string;
    expect(joinCode).toBeTruthy();

    // 2. Employee Join Organization (creates PENDING request, no active access)
    const joinEmail = `emp.join.${ts}@example.com`;
    const joinRes = await request.post(`${API_BASE}/auth/join`, {
      data: {
        joinCode,
        firstName: 'Jane',
        lastName: 'Doe',
        email: joinEmail,
        phone: '+15550109988',
        password: 'StrongPassword!123',
        subjectType: 'EMPLOYEE',
      },
    });
    expect(joinRes.status()).toBe(201);
    expect((await joinRes.json()).data.status).toBe('PENDING');

    // Unapproved user cannot log in yet (returns 403 REGISTRATION_PENDING)
    const pendingLogin = await request.post(`${API_BASE}/auth/login`, {
      data: { email: joinEmail, password: 'StrongPassword!123' },
    });
    expect(pendingLogin.status()).toBe(403);
    expect((await pendingLogin.json()).error.code).toBe('REGISTRATION_PENDING');

    // 3. Admin views Pending Registration Requests and approves
    const listReq = await request.get(
      `${API_BASE}/users/registrations?status=PENDING`,
      { headers: ownerHeaders }
    );
    expect(listReq.status()).toBe(200);
    const reqItems = (await listReq.json()).data as Array<{ id: string }>;
    expect(reqItems.length).toBeGreaterThan(0);

    const approveRes = await request.post(
      `${API_BASE}/users/registrations/${reqItems[0].id}/approve`,
      { headers: ownerHeaders, data: {} }
    );
    expect(approveRes.status()).toBe(200);

    // Duplicate approval is rejected with 409
    const dupApprove = await request.post(
      `${API_BASE}/users/registrations/${reqItems[0].id}/approve`,
      { headers: ownerHeaders, data: {} }
    );
    expect(dupApprove.status()).toBe(409);

    // 4. Approved Employee logs in and checks today-status state machine
    const empLogin = await request.post(`${API_BASE}/auth/login`, {
      data: { email: joinEmail, password: 'StrongPassword!123' },
    });
    expect(empLogin.status()).toBe(200);
    const empData = (await empLogin.json()).data;
    const empHeaders = {
      Authorization: `Bearer ${empData.accessToken}`,
      'x-organization-id': empData.activeOrganizationId,
    };

    const statusBefore = await request.get(`${API_BASE}/attendance/today-status`, {
      headers: empHeaders,
    });
    expect((await statusBefore.json()).data.state).toBe('NONE');

    // 5. Dynamic QR check-in, replay protection, and duplicate scan prevention
    const qrRes = await request.post(`${API_BASE}/qr`, {
      headers: ownerHeaders,
      data: { label: 'Main Gate Dynamic', type: 'DYNAMIC_SESSION' },
    });
    const qrId = (await qrRes.json()).data.id as string;

    const chalRes = await request.post(`${API_BASE}/qr/challenges`, {
      headers: ownerHeaders,
      data: { qrCodeId: qrId, ttlSeconds: 45 },
    });
    const challengeToken = (await chalRes.json()).data.challengeToken as string;

    const scanOk = await request.post(`${API_BASE}/qr/verify`, {
      headers: empHeaders,
      data: { token: challengeToken },
    });
    expect(scanOk.status()).toBe(201);

    // Replay attempt with same dynamic challenge fails
    const replayRes = await request.post(`${API_BASE}/qr/verify`, {
      headers: empHeaders,
      data: { token: challengeToken },
    });
    expect(replayRes.status()).toBe(400);

    // State is now CHECKED_IN
    const statusIn = await request.get(`${API_BASE}/attendance/today-status`, {
      headers: empHeaders,
    });
    expect((await statusIn.json()).data.state).toBe('CHECKED_IN');

    // Check-out transitions state to CHECKED_OUT and prevents duplicate check-out
    const outOk = await request.post(`${API_BASE}/attendance/check-out`, {
      headers: empHeaders,
      data: { breakMinutes: 30 },
    });
    expect(outOk.status()).toBe(200);

    const outDup = await request.post(`${API_BASE}/attendance/check-out`, {
      headers: empHeaders,
      data: {},
    });
    expect(outDup.status()).toBe(404);

    const statusOut = await request.get(`${API_BASE}/attendance/today-status`, {
      headers: empHeaders,
    });
    expect((await statusOut.json()).data.state).toBe('CHECKED_OUT');
  });

  test('owner without employee/student profile cannot scan QR attendance', async ({
    request,
  }) => {
    const ts = Date.now();
    const regOwner = await request.post(`${API_BASE}/auth/register`, {
      data: {
        email: `noprofile.${ts}@example.com`,
        password: 'StrongPassword!123',
        firstName: 'No',
        lastName: 'Profile',
        organizationName: `NoProfile Org ${ts}`,
        organizationSlug: `noprofile-org-${ts}`,
        organizationType: 'CORPORATE',
      },
    });
    const ownerData = (await regOwner.json()).data;
    const headers = {
      Authorization: `Bearer ${ownerData.accessToken}`,
      'x-organization-id': ownerData.activeOrganizationId,
    };

    const qrRes = await request.post(`${API_BASE}/qr`, {
      headers,
      data: { label: 'Static Lobby', type: 'STATIC_LOCATION' },
    });
    const qrToken = (await qrRes.json()).data.token as string;

    const scanRes = await request.post(`${API_BASE}/qr/verify`, {
      headers,
      data: { token: qrToken },
    });
    expect(scanRes.status()).toBe(403);
    expect((await scanRes.json()).error.code).toBe('PROFILE_REQUIRED');
  });
});
