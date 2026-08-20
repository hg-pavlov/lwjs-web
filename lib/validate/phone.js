'use strict';

const countries = [ 7, 8, 375, ];
const matchers = [
	new RegExp(`^(:?${countries.join('|')})[\\d]{10}$`),
];

const phoneValidator = phone => {
	const value = phone.replace(/[^\d]/g,'');
	if (matchers && matchers.length !== matchers.map(re => re.test(value)).filter(b => b).length) {
		return false;
	}
	return value;
};

module.exports = phoneValidator;
