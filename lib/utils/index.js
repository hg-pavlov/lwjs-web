'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const utils = module.exports;


utils.fileLogger = (logfile, errfile) => {
	const logfd = fs.openSync(logfile, 'a+', 0o644);
	const errfd = errfile ? fs.openSync(errfile, 'a+', 0o644) : logfd;
	return utils.stdLogger(logfd, errfd);
};

utils.stdLogger = (logfd, errfd) => {
	return {
		logfd, errfd,
		log: async (str) => {
			const date = (new Date()).toISOString();
			const s = `${date}: ${str}\n`;
			fs.writeFileSync(logfd, s);
		},
		err: async (str) => {
			const date = (new Date()).toISOString();
			const s = `${date}: ${str}\n`;
			fs.writeFileSync(errfd, s);
		},
		close: async () => {
			fs.closeSync(logfd);
			fs.closeSync(errfd);
		},
	};
};

/*
	@param {String} url
	@return {Object} {"param1":"value1","param2":"value2",...}
*/
utils.parseQueryParams = (url) => {
	const params = {};
	const _url = decodeURIComponent(url);
	url.split('?')[1]?.split('&').forEach(p => {
		const param = p.split('=');
		if (param.length === 2) {
			params[param[0]] = param[1];
		} else {
			params[param[0]] = true;
		}
	});
	return params;
};


/*
	@param {String} cookie: "_ym_uid=1682276610646929358; _ym_d=1774806019; _ga_C0S5L1KXFB=GS2.1.s1775032408$o1$g0$t1775032412$j56$l0$h0; _ga_V0J7N6HHPE=GS2.1.s1780035631$o1$g1$t1780036281$j49$l0$h0; _ym_isad=2; PHPSESSID=209896bab33af636a21dc5f5703510e1; _gid=GA1.2.480301151.1780916247; _ga=GA1.1.2063197492.1774806019; _ym_visorc=w; _ga_QJ9B1NW0H6=GS2.1.s1780916246$o12$g1$t1780916257$j49$l0$h0; _ga_3DDN8CE7HM=GS2.1.s1780916246$o12$g1$t1780916257$j49$l0$h0"
	@return {Object} {"PHPSESSID":"27a0793943d8e6f46cf37d96f2f823fc", "_ym_uid":"1682276610646929358", "_ga_C0S5L1KXFB":"GS2.1.s1775032408$o1$g0$t1775032412$j56$l0$h0", ... }
*/
utils.parseCookies = (cookie) => {
	const cookies = {};
	cookie?.split(';')
	.map(ci => {
		const citem = ci.trim().split('=');
		if (citem.length === 2)
			cookies[citem[0]] = citem[1];
	});
	return cookies;
};


/*
	@param {String} value:	PHPSESSID=27a0793943d8e6f46cf37d96f2f823fc
	@param {Number} age:	604800
	@param {String} path:	/
	@param {boolean} httpOnly: true
	@return {String} "PHPSESSID=27a0793943d8e6f46cf37d96f2f823fc; expires=Mon, 15-Jun-2026 11:17:09 GMT; Max-Age=604800; path=/; HttpOnly"
*/
utils.makeCookie = (value, age, path, httpOnly=false) => {
	const expires = (new Date(Date.now()+age*1000)).toUTCString();
	const maxage = age > 0 ? age : 0;
	return [
		value,
		`expires=${expires}`,
		`Max-Age=${maxage}`,
		`path=${path}`
	].join('; ') + (httpOnly ? '; HttpOnly' : '');
};


/*
	@param {String} dir: ./dirpath
	@param {String} ext: '.html'
	@return {Array} files
*/
utils.listDir = (dir, ext) => {
	let files = [];
    fs.readdirSync(dir).forEach(file => {
        const abspath = path.join(dir, file);
        if (fs.statSync(abspath).isDirectory()) {
			files = files.concat(utils.listDir(abspath, ext));
		} else {
			if (!ext || (ext && file.endsWith(ext))) {
				files.push(abspath);
			}
		}
    });
	return files;
};


/*
	@param {String} password: '12345'
	@return {String} hash(password): 'JnInX+DEVvtnHk9Bf7L5iSx1c7o='
*/
const PASSWORD_HASH_SECRET = 'secret';
utils.hashPassword = (password) => {
	return crypto.createHmac('sha1', PASSWORD_HASH_SECRET).update(password).digest('base64');
};


utils.generatePassword = (length = 10) => {
	const charset =
		'ABCDEFGHIJKLMNOPQRSTUVWXYZ' +
		'abcdefghijklmnopqrstuvwxyz' +
		'0123456789' +
		'!@#$%^&*()_+';

	let password = ''; 
	for (let i = 0; i < length; i++) {
		password += charset.charAt(Math.floor(Math.random() * charset.length));
	}
	return password;
};
