function membro(path) {
  return path.isMemberExpression() || path.isOptionalMemberExpression();
}

function nomeChave(path, chave) {
  const valor = path.node[chave];
  if (valor.type === "StringLiteral") return valor.value;
  if (!path.node.computed && valor.type === "Identifier") return valor.name;
}

function nomeSensivel(nome) {
  if (!nome) return false;
  const palavras = nome.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
  return /(?:^|_)(?:api_?key|private_key|access_key|secret_key|token|password|passwd|senha|secret)$/.test(palavras);
}

function textoLiteral(node) {
  if (node?.type === "StringLiteral") return node.value;
  if (node?.type === "TemplateLiteral" && !node.expressions.length) {
    return node.quasis[0].value.cooked;
  }
}

export function segredoLiteral(path) {
  const node = path.node;
  let nome, valor;
  if (path.isVariableDeclarator()) {
    nome = node.id.name;
    valor = path.get("init");
  } else if (path.isAssignmentExpression({ operator: "=" })) {
    const alvo = path.get("left");
    nome = membro(alvo) ? nomeChave(alvo, "property") : alvo.node.name;
    valor = path.get("right");
  } else if (path.isObjectProperty() && path.parentPath.isObjectExpression()) {
    nome = nomeChave(path, "key");
    valor = path.get("value");
  }
  if (!nomeSensivel(nome)) return false;
  // Um literal de reserva também fica exposto quando a configuração vem do ambiente.
  if (valor.isLogicalExpression() && ["||", "??"].includes(valor.node.operator)) {
    valor = valor.get("right");
  }
  if (valor.isIdentifier()) valor = inicializador(valor) ?? valor;
  return Boolean(textoLiteral(valor.node)?.trim());
}

// Só segue declarações simples `const nome = valor` do próprio arquivo.
function inicializador(path) {
  if (!path.isIdentifier()) return;
  const binding = path.scope.getBinding(path.node.name);
  if (binding?.kind === "const" && binding.constant && binding.path.isVariableDeclarator()
      && binding.path.get("id").isIdentifier()) {
    return binding.path.get("init");
  }
}

function argumentoConhecido(path, memoria = new Map()) {
  if (memoria.has(path.node)) return memoria.get(path.node);
  // Marca o nó antes de seguir const locais para encerrar referências circulares.
  memoria.set(path.node, false);
  let conhecido;
  if (path.isTemplateLiteral()) {
    conhecido = path.get("expressions").every(item => argumentoConhecido(item, memoria));
  } else if (path.isBinaryExpression({ operator: "+" })) {
    conhecido = argumentoConhecido(path.get("left"), memoria) && argumentoConhecido(path.get("right"), memoria);
  } else {
    const origem = inicializador(path);
    conhecido = origem?.node ? argumentoConhecido(origem, memoria)
      : path.isLiteral() || path.isObjectExpression() || path.isArrayExpression() || path.isFunction();
  }
  memoria.set(path.node, conhecido);
  return conhecido;
}

export function evalDinamico(path) {
  const chamada = path.get("callee");
  let global = chamada.isIdentifier({ name: "eval" }) && !path.scope.getBinding("eval");
  if (membro(chamada) && nomeChave(chamada, "property") === "eval") {
    const dono = chamada.get("object");
    global = dono.isIdentifier() && ["globalThis", "window", "global"].includes(dono.node.name)
      && !path.scope.getBinding(dono.node.name);
  }
  const [argumento] = path.get("arguments");
  return global && Boolean(argumento) && !argumentoConhecido(argumento);
}

function respostaFetch(path) {
  if (!path.isIdentifier()) return false;
  const binding = path.scope.getBinding(path.node.name);
  if (!binding) return ["Response", "NextResponse"].includes(path.node.name);
  return binding.path.isImportSpecifier() && binding.path.node.imported.name === "NextResponse"
    && binding.path.parent.source.value === "next/server";
}

function respostaExpress(path) {
  if (path.isCallExpression() || path.isOptionalCallExpression()) {
    const metodo = path.get("callee");
    if (!membro(metodo) || nomeChave(metodo, "property") !== "status") return false;
    path = metodo.get("object");
  }
  if (!path.isIdentifier() || !["res", "response"].includes(path.node.name)) return false;
  const binding = path.scope.getBinding(path.node.name);
  return !binding || binding.kind === "param";
}

function pareceErro(path) {
  if (path.isNewExpression()) {
    return path.get("callee").isIdentifier() && /Error$/.test(path.node.callee.name);
  }
  if (!path.isIdentifier()) return false;
  const binding = path.scope.getBinding(path.node.name);
  if (binding?.path.isCatchClause()) return true;
  const nome = path.node.name.replace(/([a-z])([A-Z])/g, "$1_$2");
  return /(?:^|_)(e|err|error|erro|exception|failure|cause)(?:$|_)/i.test(nome);
}

function contemPilha(path, vistos = new Set()) {
  if (!path.node || vistos.has(path.node)) return false;
  vistos.add(path.node);
  if (membro(path)) return nomeChave(path, "property") === "stack" && pareceErro(path.get("object"));
  const origem = inicializador(path);
  if (origem) return contemPilha(origem, vistos);
  if (path.isObjectExpression()) {
    return path.get("properties").some(prop => prop.isObjectProperty()
      ? contemPilha(prop.get("value"), vistos)
      : prop.isSpreadElement() && contemPilha(prop.get("argument"), vistos));
  }
  if (path.isArrayExpression()) return path.get("elements").some(item => contemPilha(item, vistos));
  if (path.isTemplateLiteral()) return path.get("expressions").some(item => contemPilha(item, vistos));
  if (path.isBinaryExpression({ operator: "+" }) || path.isLogicalExpression()) {
    return contemPilha(path.get("left"), vistos) || contemPilha(path.get("right"), vistos);
  }
  if (path.isCallExpression() || path.isOptionalCallExpression()) {
    const metodo = path.get("callee");
    if (membro(metodo) && metodo.get("object").isIdentifier({ name: "JSON" })
        && !path.scope.getBinding("JSON") && nomeChave(metodo, "property") === "stringify") {
      const [dados] = path.get("arguments");
      return Boolean(dados) && contemPilha(dados, vistos);
    }
  }
  return false;
}

export function pilhaNaResposta(path) {
  const alvo = path.get("callee");
  const [corpo] = path.get("arguments");
  if (!corpo) return false;
  if (path.isNewExpression()) return respostaFetch(alvo) && contemPilha(corpo);
  if (!membro(alvo)) return false;
  const metodo = nomeChave(alvo, "property");
  const dono = alvo.get("object");
  const http = metodo === "json" && respostaFetch(dono);
  const express = ["json", "send"].includes(metodo) && respostaExpress(dono);
  return (http || express) && contemPilha(corpo);
}
