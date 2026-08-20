'use strict';

const postgres = require('postgres');
const sql = postgres({
    host:     process.env.LWJS_DB_HOST || '127.0.0.1',
    port:     Number(process.env.LWJS_DB_PORT || 5432),
    database: process.env.LWJS_DB_NAME,
    username: process.env.LWJS_DB_USER,
    password: process.env.LWJS_DB_PASS,
});

//const retp = sql`DELETE FROM users WHERE id=1`;
const retp = sql`SELECT COUNT(*) AS c FROM users`;
retp.then(ret => {
	console.log(ret,ret.count,ret.state,ret.command,ret.columns);
})
.catch(error => console.error(error));
