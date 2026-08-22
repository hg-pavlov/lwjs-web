'use strict';

module.exports = sql => {

const anon = { id: 0, fullname: '', phone: '', email: '', is_active: true, groups: [], };

class User
{
	static fields = ['id','phone','email','fullname','password','createdon','is_phone_chkd','is_email_chkd','is_active'];
	static unsafeFields = ['password','is_phone_chkd','is_email_chkd'];

	static async getCount(filter) {
		const where = sql``;
		const [o] = await sql`SELECT COUNT(*) AS count FROM users ${where}`;
		return o?.count || 0;
	}

	static async getList(filter, offset, limit, sortby, sortdir) {
		const where = sql``;
		const ulist = await sql`
			SELECT *
			FROM users ${where}
			${sql`${sortby ? sql`ORDER BY ${sql(sortby)} ${sortdir.toLowerCase() === 'desc' ? sql`DESC` : sql`ASC`}` : sql``}`}
			${sql`${offset ? sql`OFFSET ${offset}` : sql``}`}
			${sql`${limit ? sql`LIMIT ${limit}` : sql``}`}
		`;
		if (!ulist.length) return ulist; // empty array
		const users = ulist.map(ud => new User(ud, true));
		await Promise.all(users.map(u => u.getGroups()));
		return users;
	}

	/* returns: Array of User objects */
	static async findBy(keyFields) {
		const where = Object.entries(keyFields).flatMap(([field, value], i) => [ (i ? sql` OR ` : sql`` ), sql`${sql(field)} = ${value}` ]);
		const ulist = await sql`SELECT * FROM users WHERE ${where}`;
		if (!ulist.length) return ulist; // empty array
		const users = ulist.map(ud => new User(ud, true));
		await Promise.all(users.map(u => u.getGroups()));
		return users;
	}

	/* returns: Array of removed User data objects */
	static async deleteBy(keyFields) {
		const where = Object.entries(keyFields).flatMap(([field, value], i) => [ (i ? sql` OR ` : sql`` ), sql`${sql(field)} = ${value}` ]);
		return sql`DELETE FROM users WHERE ${where} RETURNING *`;
	}

	static async register(data, groups = []) {
		return sql.begin(async sql => {
			const [udata] = await sql`INSERT INTO users ${sql(data)} RETURNING *`;
			if (groups.length) {
				const gmap = groups.map(gid => ({ user_id: udata.id, user_group_id: gid }));
				udata.groups = (await sql`INSERT INTO user_group_map ${sql(gmap)} RETURNING user_group_id`)
					.map(ugm => ugm.user_group_id);
			}
			const user = new User(udata);
			user.groups = udata.groups;
			return user;
		});
		
	}

	constructor(data = anon) {
		const _this = this;
		Object.entries(data).forEach(([field, value]) => { if (User.fields.includes(field)) _this[field] = value; });
		this.groups = [];
	}

	from(data) {
		const _this = this;
		Object.entries(data).forEach(([field, value]) => { if (User.fields.includes(field)) _this[field] = value; });
	}

	getData(safe = false) {
		const _this = this, data = {};
		[...User.fields, 'groups'].forEach(field => data[field] = _this[field]);
		if (safe) {
			User.unsafeFields.forEach(field => delete data[field]);
		}
		return data;
	}

	async save() {
		let success = false;
		const data = this.getData();
		if (this.id) {
			const { id, ...restData } = data;
			const [updated] = await sql`UPDATE users SET ${sql(restData)} WHERE id = ${id} RETURNING *`;
			if (updated) {
				success = true;
			}
		} else {
			const [inserted] = await sql`INSERT INTO users ${sql(data)} RETURNING ${sql(User.fields)}`;
			if (inserted) {
				this.id = inserted.id;
				success = true;
			}
		}
		return success;
	}

	async remove() {
		const [data] = await sql`DELETE FROM users WHERE id = ${this.id} RETURNING *`;
		return data;
	}

	async getGroups() {
		const groups = this.id ? await sql`SELECT user_group_id AS id FROM user_group_map WHERE user_id = ${this.id}` : [];
		this.groups = groups.map(g => g.id);
		return this.groups;
	}

	async addToGroups(groups) {
		const _this = this;
		const newgroups = groups.filter(gid => !_this.groups.includes(gid));
		const groupList = newgroups.map(user_group_id => ({ user_id: this.id, user_group_id }));
		const glist = await sql`INSERT INTO user_group_map ${sql(groupList)} RETURNING user_group_id`;
		await this.getGroups();
		return glist.map(g => g.user_group_id);
	}

	async delFromGroups(groups) {
		const _this = this;
		const depgroups = groups.filter(gid => _this.groups.includes(gid));
		const groupList = groups.map(user_group_id => ({ user_id: this.id, user_group_id }));
		const glist = await sql`DELETE FROM user_group_map WHERE ${sql(groupList)} RETURNING user_group_id`;
		await this.getGroups();
		return glist.map(g => g.user_group_id);
	}
}

return User;

};
