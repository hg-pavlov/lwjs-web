'use strict';

const http = require('node:http');
const settings = require('../../settings');

class Request
{
	constructor({ ip, port }, path)
	{
		this.path = path;
		this.options = {
			hostname: ip,
			port: port,
		};
	}

	request(method, path, data)
	{
		path = this.path + path;
		const options = Object.assign({}, this.options, { method, path });

		return new Promise((resolve, reject) => {
			const req = http.request(options, (res) => {
				const response = [];
				res.on('data', (d) => {
					response.push(d);
				});
				res.on('end', () => {
					try {
						const json = JSON.parse(Buffer.concat(response).toString('utf8')||{});
						resolve({
							request: { method, path, data },
							code: res.statusCode,
							headers: res.headers,
							response: json,
						});
					} catch(e) {
						reject(e);
					}
				});
			});
			req.on('error', (e) => {
				reject(e);
			});

			if (typeof data === 'object') data = JSON.stringify(data);
			else if (typeof data === 'undefined') data = 'undefined';

			if (data) req.write(data);
			req.end();
		});
	}

	get(path)
	{
		return this.request('GET', path);
	}

	post(path, data)
	{
		return this.request('POST', path, data);
	}
}

const api = new Request(settings.api.server, settings.api.url_prefix);

module.exports = { api };
