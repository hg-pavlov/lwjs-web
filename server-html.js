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

const MAX_REQ_TO = 120 * 1000;
const MAX_CONN_CNT= 1000;
const MAX_BODY_SIZE = 1024 * 1024 * 1;


const pages = new Map(), urls = [];
utils.listDir(pagesPath, '.html').forEach(html => {
	const key = html.substring(pagesPath.length).replace(/\.html$/,'');
	const page = fs.readFileSync(html); // Buffer
	/**
	 * page permissions:
	 *
	 * <!--@perm user/list,user/get-->
	 * <!DOCTYPE html>
	 * ...
	 */
	const m = page.subarray(0,1024).toString('utf8').match(/<!--\s*@perm\s+([^>]*?)\s*-->/);
	const perms = m ? m[1].split(',').map(s => s.trim()).filter(Boolean) : [];
	pages.set(key, { page, perms });
	urls.push(key);
}); 


const headers = {
	'Content-Type':'text/html; charset=utf-8',
};
const controller = (req, res) => {

	const raw = req.url;
	const qi = raw.indexOf('?');

	const idata = {
		headers: req.headers,
		cookies: utils.parseCookies(req.headers.cookie),
		params: utils.parseQueryParams(raw),
	};
	const odata = { code: 200, message: 'OK', headers: {}, body: '' };

	let pageKey;
	try {
		pageKey = decodeURIComponent(qi < 0 ? raw : raw.slice(0,qi)).substring(urlPrefix.length);
	} catch(e) {
		res.writeHead(400, 'Bad Request', headers);
		res.end(pages.get('error/400')?.page || '');
		return;
	}

	if (pageKey === 'index' || pageKey.endsWith('/index')) {
		odata.code = 301;
		odata.message = 'Moved Permanently';
		odata.headers['Location'] = urlPrefix + pageKey.slice(0,-5);
		pageKey = 'error/301';
	} else if (!pageKey || pageKey.endsWith('/')) {
		pageKey += 'index';
	}

	const pagebody = pages.get(pageKey);
	if (pagebody) {
		const { page, perms } = pagebody;
		odata.body = page;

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
				if (!perms.every(p => ac.hasPermissions(p, args.userData.groups || []))) {
					if (!userData) {
						odata.code = 401; odata.message = 'Unauthorized'; odata.body = pages.get('error/401')?.page || '';
					} else {
						odata.code = 403; odata.message = 'Forbidden'; odata.body = pages.get('error/403')?.page || '';
					}
				}
				res.writeHead(odata.code, odata.message, Object.assign(odata.headers, headers));
				res.end(odata.body);
			} catch(error) {
				logger.err(error);
				res.writeHead(500, 'Internal Server Error', headers);
				res.end(pages.get('error/500')?.page || '');
			}
		});
	} else {
		res.writeHead(404, 'Not Found', headers);
		res.end(pages.get('error/404')?.page || '');
	}
};
const server = http.createServer(controller);
server.requestTimeout = MAX_REQ_TO;
server.maxConnections = MAX_CONN_CNT;
ac.ready.then(() => {
	server.listen(server_port, server_ip);
	const pub = urls.filter(k => !pages.get(k).perms.length);
	logger.log(`======> START HTML SERVER ${process.pid} <======\n${urls.join("\n")}\n`);
	logger.log(`public pages (${pub.length}): ${pub.join(', ')}\n`);
});
process.on('SIGTERM', () => {
	server.close(() => process.exit(0));
	setTimeout(() => process.exit(0), 5000).unref();
});
process.on('SIGINT', () => {});
