'use strict';

const storage = require('../../lib/storage');
const { User } = storage.models;

const run = async (args, idata, odata) => {

	const out = { success: false, message: '', data: { } };
	const { userData } = args;
	if (!userData || !userData.id) {
		out.message = 'Parameter required';
		return out;
	}

	const user = await User.findBy({ id: userData.id });
	if (!user) {
		out.message = 'Not found';
		return out;
	}

	out.success = true;
	out.message = 'OK';
	out.data.user = user.getData(true);
	return out;
}; 

module.exports = { run };
