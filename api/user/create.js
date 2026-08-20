'use strict';

const storage = require('../../lib/storage');
const { User } = storage.models;

const run = async ({ phone, email, fullname, groups }, idata, odata) => {

	const out = { success: false, message: '', data: { } };

	if (!phone || !email || !fullname) {
		out.message = "Parameters required";
		return out;
	}

	if (!groups || !groups.length) {
		//groups = [];
	}

	let [user] = await User.findBy({ phone, email });
	if (user) {
		out.message = "User already exists";
		out.data.phone = phone;
		out.data.email = email;
		return out;
	}

	const password = utils.generatePassword();
	const passdig = utils.hashPassword(password);
	const data = { fullname, phone, email, password: passdig };
	user = new User(data);
	if (await user.save()) {
		if (groups?.length) {
			await user.addToGroups(groups);
		}
	} else {
		out.message = "Cannot save user";
		out.data.user = data;
		return out;
	}

	out.success = true;
	out.message = "User created";
	out.data.user = user.getData();
	out.data.user.password = password;
	return out;
}; 

module.exports = { run };
