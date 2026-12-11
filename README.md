# CodeGuard

Scanner local de JavaScript para revisar o que vai entrar em um commit. O CodeGuard lê arquivos, reconhece cinco padrões de segurança e indica onde revisar o código. Cada alerta traz arquivo, linha, coluna, regra, motivo e uma sugestão de correção. A análise funciona offline depois da instalação e lê o código como texto, sem executar os arquivos do projeto.

O projeto faz parte da trilha 2 da disciplina ICC330. As regras ligam a revisão de código seguro a problemas de aplicações web, como a montagem de consultas SQL e a exposição de detalhes internos em respostas HTTP.

**Membros:**
- André Kaled Duarte Coutinho Andrade
- Gabriel Gregório dos Santos Vitor
- Lucas Melo dos Santos
- Matheus Henrique Oliveira Garcia

## Instalação e primeiro uso

Na pasta do CodeGuard, use Node.js 20 ou posterior e npm para instalar as dependências e revisar o primeiro exemplo.

```sh
npm ci
node src/codeguard.mjs scan test_cases/CG011/vulnerable.js
```

O alerta CG011 aponta a linha 9. O código envia a pilha do erro ao cliente na resposta HTTP. Compare com a versão corrigida usando `node src/codeguard.mjs scan test_cases/CG011/secure.js`. Ela registra o erro no servidor e devolve uma mensagem genérica.

## Uso antes do commit

Para disponibilizar o comando `codeguard` no seu terminal, execute `npm link` uma vez na pasta do scanner. Depois, dentro do repositório que você quer revisar, escolha os arquivos com `git add` como de costume e revise o conteúdo preparado.

```sh
codeguard scan --staged
```

O modo `--staged` lê do índice do Git a versão inteira de cada arquivo JavaScript incluído ou alterado no próximo commit. Funciona também com `git add -p`. Se você corrigir um alerta, inclua a correção com `git add` e rode o comando novamente. O scanner também pode ser chamado por um hook de pre-commit já usado pela equipe. Com o comando disponível no PATH do hook, use `codeguard scan --staged` e preserve o código de saída.

Para revisar o conteúdo atual no disco, indique arquivos ou pastas.

```sh
codeguard scan src/
codeguard scan src/login.js src/usuarios.js
codeguard scan --json src/ > revisao.json
```

A busca em pastas percorre arquivos `.js`, `.mjs`, `.cjs` e `.jsx`. Ignora links simbólicos e os diretórios `.git`, `node_modules`, `.next`, `dist`, `build` e `coverage`. Um caminho de arquivo informado diretamente deve apontar para um arquivo JavaScript regular. Use `--` antes de caminhos que começam com hífen.

| Código de saída | Como interpretar |
|---|---|
| `0` | A análise terminou sem alertas das cinco regras. O resumo informa quantos arquivos foram analisados, inclusive quando o índice está vazio. |
| `1` | A análise terminou e encontrou pelo menos um trecho para revisão. |
| `2` | A revisão ficou incompleta ou o comando é inválido. Confira os erros antes do commit. Os alertas dos arquivos que puderam ser analisados continuam no relatório. |

Com `--json`, o campo `files` conta os arquivos analisados com sucesso. Em `findings`, cada item traz `file`, `line`, `column`, `rule`, `description` e `recommendation`. Linhas e colunas começam em 1. Em `errors` ficam o caminho e o motivo de cada erro. O relatório omite trechos do código e valores de credenciais.

## Regras de revisão

