'use strict';

const cp = require('node:child_process');
const utils = require('./lib/utils');


const logApi = utils.fileLogger(
	'./log/server-api.log',
	'./log/server-api.err'
);
const serverApi = cp.fork('./server-api.js', [], { stdio: ['pipe', logApi.logfd, logApi.errfd, 'ipc'] });
serverApi.on('error', (err) => {
	console.log(`SERVER API ERROR: ${err}`);
});
serverApi.on('exit', (c,s) => {
	console.log(`SERVER API exited: code: ${c} sig: ${s}`);
	logApi.log(`server api stopped: code: ${c} sig: ${s}`);
	logApi.err(`server api stopped: code: ${c} sig: ${s}`);
	logApi.close();
});


const logHtml = utils.fileLogger(
	'./log/server-html.log',
	'./log/server-html.err'
);
const serverHtml = cp.fork('./server-html.js', [], { stdio: ['pipe', logHtml.logfd, logHtml.errfd, 'ipc'] });
serverHtml.on('error', (err) => {
	console.log(`SERVER HTML ERROR: ${err}`);
});
serverHtml.on('exit', (c,s) => {
	console.log(`SERVER HTML exited: code: ${c} sig: ${s}`);
	logHtml.log(`server html stopped: code: ${c} sig: ${s}`);
	logHtml.err(`server html stopped: code: ${c} sig: ${s}`);
	logHtml.close();
});
