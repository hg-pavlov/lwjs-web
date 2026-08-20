'use strict';

const storage = require('../../lib/storage');
const { User } = storage.models;

const run = async ({ id }, idata, odata) => {

	const out = { success: false, message: 'Not found', data: { } };

	if (!id) return out;

	const [user] = await User.findBy({ id });
	if (!user) return out;

	const [deleted] = await user.remove();
	if (!deleted) {
		out.message = 'Cannot remove user';
		out.data.user = user.getData(true);
		return out;
	}

	out.success = true;
	out.message = 'OK';
	out.data.user = { id };
	return out;
}; 

module.exports = { run };
