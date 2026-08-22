'use strict';

const storage = require('../../../lib/storage');
const { UserGroup } = storage.models;

const run = async ({ id }, idata, odata) => {

	const out = { success: false, message: '', data: { } }
	if (!id) {
		out.message = 'Parameter required';
		return out;
	}
	const [group] = await UserGroup.findBy({ id });
	if (!group) {
		out.message = 'Not found';
		return out;
	}

	if (!await group.remove()) {
		out.message = 'Do not remove';
		return out;
	}

	process.send({ cmd: 'accessctl:reload' });

	out.success = true;
	out.message = 'Deleted successfully';
	out.data.group = group.getData();
	return out;
}; 

module.exports = { run };
