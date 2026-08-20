'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { api } = require('../../lib/Request');

const method = 'auth/login';

const testUser = {
	login: 'test111@email.me',
	password: '12345',
	accepted: true
};
test(method, async (t) => {

	t.test('Must be loged in successfully', async (t) => {
		const o = await api.post(method, testUser);
		assert.strictEqual(o.code, 200);
		assert.strictEqual(o.response.success, true);
		assert.ok(o.response.data.access_token, `access_token:${o.response.data.access_token}`);
		assert.ok(o.response.data.refresh_token, `refresh_token:${o.response.data.refresh_token}`);
		assert.strictEqual(o.headers['set-cookie'].length >= 2, true);
		let cookies = { access: false, refresh: false };
		o.headers['set-cookie'].forEach(cookie => {
			if (cookie.startsWith('access=')) {
				assert.strictEqual(cookie.replace(/^access=([^;]+).*$/,'$1'), o.response.data.access_token);
				assert.ok(cookie.match(/httponly/i));
				cookies.access = true;
			} else if (cookie.startsWith('refresh=')) {
				assert.strictEqual(cookie.replace(/^refresh=([^;]+).*$/,'$1'), o.response.data.refresh_token);
				assert.ok(cookie.match(/httponly/i));
				cookies.refresh = true;
			}
		});
		assert.ok(cookies.access);
		assert.ok(cookies.refresh);
	});
});
