'use strict';

const storage = require('../../lib/storage');
const { User } = storage.models;

const run = async ({ filter, offset, limit, sortby, sortdir }, idata, odata) => {
	const [ total, list ] = await Promise.all([
		User.getCount(filter),
		User.getList(filter, offset, limit, sortby, sortdir),
	]);
	return { success: true, message: 'OK', data: { list, total, params: { filter, offset, limit, sortby, sortdir } } };
}; 

module.exports = { run };
