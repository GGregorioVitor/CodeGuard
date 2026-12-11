#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { constants } from "node:buffer";
import { basename, extname, join, relative, resolve } from "node:path";
import { analisar } from "./analisar.mjs";

const ajuda = `CodeGuard · revisão local de JavaScript
  codeguard scan [--json] <arquivo ou pasta> [...]
  codeguard scan --staged [--json]
  codeguard --help

--staged  Lê o conteúdo preparado por git add, inclusive em commits parciais.
--json    Escreve um relatório com files, findings e errors.
Saída     0 sem alertas, 1 com alertas, 2 análise incompleta ou uso inválido.`;

const extensoes = new Set([".js", ".mjs", ".cjs", ".jsx"]);
const ignorados = new Set([".git", "node_modules", ".next", "dist", "build", "coverage"]);
const javascript = (file) => extensoes.has(extname(file).toLowerCase());
const utf8 = new TextDecoder("utf-8", { fatal: true });

function lerOpcoes(args) {
  const [comando, ...opcoes] = args;
  if (comando !== "scan") throw new Error("Use o comando scan. Consulte --help.");
  const caminhos = [];
  let staged = false;
  let json = false;
  let aceitarOpcoes = true;
  for (const valor of opcoes) {
    if (aceitarOpcoes && valor === "--") aceitarOpcoes = false;
    else if (aceitarOpcoes && valor === "--staged") staged = true;
    else if (aceitarOpcoes && valor === "--json") json = true;
    else if (aceitarOpcoes && valor.startsWith("-")) throw new Error("Opção desconhecida. Consulte --help.");
    else caminhos.push(valor);
  }
  if (staged && caminhos.length) throw new Error("Use --staged sem caminhos adicionais.");
  if (!staged && !caminhos.length) throw new Error("Informe um arquivo, uma pasta ou --staged.");
  return { caminhos, staged, json };
}

function mensagemErro(erro) {
  if (erro.code === "BABEL_PARSER_SYNTAX_ERROR") {
    return `Sintaxe inválida na linha ${erro.loc.line}, coluna ${erro.loc.column + 1} (${erro.reasonCode}).`;
  }
  if (erro.code === "ERR_ENCODING_INVALID_ENCODED_DATA") return "O arquivo precisa estar em UTF-8.";
  if (erro.syscall) return `Falha de leitura (${erro.code}).`;
  return erro.message;
}

function analisarEntrada(relatorio, file, ler) {
  try {
    const achados = analisar(file, utf8.decode(ler()));
    for (const achado of achados) relatorio.findings.push(achado);
    relatorio.files++;
  } catch (erro) {
    relatorio.errors.push({ file, message: mensagemErro(erro) });
  }
}

function lerCaminhos(relatorio, caminhos) {
  const visitados = new Set();
  function visitar(alvo, explicito) {
    const absoluto = resolve(alvo);
    if (visitados.has(absoluto)) return;
    visitados.add(absoluto);
    const file = relative(process.cwd(), absoluto) || ".";
    try {
      const info = lstatSync(absoluto);
      if (info.isDirectory()) {
        if (ignorados.has(basename(absoluto))) return;
        for (const nome of readdirSync(absoluto).sort()) visitar(join(absoluto, nome), false);
      } else if (info.isFile() && javascript(file)) {
        analisarEntrada(relatorio, file, () => readFileSync(absoluto));
      } else if (explicito) {
        throw new Error("Escolha um arquivo JavaScript regular ou uma pasta.");
      }
    } catch (erro) {
      relatorio.errors.push({ file, message: mensagemErro(erro) });
    }
  }
  for (const caminho of caminhos) visitar(caminho, true);
}

function git(args, cwd) {
  try {
    return execFileSync("git", args, {
      cwd, maxBuffer: constants.MAX_LENGTH, stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    throw new Error("Falha ao ler o índice. Confira se Git está instalado e se a pasta pertence a um repositório.");
  }
}

function lerIndice(relatorio) {
  const raiz = git(["rev-parse", "--show-toplevel"]).toString().replace(/\r?\n$/, "");
  // --no-renames produz um par cabeçalho/caminho por entrada. O hash identifica
  // a versão exata no índice, mesmo quando há edições posteriores no disco.
  const dados = git(["diff", "--cached", "--raw", "--no-color", "--no-ext-diff",
    "--no-abbrev", "--no-renames", "--diff-filter=AMTU", "-z", "--"], raiz);
  const campos = utf8.decode(dados).split("\0");
  for (let i = 0; i < campos.length - 1; i += 2) {
    const [, modo, , hash, estado] = campos[i].split(" ");
    const file = campos[i + 1];
    if (!javascript(file) || file.split("/").some(p => ignorados.has(p))) continue;
    if (estado === "U") {
      relatorio.errors.push({ file, message: "Resolva o conflito no índice antes de analisar." });
    } else if (modo === "100644" || modo === "100755") {
      analisarEntrada(relatorio, file, () => git(["cat-file", "blob", hash], raiz));
    }
  }
}

function imprimir(relatorio, json) {
  if (json) return console.log(JSON.stringify(relatorio, null, 2));
  for (const a of relatorio.findings) {
    console.log(`${JSON.stringify(a.file)}:${a.line}:${a.column}  ${a.rule}  ${a.description}\n  Correção sugerida: ${a.recommendation}`);
  }
  for (const erro of relatorio.errors) console.error(`Erro em ${JSON.stringify(erro.file)}: ${erro.message}`);
  console.log(`Arquivos analisados: ${relatorio.files} | Alertas: ${relatorio.findings.length} | Erros: ${relatorio.errors.length}`);
}

function main(args) {
  if (args.length === 1 && ["-h", "--help"].includes(args[0])) {
    console.log(ajuda);
    return 0;
  }
  const relatorio = { files: 0, findings: [], errors: [] };
  let json = args.includes("--json");
  try {
    const opcoes = lerOpcoes(args);
    json = opcoes.json;
    if (opcoes.staged) lerIndice(relatorio);
    else lerCaminhos(relatorio, opcoes.caminhos);
  } catch (erro) {
    relatorio.errors.push({ file: "codeguard", message: mensagemErro(erro) });
  }
  imprimir(relatorio, json);
  if (relatorio.errors.length) return 2;
  return relatorio.findings.length ? 1 : 0;
}
process.exitCode = main(process.argv.slice(2));
