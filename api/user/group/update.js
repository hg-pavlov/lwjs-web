'use strict';

const storage = require('../../../lib/storage');
const { UserGroup } = storage.models;

const run = async (args, idata, odata) => {

	const out = { success: false, message: '', data: { } };

	const newData = {};
	for (const f in args) {
		if (!args.hasOwnProperty(f) || !args[f]) continue;
		newData[f] = args[f];
	}
	if (!newData.id) {
		out.message = 'Parameter required';
		return out;
	}

	const [group] = await UserGroup.findBy({ id: newData.id });
	if (!group) {
		out.message = 'Not found';
		return out;
	}

	if (newData.name) newData.name = newData.name.trim();
	if (newData.permissions) newData.permissions = newData.permissions.split(',').filter(p => !!p).map(p => p.trim()).sort().join(',');
	group.from(newData);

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
