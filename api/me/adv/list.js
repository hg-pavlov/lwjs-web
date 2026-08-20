'use strict';

const storage = require('../../../lib/storage');

const run = async (args, idata, odata) => {
	console.log(args);
	return { success: true, message: 'super OK', data: { list: [], total: 0 } };
}; 

module.exports = { run };
