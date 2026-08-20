'use strict';

//(function(){

const apiUrl = '/api';

const apiReqPost = (method, data) => {
	return fetch(apiUrl + method,{
		method: 'POST',
		body: JSON.stringify(data),
	});
};
const apiReqGet = (method) => {
	return fetch(apiUrl + method);
};

const user = { fullname: 'Новый пользователь по JS', email: 'test111@email.me', phone: '79990000000', password: '11112222', password2:'11112222-' };

const test_post = async (method, data) => {
	console.log(`test POST ${method} ${data}\n`);
	const resp = await apiReqPost(method, data);
	console.log(resp.success, resp);
	return resp;
};
const test_get = async (method) => {
	console.log(`test GET ${method}\n`);
	const resp = await apiReqGet(method);
	console.log(resp.success, resp);
	return resp;
};

const test_login_fail = async () => test_post('/auth/login', {});
const test_login_success = async () => test_post('/auth/login', { login: 'test111@email.me', password: '12345' });
const test_refresh = async () => test_post('/auth/refresh', null);
const test_user_list = async () => test_get('/user/list');
const test_user_list2 = async () => test_post('/user/list', { limit: 10, offset: 4, sortby: 'id', sortdir: 'asc' });
const test_user_list3 = async () => test_post('/user/list', { limit: 10, offset: 10, sortby: 'createdon', sortdir: 'DESC' });
const test_user_by = async () => test_post('/user/get', { id: 29 });

//})();
