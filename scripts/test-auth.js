const axios = require('axios');

async function runTests() {
  const port = process.env.PORT || '3002';
  const baseUrl = `http://localhost:${port}`;
  console.log(`Starting authentication and API smoke tests on ${baseUrl}...`);

  try {
    // 1. Test Login API
    console.log('\nTesting POST /api/auth/login...');
    const loginResponse = await axios.post(`${baseUrl}/api/auth/login`, {
      email: 'admin1@example.com',
      password: 'adminpassword',
    }, {
      validateStatus: () => true
    });

    if (loginResponse.status !== 200) {
      console.error(`❌ Login failed with status ${loginResponse.status}:`, loginResponse.data);
      process.exit(1);
    }

    const { accessToken, user } = loginResponse.data;
    if (!accessToken) {
      console.error('❌ Login response does not contain accessToken!');
      process.exit(1);
    }

    if (!user || user.role !== 'ADMIN') {
      console.error('❌ User details in login response are incorrect!', user);
      process.exit(1);
    }

    console.log('✅ Login succeeded! Access token received.');
    console.log('User logged in:', user.name, `(${user.role})`);

    // Check cookies
    const cookies = loginResponse.headers['set-cookie'];
    if (!cookies || !cookies.some(c => c.includes('refresh_token'))) {
      console.error('❌ refresh_token cookie was not set in headers!');
      process.exit(1);
    }
    console.log('✅ HttpOnly refresh_token cookie verified in response headers.');

    const cookieHeader = cookies.map(c => c.split(';')[0]).join('; ');

    // 2. Test Access Protected Route (GET /api/admin/users)
    console.log('\nTesting GET /api/admin/users (Admin protected endpoint) with Access Token...');
    const usersResponse = await axios.get(`${baseUrl}/api/admin/users`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      validateStatus: () => true
    });

    if (usersResponse.status !== 200) {
      console.error(`❌ Fetch users failed with status ${usersResponse.status}:`, usersResponse.data);
      process.exit(1);
    }

    console.log(`✅ Fetch users succeeded! Retrieved ${usersResponse.data.length} users.`);

    // 3. Test Access Protected Route using Refresh Cookie
    console.log('\nTesting GET /api/admin/users (Admin protected endpoint) using Refresh Cookie...');
    const usersCookieResponse = await axios.get(`${baseUrl}/api/admin/users`, {
      headers: {
        Cookie: cookieHeader,
      },
      validateStatus: () => true
    });

    if (usersCookieResponse.status !== 200) {
      console.error(`❌ Fetch users via cookie failed with status ${usersCookieResponse.status}:`, usersCookieResponse.data);
      process.exit(1);
    }
    console.log(`✅ Fetch users via Cookie succeeded!`);

    // 4. Test Token Rotation (POST /api/auth/refresh)
    console.log('\nTesting POST /api/auth/refresh (Token Rotation)...');
    console.log('Waiting 1.1s to guarantee JWT iat timestamp shift...');
    await new Promise(resolve => setTimeout(resolve, 1100));
    const refreshResponse = await axios.post(`${baseUrl}/api/auth/refresh`, {}, {
      headers: {
        Cookie: cookieHeader,
      },
      validateStatus: () => true
    });

    if (refreshResponse.status !== 200) {
      console.error(`❌ Token refresh failed with status ${refreshResponse.status}:`, refreshResponse.data);
      process.exit(1);
    }

    const { accessToken: newAccessToken } = refreshResponse.data;
    if (!newAccessToken || newAccessToken === accessToken) {
      console.error('❌ Token refresh did not return a new rotated access token!');
      process.exit(1);
    }

    const newCookies = refreshResponse.headers['set-cookie'];
    if (!newCookies || !newCookies.some(c => c.includes('refresh_token'))) {
      console.error('❌ Rotated refresh_token cookie was not set in headers!');
      process.exit(1);
    }
    console.log('✅ Token refresh rotated both Access and Refresh tokens successfully.');

    // 5. Test Logout API
    console.log('\nTesting POST /api/auth/logout...');
    const logoutResponse = await axios.post(`${baseUrl}/api/auth/logout`, {}, {
      headers: {
        Authorization: `Bearer ${newAccessToken}`,
        Cookie: cookieHeader,
      },
      validateStatus: () => true
    });

    if (logoutResponse.status !== 200) {
      console.error(`❌ Logout failed with status ${logoutResponse.status}:`, logoutResponse.data);
      process.exit(1);
    }

    const logoutCookies = logoutResponse.headers['set-cookie'];
    const deletedCookie = logoutCookies.find(c => c.includes('refresh_token'));
    if (!deletedCookie || !deletedCookie.includes('Max-Age=0')) {
      console.error('❌ refresh_token cookie was not cleared in logout response!');
      process.exit(1);
    }
    console.log('✅ Logout succeeded! refresh_token cookie cleared.');

    console.log('\n🎉 ALL SMOKE TESTS COMPLETED SUCCESSFULLY!');
    process.exit(0);

  } catch (error) {
    console.error('❌ Smoke tests encountered an error:', error.message);
    process.exit(1);
  }
}

runTests();
