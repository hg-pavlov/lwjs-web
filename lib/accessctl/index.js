'use strict';

const storage = require('../storage');
const { UserGroup } = storage.models;

const anonimous = {
	permissions: [
		'auth/register',
		'auth/login',
		'auth/refresh',
		'auth/logout',
	].sort(),
	data: {
		id: 0,
		phone: '',
		email: '',
		fullname: 'Anonimous user',
		is_active: true,
		groups: [],
	},
};
let supergroups = [], perms = new Map;

const ac = module.exports;

ac.UserDataAnon = anonimous.data;

ac.load = ac.reload = async () => {
	const groups = await UserGroup.getList();
	const sg = [], p = new Map();
	for (const g of groups) {
		if (g.permissions === '*') sg.push(g.id);
		else p.set(g.id, g.permissions.split(','));
	}
	supergroups = sg; perms = p;
};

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

ac.ready = ac.load().catch(err => { console.error(err); process.exit(1); });

process.on('message', msg => {
	if (msg?.cmd === 'accessctl:reload') ac.reload().catch(err => console.log(err));
});
