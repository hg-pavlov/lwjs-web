'use strict';

const storage = require('../../../lib/storage');
const { UserGroup } = storage.models;

const run = async (args, idata, odata) => {

	const out = { success: false, message: '', data: { } };
	const { id, user_id } = args;

	if (!user_id || !id) {
		out.message = 'Parameter required';
		return out;
	}

	const [group] = await UserGroup.findBy({ id });
	if (!group) {
		out.message = 'Not found';
		return out;
	}

	if (!await group.delUser(user_id)) {
		out.message = 'User not deleted from';
		return out;
	}

	out.success = true;
	out.message = 'User left group';
	out.data.user_group = user_group;
	return out;
}; 

module.exports = { run };
