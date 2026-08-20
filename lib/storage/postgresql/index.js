'use strict';

const postgres = require('postgres');
const sql = postgres({
    host:     process.env.LWJS_DB_HOST || '127.0.0.1',
    port:     Number(process.env.LWJS_DB_PORT || 5432),
    database: process.env.LWJS_DB_NAME,
    username: process.env.LWJS_DB_USER,
    password: process.env.LWJS_DB_PASS,
});

const User = require('./models/User')(sql);
const UserGroup = require('./models/UserGroup')(sql);

const psql = module.exports;

psql.sql = sql;
psql.models = { User, UserGroup };

psql.getToken = async (token) => {
	return sql`SELECT * FROM user_tokens WHERE token = ${token} AND expires > NOW()`;
};

psql.updateUserToken = async (user_id, old_token, token) => {
	await sql`DELETE FROM user_tokens WHERE user_id = ${user_id} AND expires <= NOW()`;
	return sql`INSERT INTO user_tokens ${sql({ user_id, token })} RETURNING token`;
};
