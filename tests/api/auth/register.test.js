'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { api } = require('../../lib/Request');

const method = 'auth/register';

const dates = Math.floor(Date.now()/1000);
const phone = `+7${dates}`;
const email = `test-7${dates}@email.me`;
const pass = "12345678";

const testUser = {
	fullname: "New Test Username",
	phone, email,
	password: pass,
	password2: pass,
	accepted: true
};
test(method, async (t) => {

	t.test('Must be registered', async (t) => {
		const o = await api.post(method, testUser);
		const out = JSON.stringify(o.response);
		assert.strictEqual(o.code, 200, out);
		assert.strictEqual(o.response.success, true, out);
	});

	t.test('Must NOT be registered', async (t) => {
		const o = await api.post(method, testUser);
		const out = JSON.stringify(o.response);
		assert.strictEqual(o.code, 200, out);
		assert.strictEqual(o.response.success, false, out);
	});
});
