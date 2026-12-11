const comandosSQL = /^\s*(SELECT|INSERT|UPDATE|DELETE|WITH|REPLACE|MERGE)\b/i;
const modulosCrypto = ["crypto", "node:crypto"];
const limiteDeResolucao = Symbol("limite de resolução");

function nomeDoMembro(path) {
  if (!path?.isMemberExpression() && !path?.isOptionalMemberExpression()) return undefined;
  const propriedade = path.node.property;
  return path.node.computed ? propriedade.value : propriedade.name;
}

function inicializador(path) {
  const binding = path.scope.getBinding(path.node.name);
  if (binding?.kind !== "const" || !binding.constant) return undefined;
  const declaracao = binding.path;
  if (declaracao.isVariableDeclarator() && declaracao.get("id").isIdentifier()) {
    return declaracao.get("init");
  }
}

// O limite encerra a análise sem confundir uma constante longa com entrada dinâmica.
function* partesDoTexto(path, nivel = 0) {
  if (nivel > 32) {
    yield limiteDeResolucao;
    return;
  }
  if (path?.node) {
    if (path.isNullLiteral()) {
      yield "null";
      return;
    }
    if (path.isStringLiteral() || path.isNumericLiteral() || path.isBooleanLiteral()) {
      yield String(path.node.value);
      return;
    }
    if (path.isIdentifier()) {
      yield* partesDoTexto(inicializador(path), nivel + 1);
      return;
    }
    if (path.isBinaryExpression({ operator: "+" })) {
      yield* partesDoTexto(path.get("left"), nivel + 1);
      yield* partesDoTexto(path.get("right"), nivel + 1);
      return;
    }
    if (path.isTemplateLiteral()) {
      const expressoes = path.get("expressions");
      for (const [i, parte] of path.node.quasis.entries()) {
        yield parte.value.cooked ?? parte.value.raw;
        if (i < expressoes.length) yield* partesDoTexto(expressoes[i], nivel + 1);
      }
      return;
    }
  }
  yield null;
}

function iniciaComSQL(prefixo) {
  let texto = prefixo.trimStart();
  const comentarioInicial = /^(?:--[^\r\n]*|\/\*[\s\S]*?\*\/)/;
  while (texto.startsWith("--") || texto.startsWith("/*")) {
    const trecho = texto.match(comentarioInicial);
    if (!trecho) return false;
    texto = texto.slice(trecho[0].length).trimStart();
  }
  return comandosSQL.test(texto);
}

export function sqlDinamico(path) {
  const metodo = nomeDoMembro(path.get("callee"));
  if (metodo !== "query" && metodo !== "execute") return false;
  let prefixo = "";
  let lidas = 0;
  for (const parte of partesDoTexto(path.get("arguments.0"))) {
    if (++lidas > 256 || parte === limiteDeResolucao) return false;
    if (parte === null) return iniciaComSQL(prefixo);
    // Apenas o início identifica o comando. Evita expandir constantes repetidas na memória.
    if (prefixo.length < 8192) prefixo += parte.slice(0, 8192 - prefixo.length);
  }
  return false;
}

function requerCrypto(path) {
  return path?.isCallExpression() && path.get("callee").isIdentifier({ name: "require" })
    && !path.scope.getBinding("require") && modulosCrypto.includes(path.node.arguments[0]?.value);
}

function ehCreateHash(callee) {
  if (modulosCrypto.some(modulo => callee.referencesImport(modulo, "createHash"))) return true;
  if (nomeDoMembro(callee) === "createHash") {
    const objeto = callee.get("object");
    return modulosCrypto.some(modulo => objeto.referencesImport(modulo, "default")
      || objeto.referencesImport(modulo, "*")) || requerCrypto(objeto)
      || (objeto.isIdentifier() && requerCrypto(inicializador(objeto)));
  }
  if (!callee.isIdentifier()) return false;
  const binding = callee.scope.getBinding(callee.node.name);
  const declaracao = binding?.path;
  if (!binding?.constant || !declaracao.isVariableDeclarator()
    || !requerCrypto(declaracao.get("init")) || !declaracao.get("id").isObjectPattern()) return false;
  return declaracao.node.id.properties.some(parte => parte.type === "ObjectProperty"
    && parte.key.name === "createHash" && parte.value.name === callee.node.name);
}

function ehConversaoBuffer(path) {
  if (!path?.isCallExpression() && !path?.isOptionalCallExpression()) return false;
  const callee = path.get("callee");
  if (nomeDoMembro(callee) !== "from") return false;
  const objeto = callee.get("object");
  return (objeto.isIdentifier({ name: "Buffer" }) && !objeto.scope.getBinding("Buffer"))
    || ["buffer", "node:buffer"].some(modulo => objeto.referencesImport(modulo, "Buffer"));
}

function temNomeDeSenha(path) {
  const nome = path?.isIdentifier() ? path.node.name : nomeDoMembro(path);
  if (typeof nome !== "string") return false;
  const palavras = nome.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase().split(/[^a-z0-9]+/);
  const senha = /^(senha|password|passwd|passphrase|pwd)$/;
  const qualificativo = /^(nova|atual|antiga|digitada|confirmada|confirmation|input|raw|value)$/;
  return senha.test(palavras.at(-1))
    || (senha.test(palavras.at(-2)) && qualificativo.test(palavras.at(-1)));
}

function atualizaComSenha(hash) {
  const membro = hash.parentPath;
  if (hash.key !== "object" || nomeDoMembro(membro) !== "update") return false;
  const chamada = membro.parentPath;
  if (membro.key !== "callee" || !(chamada.isCallExpression() || chamada.isOptionalCallExpression())) return false;
  const entrada = chamada.get("arguments.0");
  return temNomeDeSenha(ehConversaoBuffer(entrada) ? entrada.get("arguments.0") : entrada);
}

export function md5Senha(path) {
  const algoritmo = path.get("arguments.0");
  if (!algoritmo?.isStringLiteral() || algoritmo.node.value.toLowerCase() !== "md5") return false;
  if (!ehCreateHash(path.get("callee"))) return false;
  if (atualizaComSenha(path)) return true;
  const declaracao = path.parentPath;
  if (path.key !== "init" || !declaracao.isVariableDeclarator() || !declaracao.get("id").isIdentifier()) return false;
  const binding = declaracao.scope.getBinding(declaracao.node.id.name);
  return Boolean(binding?.constant && binding.referencePaths.some(atualizaComSenha));
}
