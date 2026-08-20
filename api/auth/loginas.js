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

const run = async ({ login }, idata, odata) => {

	odata.code = 401; odata.message = 'Unauthorized';

	if (!login) {
		return { success: false, message: "Parameter login required", data: {} };
	}

	const [user] = await User.findBy({ phone:login, email:login });
	if (!user) {
		odata.code = 404; odata.message = 'Not Found';
		return { success: false, message: "User Not Found", data: { login } };
	}

	// make token pair
	const access_token = jwt.newToken(user.getData(true)), refresh_token = crypto.randomUUID();
	await storage.updateUserToken(user.id, '', refresh_token);
	odata.cookies.push( utils.makeCookie(`access=${access_token}`, COOKIE_ACCESS_LIFETIME, COOKIE_ACCESS_PATH, true) );
	odata.cookies.push( utils.makeCookie(`refresh=${refresh_token}`, COOKIE_REFRESH_LIFETIME, COOKIE_REFRESH_PATH, true) );

	odata.code = 200; odata.message = 'OK';
	return { success: true, message: "Logged in successfully", data: { user: user.getData(true), access_token, refresh_token } };
};

module.exports = { run };
