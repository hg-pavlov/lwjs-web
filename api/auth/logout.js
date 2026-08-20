'use strict';

const utils = require('../../lib/utils');

const COOKIE_ACCESS_PATH = '/'; // '/api/';
const COOKIE_REFRESH_PATH = '/api/auth/refresh';

const run = async (args, idata, odata) => {
	odata.cookies.push( utils.makeCookie(`access=`, -(Date.now()/1000), COOKIE_ACCESS_PATH, true) );
	odata.cookies.push( utils.makeCookie(`refresh=`, -(Date.now()/1000), COOKIE_REFRESH_PATH, true) );
	return { success: true, message: "Success logged out", data: {} };
};

module.exports = { run };
