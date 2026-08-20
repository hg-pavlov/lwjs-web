'use strict';

const storage = require('../../../lib/storage');
const { UserGroup } = storage.models;

const run = async ({ filter, offset, limit, sortby, sortdir }, idata, odata) => {

	const [ total, list ] = await Promise.all([
		UserGroup.getCount(filter),
		UserGroup.getList(filter, offset, limit, sortby, sortdir),
	]);
	return { success: true, message: 'OK', data: { list, total, params: { filter, offset, limit, sortby, sortdir } } };
}; 

module.exports = { run };
