'use strict';

const storage = require('../../../lib/storage');
const { UserGroup } = storage.models;

const run = async ({ name, permissions }, idata, odata) => {

	const out = { success: false, message: "", data: { } };
	if (!name || !permissions) {
		out.message = 'Parameters required';
		return out;
	}

	name = name.trim();
	let [group] = UserGroup.findBy({ name });
	if (group) {
		out.message = `Group "${name}" already exists`;
		return out;
	}

	permissions = permissions.split(',').filter(p => !!p).map(p => p.trim()).sort().join(',');

	group = new UserGroup({ name, permissions });
	if (!await group.save()) {
		out.message = "Cannot save user group";
		return out;
	}

	process.send({ cmd: 'accessctl:reload' });

	out.success = true;
	out.message = "OK";
	out.data.group = group.getData();
	return out;
}; 

module.exports = { run };
