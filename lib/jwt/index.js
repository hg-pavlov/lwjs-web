/*
	JWT

	JSON Web Token module for node.js

	MIT Licensed

	Author: Maksim Pavlov (hg)

	Usage:

		const jwt = require('./lib/jwt');

		jwt.config.alg = 'HS256';
		jwt.config.lifetime = 60 * 10; // in seconds
		jwt.config.payload.iss = 'my issuer';
		jwt.config.payload.sub = 'my subject';
		jwt.config.payload.aud = 'my audience';
		...
		const token = jwt.newToken({ name: 'July Caesar', role: 'Imperator' });
		...
		const payload = jwt.getData(token); // returns object: { name: 'July Caesar', role: 'Imperator' } or false
*/

'use strict';

const fs = require('node:fs');
const crypto = require('node:crypto');

const settings = require('../../settings.js').jwt;

const config = {
	alg: 'RS256',
	lifetime: 60*10,
	payload: {
		iss: 'issuer',
		sub: 'subject',
		aud: 'audience',
		exp: 0,
	},
};
config.alg			= settings.alg;
config.lifetime		= settings.lifetime;
config.payload.iss	= settings.payload.iss;
config.payload.aud	= settings.payload.aud;
config.payload.sub	= settings.payload.sub;

var keydir = process.env.LWJS_KEYDIR || (__dirname + '/keys');


var privateKeyFile = null;
var publicKeyFile = null;
var secretFile = null;

var privateKey = null;
var publicKey = null;
var secretKey = null;


/*
	supported algorithms: RSA-SHA256
*/
function make_sign(str, key, alg)
{
	return crypto.createSign(alg)
			.update(str)
			.sign(key, 'base64')
			.replace(/=/g, '')
			.replace(/\+/g, '-')
			.replace(/\//g, '_');
}

/*
	supported algorithms: RSA-SHA256
*/
function check_sign(str, key, alg, sig)
{
	sig = btoa(atob(sig
		.replace(/-/g, '+')
		.replace(/_/g, '/')));

	return crypto.createVerify(alg)
			.update(str)
			.verify(key, sig, 'base64');
}

/*
	supported algorithms: sha256, sha384, sha512
*/
function make_digest(str, key, alg)
{
	return crypto.createHmac(alg, key)
			.update(str)
			.digest('base64')
			.replace(/=/g, '')
			.replace(/\+/g, '-')
			.replace(/\//g, '_');
}

/*
	supported algorithms: sha256, sha384, sha512
*/
function check_digest(str, key, alg, sig)
{
	sig = btoa(atob(sig
		.replace(/-/g, '+')
		.replace(/_/g, '/')));

	const dig = crypto.createHmac(alg, key)
			.update(str)
			.digest('base64');

	return dig === sig;
}

function base64UrlEncode(str)
{
	return Buffer.from(str, 'utf8')
		.toString('base64')
		.replace(/=/g, '')
		.replace(/\+/g, '-')
		.replace(/\//g, '_');
}

function base64UrlDecode(b64e)
{
	const b64 = b64e
		.replace(/-/g, '+')
		.replace(/_/g, '/');
	return Buffer.from(b64, 'base64').toString('utf8');
}

/*
	Initialize keys
*/
function init()
{
	if (!privateKeyFile || !publicKeyFile || !secretFile) {
		if (!keydir) keydir = '.';
		keydir = (keydir.startsWith('/') ? '/' : '') + keydir.split('/').filter(d => !!d).join('/');
		fs.accessSync(keydir, fs.constants.F_OK);
	}


	// initialize KeyPair

	if (!privateKeyFile) privateKeyFile = keydir + '/private.pem';
	if (!publicKeyFile) publicKeyFile = keydir + '/public.pem';

	if (!fs.existsSync(privateKeyFile) || !fs.existsSync(publicKeyFile)) {
		const {
			privateKey,
			publicKey,
		} = crypto.generateKeyPairSync('rsa', {
			modulusLength: 2048,
			publicKeyEncoding: {
				type: "spki",
				format: "pem",
			},
			privateKeyEncoding: {
				type: "pkcs8",
				format: "pem",
			},
		});
		fs.writeFileSync(privateKeyFile, privateKey, { mode: 0o600 });
		fs.writeFileSync(publicKeyFile, publicKey, { mode: 0o644 });
	}

	fs.accessSync(privateKeyFile, fs.constants.F_OK);
	fs.accessSync(publicKeyFile, fs.constants.F_OK);
	privateKey = fs.readFileSync(privateKeyFile);
	publicKey = fs.readFileSync(publicKeyFile);


	// initialize Secret

	if (!secretFile) secretFile = keydir + '/secret.key';

	if (!fs.existsSync(secretFile)) {
		const secretKey = crypto.randomBytes(32).toString('hex');
		fs.writeFileSync(secretFile, secretKey, { mode: 0o600 });
	}

	fs.accessSync(secretFile, fs.constants.F_OK);
	secretKey = fs.readFileSync(secretFile);
}
init();


const version = '0.0.1';

const handlers = {
	HS256: {
		make: { fn: make_digest, args: [secretKey, 'sha256'] },
		check: { fn: check_digest, args: [secretKey, 'sha256'] },
	},
	HS384: {
		make: { fn: make_digest, args: [secretKey, 'sha384'] },
		check: { fn: check_digest, args: [secretKey, 'sha384'] },
	},
	HS512: {
		make: { fn: make_digest, args: [secretKey, 'sha512'] },
		check: { fn: check_digest, args: [secretKey, 'sha512'] },
	},
	RS256: {
		make: { fn: make_sign, args: [privateKey, 'RSA-SHA256'] },
		check: { fn: check_sign, args: [publicKey, 'RSA-SHA256'] },
	},
};

/*
	@param {String} alg
	@param {Object} data
*/
function newToken(data)
{
	const alg = config.alg;
	const handler = handlers[alg].make;

	const header = { typ: 'JWT', alg };
	const payload = Object.assign({}, config.payload, { exp: Math.floor(Date.now()/1000) + config.lifetime }, data);

	const segments = [];
	segments.push(base64UrlEncode(JSON.stringify(header)));
	segments.push(base64UrlEncode(JSON.stringify(payload)));
	segments.push(handler.fn(segments.join('.'), ...handler.args));

	return segments.join('.');
}

/*
	@param {String} token
*/
function getData(token)
{
	if (!token) return false;

	const segments = token?.split('.');
	if (segments.length !== 3) {
		// Invalid token structure
		return false;
	}

	try {

		const header = JSON.parse(base64UrlDecode(segments[0]));
		const payload = JSON.parse(base64UrlDecode(segments[1]));

		if (!header.alg || !Object.keys(handlers).includes(header.alg)) {
			// Invalid algorithm
			return false;
		}

		const handler = handlers[header.alg].check;

		if (!handler.fn(segments.slice(0,2).join('.'), ...handler.args, segments[2])) {
			// Invalid token
			return false;
		}

		if (payload.exp <= Date.now()/1000) {
			// Token expired
			return false;
		}

		Object.keys(config.payload).forEach(k => delete payload[k]);

		return payload;

	} catch(e) {

		// Invalid token format
	}

	return false;
}

module.exports = { version, config, newToken, getData };
