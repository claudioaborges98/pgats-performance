# Testes de performance com k6

Projeto de testes de carga utilizando [k6](https://k6.io/) para validar uma API local, além de cenários de demonstração contra o QuickPizza e execução no Grafana Cloud k6.

## Estrutura do projeto

```text
.
|-- fixtures/
|   `-- massaDeDados.json       # Massa de dados de pets
|-- helpers/
|   |-- requests/
|   |   |-- login.js            # Request de autenticacao
|   |   `-- postPets.js         # Request de cadastro de pets
|   `-- utils/
|       `-- utils.js            # Funcoes reutilizaveis para cada executor
|-- tests/
|   |-- test.js                 # Teste principal da API local
|   |-- test2.js                # Modelos fechado e aberto
|   `-- testCloud.js            # Execucao distribuida no k6 Cloud
|-- html-report.html            # Relatorio HTML existente
`-- README.md
```

## Requisitos

- k6 instalado e disponível no `PATH`
- API local disponível em `http://localhost:3000`
- Usuário válido para autenticação
- Acesso ao Grafana k6 Cloud apenas para `testCloud.js`

## Como executar

Execute o teste principal da API local:

```powershell
k6 run tests/test.js
```

Informe uma URL e credenciais diferentes por meio de variáveis de ambiente:

```powershell
$env:BASE_URL="http://localhost:3000"
$env:LOGIN_USERNAME="tiago"
$env:LOGIN_PASSWORD="123456"
k6 run tests/test.js
```

Execute o arquivo com os cenários fechados e abertos:

```powershell
k6 run tests/test2.js
```

Execute no k6 Cloud após autenticação:

```powershell
k6 cloud tests/testCloud.js
```

Para gerar um relatório HTML:

```powershell
k6 run --out web-dashboard=export=html-report.html tests/test.js
```

## API utilizada no teste principal

| Operação | Método | Endpoint |
|---|---|---|
| Login | `POST` | `/login` |
| Cadastro de pet | `POST` | `/pets` |
| Consulta de usuários | `GET` | `/users` |

## Conceitos aplicados

### 1. Rampup e Rampdown (`stages`)

Em [tests/test.js](tests/test.js), o executor baseado em VUs usa `stages` para aumentar gradualmente a carga de 2 para 5 VUs e reduzir até 0 VUs:

- Ramp-up: 5 segundos até 2 VUs e mais 10 segundos até 5 VUs
- Período de carga: 5 VUs
- Ramp-down: 5 segundos até 0 VUs

Em [tests/test2.js](tests/test2.js), `ramping-vus` repete esse comportamento para o modelo fechado. `ramping-arrival-rate` aplica ramp-up e ramp-down ao throughput do modelo aberto.

### 2. Think Time (`sleep`)

O teste principal aguarda 500 ms após cada chamada em [tests/test.js](tests/test.js), simulando tempo de reflexão entre operações. O [tests/test2.js](tests/test2.js) e o [tests/testCloud.js](tests/testCloud.js) utilizam `sleep(1)`.

### 3. Checks

Os checks validam o comportamento HTTP:

- Login: status 200 em `setup`
- Cadastro de pet: status 201
- Consulta de usuários: status 200
- Cenários QuickPizza: status 200

Os checks são registrados por `check(...)` e também são considerados pelos thresholds do k6.

### 4. Thresholds

Os critérios de aprovação estão configurados na propriedade `thresholds` dos arquivos de teste:

- [tests/test.js](tests/test.js): menos de 5% de requisições com falha, mais de 95% de checks aprovados e percentil 95 das duas operações principais abaixo de 1000 ms
- [tests/test2.js](tests/test2.js): menos de 5% de falhas e mais de 95% de checks aprovados
- [tests/testCloud.js](tests/testCloud.js): menos de 5% de falhas e mais de 95% de checks aprovados

As métricas customizadas `post_pets_rate` e `get_users_rate` também exigem taxa de sucesso superior a 95%.

### 5. Geração dinâmica de dados únicos

Em [tests/test.js](tests/test.js), o nome do pet combina um registro externo com informações da execução:

- Nome base selecionado da massa
- ID do VU
- Número da iteração
- Timestamp atual

Essa composição reduz significativamente a possibilidade de duplicidade e atende ao requisito de não cadastrar o mesmo pet repetidamente.

### 6. Reaproveitamento de dados entre requests

A função `setup()` em [tests/test.js](tests/test.js) executa o login antes da fase principal. Ela valida o status da resposta e retorna o token JWT. O token é reutilizado em:

- `POST /pets`, por meio de [helpers/requests/postPets.js](helpers/requests/postPets.js)
- `GET /users`

O header `Authorization: Bearer <token>` evita novo login em todas as iterações.

### 7. Variáveis de ambiente

[tests/test.js](tests/test.js), [helpers/requests/login.js](helpers/requests/login.js) e [helpers/requests/postPets.js](helpers/requests/postPets.js) leem `BASE_URL` por `__ENV`. O teste principal também aceita:

- `LOGIN_USERNAME`
- `LOGIN_PASSWORD`

Quando as variáveis não existem, o projeto utiliza valores padrão. Em [tests/test2.js](tests/test2.js) e [tests/testCloud.js](tests/testCloud.js), `BASE_URL` permite alterar o destino da requisição.

### 8. Massa externa e `SharedArray` (Data Driven Test)

[fixtures/massaDeDados.json](fixtures/massaDeDados.json) contém 50 registros de pets com nome e tipo.

No teste principal, `SharedArray` lê esse arquivo uma vez e disponibiliza os dados compartilhados aos VUs:

```javascript
const pets = new SharedArray('pets', () =>
  JSON.parse(open('../fixtures/massaDeDados.json'))
);
```

Cada iteração seleciona aleatoriamente um registro e usa seu nome e tipo no cadastro.

### 9. Uso da função `setup`

Em [tests/test.js](tests/test.js), `setup()` realiza ações executadas uma vez antes das iterações:

1. Lê as credenciais das variáveis de ambiente ou usa os valores padrão
2. Executa o login
3. Valida o status da resposta
4. Extrai o token
5. Disponibiliza o token para todas as iterações por meio do parâmetro `data`

Se o login falhar, `setup()` lança um erro e interrompe o teste.

### 10. Métricas customizadas

O teste principal cria métricas em [tests/test.js](tests/test.js):

| Métrica | Tipo | Uso |
|---|---|---|
| `post_pets_duration` | Trend | Tempo das requisições `POST /pets` |
| `post_pets_counter` | Counter | Quantidade de cadastros enviados |
| `post_pets_rate` | Rate | Taxa de cadastros com status 201 |
| `post_pets_gauge` | Gauge | Tamanho da resposta do cadastro |
| `get_users_duration` | Trend | Tempo das consultas `GET /users` |
| `get_users_counter` | Counter | Quantidade de consultas enviadas |
| `get_users_rate` | Rate | Taxa de consultas com status 200 |
| `get_users_gauge` | Gauge | Tamanho da resposta da consulta |

### 11. Modelo fechado

O modelo fechado mantém ou varia o número de usuários virtuais independentemente da frequência das requisições:

- [tests/test.js](tests/test.js): VUs controlados por `stages`
- [tests/test2.js](tests/test2.js): cenários `shared-iterations`, `per-vu-iterations`, `constant-vus` e `ramping-vus`
- [tests/testCloud.js](tests/testCloud.js): 10 VUs fixos por 30 segundos

Nesse modelo, a quantidade de VUs ou iterações determina o volume de carga.

### 12. Modelo aberto

O modelo aberto controla o ritmo de chegada das iterações:

- `constant-arrival-rate`: 5 iterações por segundo durante 30 segundos
- `ramping-arrival-rate`: inicia em 2 iterações por segundo, sobe até 20 e depois volta a 0

Esses cenários estão definidos em [tests/test2.js](tests/test2.js). O k6 mantém o throughput configurado e ajusta a quantidade de VUs dentro dos limites de pré-alocação.

### 13. Modularização

O código de autenticação e cadastro foi separado em módulos reutilizáveis:

- [helpers/requests/login.js](helpers/requests/login.js): monta e executa `POST /login`
- [helpers/requests/postPets.js](helpers/requests/postPets.js): monta e executa `POST /pets`

O arquivo principal importa essas funções e concentra a configuração, setup, métricas e iterações. Isso permite alterar endpoints ou parâmetros HTTP sem duplicar o código de requests.

A configuração dos cenários do [tests/test2.js](tests/test2.js) foi modularizada em [helpers/utils/utils.js](helpers/utils/utils.js). Cada tipo de executor possui uma função independente que pode ser chamada individualmente em qualquer teste:

```javascript
import {
  sharedIterationsOptions,
  perVuIterationsOptions,
  constantVUsOptions,
  rampingVUsOptions,
  constantArrivalRateOptions,
  rampingArrivalRateOptions
} from '../helpers/utils/utils.js';

export const options = {
  scenarios: {
    ...sharedIterationsOptions(10, 100),
    ...perVuIterationsOptions(10, 10),
    ...constantVUsOptions(10, '30s'),
    ...rampingVUsOptions(0, [
      { duration: '10s', target: 10 },
      { duration: '10s', target: 20 },
      { duration: '10s', target: 0 }
    ]),
    ...constantArrivalRateOptions('30s', 5, '1s', 10, 20),
    ...rampingArrivalRateOptions(2, '1s', 10, [
      { duration: '5s', target: 10 },
      { duration: '10s', target: 20 },
      { duration: '5s', target: 0 }
    ])
  }
};
```

As funções podem ser importadas e usadas separadamente. O último parâmetro opcional de cada função permite definir um nome personalizado para o cenário.

## Cenário completo aplicado no teste principal

No fluxo de [tests/test.js](tests/test.js):

1. A configuração define ramp-up, carga e ramp-down.
2. `setup()` realiza login uma vez e obtém o token.
3. O teste carrega a massa externa por `SharedArray`.
4. Cada VU cria um nome único de pet.
5. O cadastro usa o token do login.
6. `sleep` representa o think time.
7. `check` valida os status HTTP.
8. As métricas customizadas registram duração, quantidade, taxa e tamanho das respostas.
9. Os thresholds determinam se a execução passou ou falhou.
