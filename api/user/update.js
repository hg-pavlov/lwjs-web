'use strict';

const storage = require('../../lib/storage');
const { User } = storage.models;

const run = async (args, idata, odata) => {

	const out = { success: false, message: 'Not found', data: { } };

	const newData = {};
	for (const f in args) {
		if (!args.hasOwnProperty(f) || !args[f]) continue;
		newData[f] = args[f];
	}
	if (!newData.id) return out;

	const [user] = await User.findBy({ id: newData.id });
	if (!user) return out;

	user.from(newData);
	if (!await user.save()) {
		out.message = "Cannot save user";
		out.data.user = newData;
		return out;
	}

	out.success = true;
	out.message = 'OK';
	out.data.user = user.getData();
	return out;
}; 

module.exports = { run };
