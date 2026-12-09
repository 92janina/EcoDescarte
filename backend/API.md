# API REST do EcoDescarte

Documentação da API implementada em Node.js, Express e MySQL.

## Base e formato

- Base local: `http://localhost:3000/api`
- As rotas recebem e retornam JSON.
- O frontend local permitido por padrão é `http://localhost:5173`. Para mudar isso, configure `FRONTEND_ORIGINS` no `.env` do backend; aceite mais de uma origem separando-as por vírgula.
- Rotas protegidas recebem `Authorization: Bearer <token>`.
- O token emitido no cadastro e no login expira em 8 horas.

## Executar localmente

1. Na pasta `backend`, copie `.env.example` para `.env` e configure os dados do MySQL e uma `JWT_SECRET` aleatória com pelo menos 32 bytes.
2. Para criar um banco novo, execute `database/schema.sql` no MySQL.
3. Se o banco já existia antes dos campos visuais das categorias, execute uma vez `database/migrations/001_categoria_aparencia.sql`.
4. Na raiz do projeto, rode `npm run dev`; ou, dentro de `backend`, rode `npm run dev`.

Para criar o primeiro administrador, execute `npm run admin:create` na raiz ou na pasta `backend`. O comando pede os dados no terminal e oculta a senha digitada. Se o e-mail já estiver cadastrado, essa conta será promovida a admin e terá nome e senha atualizados.

## Saúde

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/health` | Público | Confirma que a API está respondendo. |
| `GET` | `/health/db` | Público | Confirma que a API consegue consultar o MySQL. |

Exemplo de resposta de `GET /health/db`:

```json
{
  "status": "ok",
  "banco": "conectado"
}
```

## Autenticação

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `POST` | `/auth/register` | Público | Cria uma conta de cidadão. O perfil não é recebido do cliente. |
| `POST` | `/auth/login` | Público | Autentica e emite um token. |
| `GET` | `/auth/me` | Autenticado | Retorna a conta associada ao token. |

### Cadastro — `POST /auth/register`

```json
{
  "nome": "Ana da Silva",
  "email": "ana@example.com",
  "senha": "uma-senha-de-teste"
}
```

Nome: 2 a 120 caracteres. E-mail: válido, até 150 caracteres. Senha: mínimo de 6 caracteres e máximo de 128 bytes. O backend normaliza o e-mail para minúsculas e sempre define o perfil como `cidadao`.

Resposta `201 Created`:

```json
{
  "usuario": {
    "id": 12,
    "nome": "Ana da Silva",
    "email": "ana@example.com",
    "perfil": "cidadao"
  },
  "token": "<jwt>"
}
```

### Login — `POST /auth/login`

```json
{
  "email": "ana@example.com",
  "senha": "uma-senha-de-teste"
}
```

Resposta `200 OK`: `{ "usuario": { ... }, "token": "<jwt>" }`.

### Conta autenticada — `GET /auth/me`

Envie o token Bearer. Resposta `200 OK`: `{ "usuario": { "id": 12, "nome": "Ana da Silva", "email": "ana@example.com", "perfil": "cidadao" } }`.

## Categorias de resíduos

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/categorias` | Público | Lista categorias; aceita filtro opcional `q` por nome ou descrição. |
| `POST` | `/categorias` | Admin | Cria categoria. |
| `PUT` | `/categorias/:id` | Admin | Atualiza todos os campos da categoria. |
| `DELETE` | `/categorias/:id` | Admin | Exclui se não estiver vinculada a pontos ou descartes. |

Campos para `POST` e `PUT`:

```json
{
  "nome": "Vidro",
  "descricao": "Garrafas e potes de vidro.",
  "dica": "Lave os recipientes e embale cacos com segurança.",
  "icone": "vidro",
  "cor": "#059669",
  "borda": "#10b981"
}
```

`dica` também pode ser enviada como `orientacao_descarte`. Ícones aceitos: `papel`, `vidro`, `plastico`, `metal`, `quimico`, `textil`, `pilhas`, `lampadas`, `eletronicos`, `oleo`, `organico` e `misto`. As cores devem usar o formato hexadecimal `#RRGGBB`.

As respostas de categoria incluem `id`, `nome`, `descricao`, `orientacao_descarte`, `icone`, `cor`, `borda` e `dica` (alias de `orientacao_descarte`). A listagem retorna um array; criação retorna `201 Created` e atualização `200 OK`.

