'use strict';

const postgres = require('postgres');
const sql = postgres('postgres://portal:portal@127.0.0.1:5432/portal_001');

//const retp = sql`DELETE FROM users WHERE id=1`;
const retp = sql`SELECT COUNT(*) AS c FROM users`;
retp.then(ret => {
	console.log(ret,ret.count,ret.state,ret.command,ret.columns);
})
.catch(error => console.error(error));
