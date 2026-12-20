import http from 'k6/http';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

function cadastrarPet(nomePet, tipoPet, token) {
    return http.post(
        `${BASE_URL}/pets`,
        JSON.stringify({
            name: nomePet,
            type: tipoPet
        }),
        {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        }
    )
}
 export default cadastrarPet;