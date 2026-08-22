'use strict';

module.exports = sql => {

class UserGroup
{
	static fields = ['id','name','permissions'];
	static unsafeFields = [];

	static async getList(filter, offset, limit, sortby, sortdir) {
		return sql`
			SELECT id, name, permissions 
			FROM user_groups ${sql``}
			${sql`${sortby ? sql`ORDER BY ${sql(sortby)} ${sortdir.toLowerCase() === 'desc' ? sql`DESC` : sql`ASC`}` : sql``}`}
			${sql`${offset ? sql`OFFSET ${offset}` : sql``}`}
			${sql`${limit ? sql`LIMIT ${limit}` : sql``}`}
	`	;
	}

	static async getCount(filter) {
		const [o] = await sql`SELECT COUNT(*) AS count FROM user_groups`;
		return o?.count || 0;
	}

	constructor(data, exists = false) {
		const _this = this;
		Object.entries(data).forEach(([field, value]) => { if (UserGroup.fields.includes(field)) _this[field] = value; });

		this.exists = this.id && exists;
		this.isdirty = false;
	}

	getData(safe = false) {
		const _this = this, data = {};
		UserGroup.fields.forEach(field => data[field] = _this[field]);
		if (safe) {
			unsafeFields.forEach(field => delete data[field]);
		}
		return data;
	}

	from(data) {
		const _this = this;
		Object.entries(data).forEach(([field, value]) => { if (UserGroup.fields.includes(field)) _this[field] = value; });
		this.isdirty = true;
	}

	async addUser(userId) {
		const data = { user_id: userId, user_group_id: this.id };
		const [userGroup] = await sql`INSERT INTO user_group_map ${sql(data)} RETURNING user_id,user_group_id`;
		return  !!userGroup;
	}

	async delUser(userId) {
		const data = { user_id: userId, user_group_id: this.id };
		return sql`DELETE FROM user_group_map WHERE ${sql(data)}`;
	}

	async save() {
		let success = false;
		const data = this.getData();
		if (this.exists) {
			const { id, ...restData } = data;
			const result = await sql`UPDATE user_groups SET ${sql(restData)} WHERE id = ${id}`;
			if (result.count) {
				success = true;
			}
		} else {
			const [user] = await sql`INSERT INTO user_groups ${sql(data)} RETURNING ${sql(UserGroup.fields)}`;
			if (user) {
				this.id = user.id;
				success = true;
			}
		}
		if (success && this.isdirty) this.isdirty = false;
		return success;
	}

	async remove() {
		const [data] = await sql`DELETE FROM user_groups WHERE id = ${this.id}`;
		return !!data;
	}
}

return UserGroup;

};
