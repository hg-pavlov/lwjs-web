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

const run = async ({ refresh_token }, idata, odata) => {

	const out = { success: false, message: "", data: {} };
	odata.code = 401; odata.message = 'Unauthorized';

	const in_refresh_token = refresh_token || idata?.cookies?.refresh; // argument has higher priority
	if (!in_refresh_token) {
		return { success: false, message: "Invalid parameter", data: {} };
	}

	const [refresh_token_data] = await storage.getToken(in_refresh_token);
	if (refresh_token_data && refresh_token_data.expires > Date.now()/1000) {

		const [user] = await User.findBy({ id: refresh_token_data.user_id });
		if (!user) {
			return { success: false, message: "Invalid refresh token", data: {} };
		}

		// make token pair
		const access_token = jwt.newToken(user.getData(true)), refresh_token = crypto.randomUUID();
		await storage.updateUserToken(user.id, in_refresh_token, refresh_token);
		odata.cookies.push( utils.makeCookie(`access=${access_token}`, COOKIE_ACCESS_LIFETIME, COOKIE_ACCESS_PATH, true) );
		odata.cookies.push( utils.makeCookie(`refresh=${refresh_token}`, COOKIE_REFRESH_LIFETIME, COOKIE_REFRESH_PATH, true) );

		odata.code = 200; odata.message = 'OK';
		return { success: true, message: "Success refreshed", data: { access_token, refresh_token } };
	}
	return { success: false, message: "Invalid refresh token", data: {} };
};

module.exports = { run };
