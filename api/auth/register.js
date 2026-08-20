'use strict';

const crypto = require('node:crypto');
const utils = require('../../lib/utils');
const validate = require('../../lib/validate');
const storage = require('../../lib/storage');
const { User } = storage.models;


// default groups
const groups = [3];

const run = async ({ fullname, phone, email, password, password2, accepted }, idata, odata) => {

	const { params, errors } = validate.all({ phone, email, password, fullname });
	if (errors.length) {
		return { success: false, message: "Invalid parameters", data: {}, errors };
	}
	({ fullname, phone, email, password } = params);

	if (!accepted) {
		return { success: false, message: "Accept agreement", data: {} };
	}

	let [user] = await User.findBy({ phone, email });
	if (user) {
		return { success: false, message: "User with this phone or email already exists", data: { phone, email } };
	}

	if (password !== password2) {
		return { success: false, message: "Error retype password", data: { password, password2 } };
	}

	const passdig = utils.hashPassword(password);
	const data = { fullname, phone, email, password: passdig };

	if (user = await User.register(data, groups)) {
		return { success: true, message: "Success register", data: { user: { ...user.getData(true), password } } };
	}

	return { success: false, message: "Cannot register this user", data: { user: data } };
};

module.exports = { run };

