'use strict';


const api_headers = {
	"Content-Type": "application/json; charset=utf-8",
};
const api_req = async (method, data) => {

	const out = { success: false, message: '', data: {} };
	const req = {
		headers: api_headers,
		method: data ? 'POST' : 'GET',
		body: data ? JSON.stringify(data) : null,
	};

	try {
		let resp = await fetch(`/api/${method}`, req);
		switch (resp.status) {
			case 200:
				return resp.json();
			case 401:
				if (!['auth/login','auth/refresh','auth/logout'].includes(method)) {
					const ref = await api_req('auth/refresh');
					if (ref.success) {
						return api_req(method, data);
					}
					window.location = '/auth/login';
				}
				return resp.json();
			case 403:
				return resp.json();
			default:
				return out;
		}
	} catch(error) {
		out.message = error.message;
		out.data.error = error;
		return out;
	}
};
const api = {};
['auth/login','auth/refresh','auth/logout',
'me/get','user/list'].forEach(k => api[k] = api_req.bind(api, k)); 



document.addEventListener('DOMContentLoaded', e => {

const form = document.querySelector('form.form-login');
if (form) {

	const inputName = form.querySelector('input[name=login].input-text');
	inputName.addEventListener('input', evt => {
		console.log('name',inputName.value);
	});

	const inputPass = form.querySelector('input[name=password].input-pass');
	inputPass.addEventListener('input', evt => {
		console.log('pass',inputPass.value);
	});

	form.addEventListener('submit', evt => {
		evt.preventDefault();
		const formData = new FormData(form);
		const jsonData = Object.fromEntries(formData.entries());
		api['auth/login'](jsonData)
		.then(resp => {
			if (resp.success)
				window.location = '/me/';
		})
		.catch(error => {
			console.log(error);
		});
	});
}



const fillFields = (element, data) => {
	element.querySelectorAll('[api_field]')
	.forEach(elItem => {
		const field = elItem.getAttribute('api_field');
		const value = data[field];
		if (Array.isArray(value)) {
			const tpl = elItem.querySelector('[api_tpl]');
			value.map((v,i) => {
				const clone = tpl.cloneNode(true);
				clone.removeAttribute('api_tpl');
				clone.setAttribute('api_item',i);
				fillFields(clone, v);
				elItem.appendChild(clone);
			});
		} else if (value) {
			switch (typeof value) {
				case 'string':
					elItem.innerHTML = value;
					break;
				case 'object':
					fillFields(elItem, value);
					break;
				default:
					//console.log(field, data);
			}
		}
	});
}

const apiList = document.querySelectorAll('[api]');
if (apiList) {
	const apiMethods = new Map();
	apiList.forEach(element => {
		const [apimethod, field] = element.getAttribute('api').split(':');
		apiMethods.getOrInsert(apimethod, []).push({ element, field });
	});
	apiMethods.forEach((items, method) => {
		api[method]()
		.then(resp => {
			items.forEach(({ element, field }) => {
				fillFields(element, resp[field]);
			});
		})
		.catch(error => {
			console.log(method,error);
		});
	});
}

});
