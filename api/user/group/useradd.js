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

	if (!await group.addUser(user_id)) {
		out.message = 'User not added to';
		return out;
	}

	out.success = true;
	out.message = 'User in group';
	out.data.group = group.getData();
	return out;
}; 

module.exports = { run };
