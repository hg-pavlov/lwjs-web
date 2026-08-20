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


const api = new Map(), endpoints = [];
utils.listDir(apiPath).forEach(file => {
	const key = file.substring(apiPath.length).replace(/\.js$/,'');
	api.set(key, require(file));
	endpoints.push(key);
}); 

logger.log(`======> START API SERVER ${process.pid} <======\n${endpoints.join("\n")}\n`);


const headers = {
	'Content-Type':'application/json; charset=utf-8',
//	'Access-Control-Allow-Origin': 'http://lxc-node-js',
//	'Access-Control-Allow-Credentials': 'true',
};
const controller = (req, res) => {

	const idata = { headers: req.headers, cookies: utils.parseCookies(req.headers.cookie) };

	const url = req.url;
	const ep = url.substring(urlPrefix.length); // .split('/').filter(el => !!el).join('/');

	const method = api.get(ep);
	if (method) {
		const body = [];
		req.on('data', chunk => body.push(chunk));
		req.on('end', () => {
			try {
				const args = JSON.parse(body.length ? Buffer.concat(body).toString('utf8') : '{}') || {};


				// check access permissions
				const access_token = args?.access_token || idata?.cookies?.access; // argument has higher priority
				args.userData = access_token ? jwt.getData(access_token) || ac.UserDataAnon : ac.UserDataAnon;
				if (!ac.hasPermissions(ep, args.userData.groups)) {
					if (!access_token) {
						res.writeHead(401, 'Unauthorized', headers);
						res.end(JSON.stringify({ success: false, message: 'Unauthorized' }));
					} else {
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
					logger.err(error);
					res.writeHead(500, 'Internal Server Error', headers);
					res.end(JSON.stringify({ success: false, message: 'Internal method error' }));
				});
			} catch(error) {
				logger.err(error);
				logger.err(Buffer.concat(body).toString('utf8'));
				res.writeHead(500, 'Internal Server Error', headers);
				res.end(JSON.stringify({ success: false, message: 'Invalid parameter' }));
			}
		});
	} else {
		res.writeHead(404, 'Not Found', headers);
		res.end(JSON.stringify({ success: false, message: 'Method not found' }));
	}
};
http
.createServer(controller)
.listen(server_port, server_ip);
