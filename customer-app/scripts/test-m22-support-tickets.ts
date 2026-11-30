/**
 * Integration Test for Developer 3 - M22 Customer Support Center & Tickets
 * Tests full end-to-end support flow against live backend on port 4000.
 */

const BASE_URL = process.env.API_URL || 'http://10.253.74.181:4000/api/v1';

async function runTest() {
  console.log(`\n🚀 Starting Developer 3 - M22 Support Center & Tickets Test against ${BASE_URL}\n`);

  // Step 1: Authenticate Customer
  const testPhone = '+919876543222';
  console.log(`1. Authenticating ${testPhone}...`);
  const otpReqRes = await fetch(`${BASE_URL}/auth/otp/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: testPhone, purpose: 'login' }),
  });
  const otpReqData = (await otpReqRes.json()) as any;
  const challengeId = otpReqData.data.challengeId;

  const otpVerifyRes = await fetch(`${BASE_URL}/auth/otp/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone: testPhone,
      challengeId,
      otp: '123456',
      device: { platform: 'android', deviceId: 'test-device-m22', appVersion: '1.0.0' },
    }),
  });
  const otpVerifyData = (await otpVerifyRes.json()) as any;
  const accessToken = otpVerifyData.data.accessToken;
  console.log(`   ✅ Auth verified. Token: ${accessToken.slice(0, 16)}...`);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  // Step 2: Create a Support Ticket (POST /support/tickets)
  console.log('\n2. Creating a new support ticket (category: APP_PROBLEM)...');
  const createRes = await fetch(`${BASE_URL}/support/tickets`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      category: 'APP_PROBLEM',
      subject: 'Map polyline rendering issue',
      message: 'Hello, the route line was stuttering while tracking my cab.',
    }),
  });
  const createData = (await createRes.json()) as any;
  if (!createRes.ok || !createData.success) {
    throw new Error(`POST /support/tickets failed: ${JSON.stringify(createData)}`);
  }
  const ticket = createData.data;
  const ticketId = ticket.publicId || ticket.ticketId || ticket.id;
  console.log(`   ✅ Ticket created successfully! ID: ${ticketId}, Status: ${ticket.status}`);

  // Step 3: List Customer Tickets (GET /support/tickets)
  console.log('\n3. Fetching customer ticket list (GET /support/tickets)...');
  const listRes = await fetch(`${BASE_URL}/support/tickets`, {
    method: 'GET',
    headers: authHeaders,
  });
  const listData = (await listRes.json()) as any;
  if (!listRes.ok || !listData.success) {
    throw new Error(`GET /support/tickets failed: ${JSON.stringify(listData)}`);
  }
  const items = Array.isArray(listData.data) ? listData.data : listData.data?.items || [];
  const found = items.find((t: any) => (t.publicId || t.ticketId || t.id) === ticketId);
  if (!found) {
    throw new Error(`Created ticket ${ticketId} not found in customer ticket list`);
  }
  console.log(`   ✅ Listed ${items.length} tickets. Found created ticket: ${found.subject} [${found.status}]`);

  // Step 4: Get Single Ticket Details (GET /support/tickets/:ticketId)
  console.log(`\n4. Fetching single ticket details (GET /support/tickets/${ticketId})...`);
  const getRes = await fetch(`${BASE_URL}/support/tickets/${ticketId}`, {
    method: 'GET',
    headers: authHeaders,
  });
  const getData = (await getRes.json()) as any;
  if (!getRes.ok || !getData.success) {
    throw new Error(`GET /support/tickets/${ticketId} failed: ${JSON.stringify(getData)}`);
  }
  const ticketDetail = getData.data;
  console.log(`   ✅ Ticket detail retrieved. Messages count: ${ticketDetail.messages?.length || 0}`);

  // Step 5: Post Reply Message (POST /support/tickets/:ticketId/messages)
  console.log(`\n5. Sending customer reply message (POST /support/tickets/${ticketId}/messages)...`);
  const replyRes = await fetch(`${BASE_URL}/support/tickets/${ticketId}/messages`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      text: 'Additional note: this happened on Android with high accuracy GPS.',
    }),
  });
  const replyData = (await replyRes.json()) as any;
  if (!replyRes.ok || !replyData.success) {
    throw new Error(`POST /support/tickets/${ticketId}/messages failed: ${JSON.stringify(replyData)}`);
  }
  console.log(`   ✅ Customer reply appended! Total messages: ${replyData.data?.messages?.length || 'updated'}`);

  // Step 6: Close Ticket (POST /support/tickets/:ticketId/close)
  console.log(`\n6. Closing the ticket (POST /support/tickets/${ticketId}/close)...`);
  const closeRes = await fetch(`${BASE_URL}/support/tickets/${ticketId}/close`, {
    method: 'POST',
    headers: authHeaders,
  });
  const closeData = (await closeRes.json()) as any;
  if (!closeRes.ok || !closeData.success) {
    throw new Error(`POST /support/tickets/${ticketId}/close failed: ${JSON.stringify(closeData)}`);
  }
  console.log(`   ✅ Ticket closed successfully! New status: ${closeData.data?.status}`);

  console.log('\n🎉 ALL M22 CUSTOMER SUPPORT CENTER & TICKETS ENDPOINTS & FLOWS VERIFIED 100% OPERATIONAL!\n');
}

runTest().catch((err) => {
  console.error('\n❌ M22 Integration Test Error:', err);
  process.exit(1);
});
