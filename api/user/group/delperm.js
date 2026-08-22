'use strict';

const storage = require('../../../lib/storage');
const { UserGroup } = storage.models;

const run = async (args, idata, odata) => {

	const out = { success: false, message: '', data: { } };
	const id = args.id, perm = args.perm?.trim();

	if (!id || !perm) {
		out.message = 'Parameter required';
		return out;
	}

	const [group] = await UserGroup.findBy({ id });
	if (!group) {
		out.message = 'Not found';
		return out;
	}

	let permissions = group.permissions.split(',');
	permissions = permissions.filter(p => p !== perm).map(p => p.trim()).sort().join(',');
	group.from({ permissions });

	if (!await group.save()) {
		out.message = 'Not updated';
		return out;
	}

	process.send({ cmd: 'accessctl:reload' });

	out.success = true;
	out.message = 'OK';
	out.data.group = group.getData();
	return out;
}; 

module.exports = { run };
