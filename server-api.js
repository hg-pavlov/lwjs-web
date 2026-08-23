'use strict';

const http = require('node:http');

const jwt = require('./lib/jwt');
const utils = require('./lib/utils');
const ac = require('./lib/accessctl');
const settings = require('./settings.js').api;
const logger = utils.stdLogger(process.stdout.fd, process.stderr.fd);

const server_port	= settings.server.port;
const server_ip		= settings.server.ip;
const apiPath		= settings.api_path;
const urlPrefix		= settings.url_prefix;

const MAX_REQ_TO = 120 * 1000;
const MAX_CONN_CNT= 1000;
const MAX_BODY_SIZE = 1024 * 1024 * 1;


const api = new Map(), endpoints = [];
utils.listDir(apiPath, '.js').forEach(file => {
	const key = file.substring(apiPath.length).replace(/\.js$/,'');
	api.set(key, require(file));
	endpoints.push(key);
}); 


const headers = {
	'Content-Type':'application/json; charset=utf-8',
//	'Access-Control-Allow-Origin': 'http://lxc-node-js',
//	'Access-Control-Allow-Credentials': 'true',
};
const controller = (req, res) => {

	const raw = req.url;
	const qi = raw.indexOf('?');
	const url = qi < 0 ? raw : raw.slice(0,qi);

	const idata = { headers: req.headers, cookies: utils.parseCookies(req.headers.cookie) };

	if (!url.startsWith(urlPrefix)) {
		res.writeHead(400, 'Bad Request', headers);
		res.end('');
		return;
	}

	const ep = url.substring(urlPrefix.length); // .split('/').filter(el => !!el).join('/');

	const reqfrom = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
	const method = api.get(ep);
	if (method) {
		const body = [];
		let size = 0, aborted = false;
		req.on('data', chunk => {
			if (aborted) return;
			if ((size += chunk.length) > MAX_BODY_SIZE) {
				aborted = true;
				res.writeHead(413, 'Payload Too Large', headers);
				res.end(JSON.stringify({ success: false, message: 'Payload Too Large' }));
				return req.destroy();
			}
			body.push(chunk);
		});
		req.on('end', () => {
			if (aborted) return;
			try {
				const args = JSON.parse(body.length ? Buffer.concat(body).toString('utf8') : '{}') || {};

				// check access permissions
				const access_token = args?.access_token || idata?.cookies?.access; // argument has higher priority
				const userData = access_token ? jwt.getData(access_token) : null;
				args.userData = userData || ac.UserDataAnon;
				if (!ac.hasPermissions(ep, args.userData.groups || [])) {
					if (!userData) {
						// token absent or expired
						res.writeHead(401, 'Unauthorized', headers);
						res.end(JSON.stringify({ success: false, message: 'Unauthorized' }));
					} else {
						// sign is valid
						res.writeHead(403, 'Forbidden', headers);
						res.end(JSON.stringify({ success: false, message: 'Forbidden' }));
					}
					// go to auth/refresh
					return;
				}

				const odata = { code: 200, message: 'OK', headers: {}, cookies: [] };
				method.run(args, idata, odata)
				.then(result => {
					res.setHeader('Set-Cookie', odata.cookies);
					res.writeHead(odata.code, odata.message, Object.assign(odata.headers, headers));
					res.end(JSON.stringify(result));
				}).catch(error => {
					logger.err(`${reqfrom} ${ep}: ${error.stack || error}`);
					res.writeHead(500, 'Internal Server Error', headers);
					res.end(JSON.stringify({ success: false, message: 'Internal method error' }));
				});
			} catch(error) {
				if (error instanceof SyntaxError) {
					// bad request
					logger.err(`${reqfrom} ${ep}: invalid JSON, ${size} bytes, content-type: ${req.headers['content-type']}`);
					res.writeHead(400, 'Bad Request', headers);
					res.end(JSON.stringify({ success: false, message: 'Invalid parameter' }));
				} else {
					// internal error
					logger.err(`${reqfrom} ${ep}: ${error.stack || error}`);
					res.writeHead(500, 'Internal Server Error', headers);
					res.end(JSON.stringify({ success: false, message: 'Internal method error' }));
				}
			}
		});
	} else {
		res.writeHead(404, 'Not Found', headers);
		res.end(JSON.stringify({ success: false, message: 'Method not found' }));
	}
};
const server = http.createServer(controller);
server.requestTimeout = MAX_REQ_TO;
server.maxConnections = MAX_CONN_CNT;
ac.ready.then(() => {
	server.listen(server_port, server_ip);
	logger.log(`======> START API SERVER ${process.pid} <======\n${endpoints.join("\n")}\n`);
});
process.on('SIGTERM', () => {
	server.close(() => process.exit(0));
	setTimeout(() => process.exit(0), 5000).unref();
});
process.on('SIGINT', () => {});
