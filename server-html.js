'use strict';

const http = require('node:http');
const fs = require('node:fs');

const jwt = require('./lib/jwt');
const utils = require('./lib/utils');
const ac = require('./lib/accessctl');
const settings = require('./settings.js').html;
const logger = utils.stdLogger(process.stdout.fd, process.stderr.fd);

const server_port	= settings.server.port;
const server_ip		= settings.server.ip;
const apiPath		= settings.api_path;
const pagesPath		= settings.html_path;
const urlPrefix		= settings.url_prefix;


const pages = new Map(), urls = [];
utils.listDir(pagesPath, '.html').forEach(page => {
	const key = page.substring(pagesPath.length).replace(/\.html$/,'');
	pages.set(key, fs.readFileSync(page,'utf8'));
	urls.push(key);
}); 
logger.log(`======> START HTML SERVER ${process.pid} <======\n${urls.join("\n")}\n`);


const headers = {
	'Content-Type':'text/html; charset=utf-8',
};
const controller = (req, res) => {

	const idata = {
		headers: req.headers,
		cookies: utils.parseCookies(req.headers.cookie),
		params: utils.parseQueryParams(req.url),
	};
	const odata = { code: 200, message: 'OK', headers: {} };

	const url = req.url.replace(/\?.*$/,'');
	let pageKey = url.substring(urlPrefix.length);

	if (pageKey.endsWith('/index')) {
		odata.code = 301;
		odata.message = 'Moved Permanently';
		odata.headers['Location'] = urlPrefix + pageKey.replace(/\/index/,'/');
		pageKey = 'error/301';
	} else if (!pageKey || pageKey.endsWith('/')) {
		pageKey += 'index';
	}

	const page = pages.get(pageKey);
	if (page) {
		const body = [];
		req.on('data', chunk => body.push(chunk));
		req.on('end', () => {
			try {
				const args = JSON.parse(body.length ? Buffer.concat(body).toString('utf8') : '{}') || {};


				// check access permissions
				const access_token = args?.access_token || idata?.cookies?.access; // argument has higher priority
				args.userData = access_token ? jwt.getData(access_token) || ac.UserDataAnon : ac.UserDataAnon;
				const permissions = ac.getPermissions(args.userData.groups);
				if (permissions !== true) {
				/*TODO
					get needed permissions for page access
					and check user permissions

					const neededPermissions = ['auth/login','me/profile',...];
					if (permissions.filter(p => neededPermissions.includes(p)).length !== neededPermissions.length) {
						if (access_token) {
							res.writeHead(401, 'Unauthorized', headers);
							res.end(JSON.stringify({ success: false, message: 'Unauthorized' }));
						} else {
							res.writeHead(403, 'Forbidden', headers);
							res.end(JSON.stringify({ success: false, message: 'Forbidden' }));
						}
						return;
					}
				*/
				} /* else superuser full access */


				res.writeHead(odata.code, odata.message, Object.assign(odata.headers, headers));
				res.end(page);
			} catch(error) {
				logger.err(error);
				res.writeHead(500, 'Internal Server Error', headers);
				res.end(pages.get('error/500'));
			}
		});
	} else {
		res.writeHead(404, 'Not Found', headers);
		res.end(pages.get('error/404'));
	}
};
http
.createServer(controller)
.listen(server_port, server_ip);
