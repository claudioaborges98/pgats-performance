import http from 'k6/http';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

function realizarLogin(usuario, senha) {
    return http.post(
        `${BASE_URL}/login`,
        JSON.stringify({
            username: usuario,
            password: senha
        }),
        {
            headers: { 'Content-Type': 'application/json' }
        }
    );
}

export default realizarLogin;