A exclusão retorna `204 No Content`. Se a categoria estiver associada a um ponto ou descarte, retorna `409 Conflict`.

## Pontos de coleta

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/pontos` | Público | Lista pontos ativos. |
| `GET` | `/pontos/:id` | Público | Consulta um ponto ativo. |
| `POST` | `/pontos` | Admin | Cadastra ponto e materiais aceitos. |
| `PUT` | `/pontos/:id` | Admin | Atualiza dados e substitui os materiais aceitos. |
| `DELETE` | `/pontos/:id` | Admin | Desativa o ponto, preservando o histórico associado. |

Filtros opcionais de `GET /pontos`: `categoriaId`, `cidade`, `uf` e `q` (busca por nome, logradouro, bairro ou cidade).

Exemplo de corpo para `POST` e `PUT`:

```json
{
  "nome": "Ecoponto Centro",
  "cep": "90020-020",
  "logradouro": "Rua de Exemplo",
  "numero": "100",
  "complemento": "Sala 2",
  "bairro": "Centro",
  "cidade": "Porto Alegre",
  "uf": "RS",
  "lat": -30.0346,
  "lng": -51.2177,
  "horario": "Seg a sex, 9h às 17h",
  "telefone": "(51) 3000-0000",
  "materiaisIds": [1, 4]
}
```

O CEP deve conter 8 dígitos (com ou sem hífen). `lat` e `lng` são opcionais, mas devem ser enviados juntos quando informados; também são aceitos como `latitude` e `longitude`. O horário pode ser enviado como `horario` ou `horario_funcionamento`. Os materiais podem ser enviados como `materiaisIds` ou `categoriaIds`; informe pelo menos um ID existente.

As respostas incluem endereço formatado, `lat`, `lng`, `materiais` e `categoriaIds`. A listagem retorna um array de pontos ativos. A exclusão lógica retorna `204 No Content`; pontos inativos deixam de aparecer nas consultas públicas.

## Descartes pessoais

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/descartes` | Autenticado | Lista o histórico do usuário do token. |
| `POST` | `/descartes` | Autenticado | Registra um descarte para o usuário do token. |
| `DELETE` | `/descartes/:id` | Autenticado | Exclui um registro pertencente ao usuário do token. |

Exemplo de `POST /descartes`:

```json
{
  "ponto_id": 1,
  "categoria_id": 4,
  "quantidade_estimada": "1 sacola",
  "data_descarte": "2026-12-08",
  "observacao": "Materiais limpos e separados."
}
```

Também são aceitos `quantidade` no lugar de `quantidade_estimada` e `data` no lugar de `data_descarte`. Quantidade: 1 a 60 caracteres. Observação: até 250 caracteres. A data deve ser válida no formato `AAAA-MM-DD` e não pode ser futura no fuso de São Paulo.

O ponto precisa estar ativo e aceitar a categoria. O usuário é sempre obtido do token; campos de usuário enviados no corpo são ignorados. A criação retorna `201 Created` com os dados do registro. A listagem retorna um array com categoria, ponto, quantidade e data. A exclusão retorna `204 No Content`.

## Dashboard administrativo

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/admin/dashboard` | Admin | Retorna totais e descartes agrupados por categoria. |

Resposta inclui `totais` (`pontos`, `categorias`, `cidadaos`, `descartes`) e `distribuicaoPorCategoria`, com ID, nome, ícone, cor, quantidade e percentual.

## Códigos de resposta

- `200 OK`: consulta ou atualização concluída.
- `201 Created`: cadastro concluído.
- `204 No Content`: exclusão ou desativação concluída.
- `400 Bad Request`: dados inválidos ou combinação de ponto/categoria não permitida.
- `401 Unauthorized`: token ausente/inválido/expirado ou credenciais inválidas.
- `403 Forbidden`: usuário sem perfil de administrador ou origem não permitida pelo CORS.
- `404 Not Found`: recurso não encontrado.
- `409 Conflict`: e-mail/nome duplicado ou categoria vinculada a outros registros.
- `500 Internal Server Error`: erro inesperado no servidor ou no banco.

Os erros tratados pela API retornam JSON no formato `{ "mensagem": "..." }`.
