'use strict';

const storage = require('../storage');
const { UserGroup } = storage.models;

const anonimous = {
	permissions: [
		'auth/register',
		'auth/login',
		'auth/refresh',
		'auth/logout',
	].sort().join(','),
	data: {
		id: 0,
		phone: '',
		email: '',
		fullname: 'Anonimous user',
		is_active: true,
		groups: [],
	},
};
const supergroups = [];
const perms = new Map;

UserGroup.getList()
.then(grps => {
	grps.forEach(g => {
		if (g.permissions === '*') supergroups.push(g.id);
		else perms.set(g.id, g.permissions.split(','));
	});
})
.catch(error => {
	console.log(error);
	process.exit(1);
});



const ac = module.exports;

ac.UserDataAnon = anonimous.data;

ac.getPermissions = (user_groups) => {
	let permissions = anonimous.permissions;
	for (const g of user_groups) {
		if (supergroups.includes(g)) {
			return true; // always true, full access
		}
		permissions = permissions.concat(perms.get(g));
	}
	return permissions;
};

ac.hasPermissions = (endpoint, user_groups) => {
	// check default permissions
	if (anonimous.permissions.includes(endpoint)) {
		return true;
	}
	// check user groups permissions
	for (const g of user_groups) {
		if (supergroups.includes(g)) {
			return true;
		}
		const gperms = perms.get(g);
		if (gperms && gperms.includes(endpoint)) {
			return true;
		}
	}
	return false;
};
