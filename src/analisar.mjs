import { parse } from "@babel/parser";
import babelTraverse from "@babel/traverse";
import { extname } from "node:path";
import { sqlDinamico, md5Senha } from "./dados.mjs";
import { segredoLiteral, evalDinamico, pilhaNaResposta } from "./revisao.mjs";

const traverse = babelTraverse.default;

const regras = {
  CG001: [
    "Um nome de credencial recebe um valor fixo no código.",
    "Leia a credencial de uma configuração protegida. Se o valor já foi compartilhado, faça a rotação.",
  ],
  CG002: [
    "eval recebe uma expressão cujo conteúdo pode variar em tempo de execução.",
    "Se a entrada é JSON, use JSON.parse. Para escolher uma operação, use uma lista explícita de funções permitidas.",
  ],
  CG003: [
    "O texto de uma consulta SQL inclui um valor dinâmico.",
    "Use os parâmetros do driver para os valores e uma lista de nomes permitidos para identificadores dinâmicos.",
  ],
  CG005: [
    "Um hash MD5 recebe um valor identificado como senha.",
    "Para armazenar senhas, use Argon2id ou scrypt com um salt exclusivo por senha.",
  ],
  CG011: [
    "O corpo da resposta HTTP inclui uma pilha de erro que pode revelar detalhes internos.",
    "Registre os detalhes no servidor e envie ao cliente uma mensagem genérica.",
  ],
};

export function analisar(file, codigo) {
  const extensao = extname(file).toLowerCase();
  const tipo = { ".cjs": "commonjs", ".mjs": "module" }[extensao] ?? "unambiguous";
  const arvore = parse(codigo, {
    sourceType: tipo,
    plugins: ["jsx"],
    attachComment: false,
  });
  const achados = [];
  function informar(path, rule) {
    const { line, column } = path.node.loc.start;
    const [description, recommendation] = regras[rule];
    achados.push({ file, line, column: column + 1, rule, description, recommendation });
  }

  traverse(arvore, {
    "VariableDeclarator|AssignmentExpression|ObjectProperty"(path) {
      if (segredoLiteral(path)) informar(path, "CG001");
    },
    "CallExpression|OptionalCallExpression"(path) {
      if (evalDinamico(path)) informar(path, "CG002");
      if (sqlDinamico(path)) informar(path, "CG003");
      if (md5Senha(path)) informar(path, "CG005");
      if (pilhaNaResposta(path)) informar(path, "CG011");
    },
    NewExpression(path) {
      if (pilhaNaResposta(path)) informar(path, "CG011");
    },
  });
  return achados;
}