| Regra | Quando aparece o alerta | O que conferir |
|---|---|---|
| **CG001 · Credencial no código** | Um nome como `API_KEY`, `clientSecret`, `accessToken` ou `senha` recebe texto fixo e preenchido. A regra cobre declarações, atribuições e propriedades de objeto, uma referência simples por `const` e valores de reserva com `\|\|` ou `??`. | Confira se o valor autentica alguém. Um nome de campo de formulário também pode parecer uma credencial. Para segredos reais, use uma configuração protegida e faça a rotação dos que já foram compartilhados. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) · [CWE-798](https://cwe.mitre.org/data/definitions/798.html) |
| **CG002 · Avaliação de código dinâmico** | O `eval` global recebe um argumento que pode variar. A regra reconhece chamadas diretas e acessos explícitos como `globalThis.eval`. Distingue um método próprio de mesmo nome e ignora argumentos identificados como fixos. | Para dados JSON, use `JSON.parse`. Quando o usuário escolhe uma operação, associe as opções permitidas a funções conhecidas. [MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/eval) · [CWE-95](https://cwe.mitre.org/data/definitions/95.html) |
| **CG003 · Valor dinâmico no SQL** | O primeiro argumento de `.query()` ou `.execute()` começa com uma operação SQL reconhecida e ganha um valor variável por interpolação ou concatenação. A regra acompanha constantes locais e reconhece SELECT, INSERT, UPDATE, DELETE, WITH, REPLACE e MERGE, inclusive após comentários iniciais. | Passe os valores como parâmetros do driver. Se um identificador de tabela ou coluna precisa variar, selecione-o de uma lista permitida. Uma consulta fixa com parâmetros separados passa pela regra. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html) · [CWE-89](https://cwe.mitre.org/data/definitions/89.html) |
| **CG005 · MD5 para senha** | `createHash("md5")` vem do módulo `crypto` do Node.js e recebe em `.update()` um valor cujo nome indica senha. Reconhece importação com alias, o hash guardado em variável local e a conversão direta da senha com `Buffer.from`. | Para armazenar senhas, use Argon2id ou scrypt com um salt exclusivo. Calcular o checksum de um arquivo tem outra finalidade e fica fora desse alerta. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [CWE-916](https://cwe.mitre.org/data/definitions/916.html) |
| **CG011 · Pilha de erro na resposta HTTP** | Um valor `.stack` associado a erro aparece no corpo de `Response`, `NextResponse`, `res.json()` ou `res.send()`. A regra reconhece objetos, templates, constantes locais e chamadas como `res.status(500).json(...)`. | Registre os detalhes no servidor e devolva uma mensagem genérica ao cliente. Usar a pilha apenas em um log fica fora da regra. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html) · [CWE-209](https://cwe.mitre.org/data/definitions/209.html) |

## Como ler a implementação

1. Em `src/codeguard.mjs` ficam o comando, a leitura dos arquivos no disco ou no índice e a saída em texto ou JSON.
2. Em `src/analisar.mjs`, o Babel transforma cada arquivo em uma árvore de sintaxe. O scanner visita declarações, atribuições, propriedades, chamadas e construções com `new`. Ao reconhecer um padrão, associa a posição do trecho à explicação da regra. [Parser](https://babeljs.io/docs/babel-parser) · [Percurso da árvore](https://babeljs.io/docs/babel-traverse)
3. Em `src/dados.mjs` ficam as condições de SQL e MD5. Em `src/revisao.mjs` ficam as de credencial, avaliação dinâmica e resposta HTTP. As funções devolvem um booleano. Para revisar uma delas, compare a condição com o par de arquivos da mesma regra em `test_cases/`.

O scanner analisa um arquivo de cada vez. Um alerta de SQL indica construção dinâmica e ainda exige conferir a origem dos dados. Funções auxiliares, bibliotecas próprias, dados vindos de outro arquivo e identificadores genéricos podem esconder um fluxo relevante. TypeScript e arquivos de template ficam fora da entrada aceita. Um resultado limpo significa que as cinco regras passaram pelos arquivos indicados no resumo.

## Casos de referência da equipe

A branch `tests` trouxe 21 pares de exemplos. Cada pasta `test_cases/CGxxx/` contém `vulnerable.js`, a variação `secure.js` e um `expected.json` com `file`, `line` e `description`. A cobertura desta versão abrange CG001, CG002, CG003, CG005 e CG011. Os demais casos documentam temas disponíveis para novas regras.

O comando `python3 test_cases/validate_cases.py` verifica a numeração contínua, a presença e a codificação dos arquivos, a diferença entre os exemplos e os três campos do gabarito. Também confere se a linha existe e tem conteúdo. Esse validador usa apenas Python 3 e verifica a estrutura dos casos. Para observar a detecção, execute o scanner sobre o par de arquivos. Ao acrescentar um caso, use o próximo número da sequência e registre no gabarito a linha que inicia a operação de interesse.

### Fontes dos casos de referência

A equipe reuniu estas referências ao criar os casos **CG007 a CG021**. Os exemplos foram adaptados para JavaScript, Node.js e Next.js, com Route Handlers e Server Actions.

Consulta original da equipe em **02/12/2026**.


| Caso | Tema | Materiais consultados |
|---|---|---|
| CG007 | IDOR e autorização no objeto | [OWASP — Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html); [OWASP — Next.js Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Nextjs_Security_Cheat_Sheet.html) |
| CG008 | Server Action sem autenticação e autorização | [OWASP — Next.js Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Nextjs_Security_Cheat_Sheet.html); [OWASP — Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) |
| CG009 | JWT sem verificação de assinatura | [OWASP — JSON Web Token Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html); [PortSwigger — JWT attacks](https://portswigger.net/web-security/jwt) |
| CG010 | Cookie de sessão sem atributos de segurança | [OWASP — Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html); [OWASP — Node.js Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html) |
| CG011 | Exposição de stack trace | [OWASP — Error Handling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html); [OWASP — Node.js Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html) |
| CG012 | Server-Side Request Forgery (SSRF) | [OWASP — Server-Side Request Forgery Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html); [OWASP — Next.js Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Nextjs_Security_Cheat_Sheet.html) |
| CG013 | Path Traversal | [OWASP — Path Traversal Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Path_Traversal_Prevention_Cheat_Sheet.html) |
| CG014 | Open Redirect | [OWASP — Unvalidated Redirects and Forwards Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html); [OWASP — Next.js Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Nextjs_Security_Cheat_Sheet.html) |
| CG015 | Mass Assignment | [OWASP — Mass Assignment Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html) |
| CG016 | Prototype Pollution | [OWASP — Prototype Pollution Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Prototype_Pollution_Prevention_Cheat_Sheet.html); [PortSwigger — Prototype pollution](https://portswigger.net/web-security/prototype-pollution) |
| CG017 | Regular Expression Denial of Service (ReDoS) | [OWASP — Denial of Service Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Denial_of_Service_Cheat_Sheet.html); [OWASP — Node.js Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html) |
| CG018 | Upload irrestrito de arquivos | [OWASP — File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html); [OWASP — Denial of Service Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Denial_of_Service_Cheat_Sheet.html) |
| CG019 | NoSQL Injection | [OWASP — NoSQL Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/NoSQL_Security_Cheat_Sheet.html) |
| CG020 | Configuração insegura de CORS | [OWASP — CORS Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/CORS_Security_Cheat_Sheet.html); [PortSwigger — Cross-origin resource sharing (CORS)](https://portswigger.net/web-security/cors) |
| CG021 | Geração insegura de tokens | [OWASP — Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html); [OWASP — Node.js Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html) |

A equipe criou **CG001 a CG006** antes desse levantamento, a partir de uma questão de prova do Feitosa. As referências usadas na implementação das cinco regras constam na seção de regras de revisão.
