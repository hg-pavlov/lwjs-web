'use strict';

const utils = require('../../lib/utils');

const validators = new Map();
const validatorsPath = __dirname;

utils.listDir(__dirname).forEach(file => {
	if (file !== __filename) {
		const key = file.substring(validatorsPath.length+1).replace(/\.js$/,'');
		validators.set(key, require(file));
	}
});


const validate = module.exports;

validate.all = (fields) => {
	const params = {}, errors = [];
	for (const f in fields) {
		if (!fields.hasOwnProperty(f)) continue;
		const validator = validators.get(f);
		let value = fields[f]?.trim(), error;
		if (validator) {
			value = validator(value);
			if (!value) errors.push(f);
		}
		params[f] = value;
	}
	return { params, errors };
};
