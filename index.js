'use strict';

const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const utils = require('./lib/utils');

const ROOT = __dirname;
const RESTART_MIN = 1000; // pause before run
const RESTART_MAX = 30000; // puse maximum
const STABLE_AFTER = 30000; // undefined state period
const STOP_TIMEOUT = 5000; // grace period
const commands = ['accessctl:reload'];

const children = new Map(); // script -> ChildProcess
let shuttingDown = false;

const broadcast = msg => {
	for (const c of children.values()) if (c.connected) c.send(msg);
};

const spawn = (script, log, delay = RESTART_MIN) => {

	const startedAt = Date.now();
	const child = cp.fork(path.join(ROOT, script), [], { cwd: ROOT, stdio: ['pipe', log.logfd, log.errfd, 'ipc'], });
	child.on('error', err => log.err(`${script}: ${err}`));
	child.on('message', msg => { if (commands.includes(msg?.cmd)) broadcast(msg); });
	child.on('exit', (code, sig) => {
		children.delete(script);
		log.log(`${script} stopped:  code: ${code}  sig: ${sig}`);
		if (shuttingDown) { log.close(); return; }
		const lived = Date.now() - startedAt;
		const wait = lived >= STABLE_AFTER ? RESTART_MIN : delay;
		log.log(`${script} restart in ${wait} ms`);
		setTimeout(() => {
			if (shuttingDown) return;
			spawn(script, log, Math.min(wait * 2, RESTART_MAX));
		}, wait);
	});

	children.set(script, child);
	return child;
};

const shutdown = sig => {
	if (shuttingDown) return;
	shuttingDown = true;
	console.log(`${sig}: stopping children...`);
	for (const child of children.values()) child.kill('SIGTERM');
	setTimeout(() => {
		for (const child of children.values()) child.kill('SIGKILL');
	}, STOP_TIMEOUT).unref();
};

fs.mkdirSync(path.join(ROOT, 'log'), { recursive: true });

const logApi = utils.fileLogger(
	path.join(ROOT, 'log/server-api.log'),
	path.join(ROOT, 'log/server-api.err')
);
const logHtml = utils.fileLogger(
	path.join(ROOT, 'log/server-html.log'),
	path.join(ROOT, 'log/server-html.err')
);


spawn('server-api.js', logApi);
spawn('server-html.js', logHtml);

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGHUP', () => {
	broadcast({ cmd: 'accessctl:reload' });
});
