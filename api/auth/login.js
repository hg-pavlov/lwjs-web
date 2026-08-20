'use strict';

const crypto = require('node:crypto');
const jwt = require('../../lib/jwt');
const utils = require('../../lib/utils');
const storage = require('../../lib/storage');
const { User } = storage.models;

const COOKIE_ACCESS_PATH = '/'; // '/api/';
const COOKIE_ACCESS_LIFETIME = 3600*24*1;
const COOKIE_REFRESH_PATH = '/api/auth/refresh';
const COOKIE_REFRESH_LIFETIME = 3600*24*10;

const run = async ({ login, password, accepted }, idata, odata) => {

	odata.code = 401; odata.message = 'Unauthorized';

	if (!login || !password) {
		return { success: false, message: "Parameter required", data: {} };
	}
	if (!accepted) {
		return { success: false, message: "Accept agreement", data: {} };
	}

	const [user] = await User.findBy({ phone:login, email:login });
	if (!user) {
		return { success: false, message: "Invalid credentials", data: { login, password } };
	}

	const passdig = utils.hashPassword(password);
	if (passdig === user.password) {
	
		// make token pair
		const access_token = jwt.newToken(user.getData(true)), refresh_token = crypto.randomUUID();
		await storage.updateUserToken(user.id, '', refresh_token);
		odata.cookies.push( utils.makeCookie(`access=${access_token}`, COOKIE_ACCESS_LIFETIME, COOKIE_ACCESS_PATH, true) );
		odata.cookies.push( utils.makeCookie(`refresh=${refresh_token}`, COOKIE_REFRESH_LIFETIME, COOKIE_REFRESH_PATH, true) );

		odata.code = 200; odata.message = 'OK';
		return { success: true, message: "Logged in successfully", data: { user: user.getData(true), access_token, refresh_token } };
	}

	return { success: false, message: "Invalid credentials", data: { login, password } };
};

module.exports = { run };
