'use strict';

module.exports = {
	"jwt": {
		"alg": "RS256",
		"lifetime": 60*20,
		"payload": {
			"iss": "api server",
			"aud": "api server",
			"sub": "api"
		}
	},
	"api": {
		"api_path": __dirname + "/api/",
		"url_prefix": "/api/",
		"server": {
			"ip": "127.0.0.1",
			"port": 9000
		},
	},
	"html": {
		"html_path": __dirname + "/html/",
		"api_path": __dirname + "/api/",
		"url_prefix": "/",
		"server": {
			"ip": "127.0.0.1",
			"port": 8000
		},
	},
	"storage": {
	}
};
