'use strict';

const matchers = [
	/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
//	/^(?!.*?(google\.com|gmail\.com|outlook\.com|microsoft\.com|apple\.com).*$)/g,
];

const forbidden = [
	'google.com',
	'gmail.com',
	'microsoft.com',
	'outlook.com',
	'apple.com',
];

const emailValidator = email => {
	const value = email.trim().toLowerCase();
	if (matchers && matchers.length !== matchers.map(re => re.test(value)).filter(b => b).length) {
		return false;
	} else if (forbidden.map(value.includes.bind(value)).filter(e => e).length) {
		return false;
	}
	return value;
};

module.exports = emailValidator;
