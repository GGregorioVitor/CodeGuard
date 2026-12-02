#!/usr/bin/env python3
"""Valida a estrutura e a sintaxe dos casos de teste sem executá-los."""

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
CASE_PATTERN = re.compile(r"CG(\d{3})")
REQUIRED_FILES = ("vulnerable.js", "secure.js", "expected.json")
SOURCE_FILES = ("vulnerable.js", "secure.js")
EXPECTED_KEYS = {"file", "line", "description"}


def check_javascript_syntax(path, source):
    """Usa somente o parser do Node; imports e instruções não são executados."""
    try:
        result = subprocess.run(
            ["node", "--input-type=module", "--check"],
            input=source,
            text=True,
            capture_output=True,
            check=False,
            timeout=10,
        )
    except (OSError, subprocess.TimeoutExpired) as error:
        return [f"{path.name}: não foi possível verificar a sintaxe ({error})"]

    if result.returncode == 0:
        return []

    details = " | ".join(result.stderr.strip().splitlines())
    return [f"{path.name}: sintaxe JavaScript inválida ({details})"]


def validate_case(case_dir, check_syntax):
    errors = []
    sources = {}

    for filename in REQUIRED_FILES:
        if not (case_dir / filename).is_file():
            errors.append(f"arquivo obrigatório ausente: {filename}")

    for filename in SOURCE_FILES:
        path = case_dir / filename
        if not path.is_file():
            continue
        try:
            sources[filename] = path.read_text(encoding="utf-8")
        except (OSError, UnicodeError) as error:
            errors.append(f"falha ao ler {filename}: {error}")
            continue
        if not sources[filename].strip():
            errors.append(f"{filename} está vazio")

    if (
        "vulnerable.js" in sources
        and "secure.js" in sources
        and sources["vulnerable.js"] == sources["secure.js"]
    ):
        errors.append("vulnerable.js e secure.js não podem ser idênticos")

    expected_path = case_dir / "expected.json"
    expected = None
    if expected_path.is_file():
        try:
            expected = json.loads(expected_path.read_text(encoding="utf-8"))
        except (OSError, UnicodeError, json.JSONDecodeError) as error:
            errors.append(f"expected.json inválido ou ilegível: {error}")

    if expected is not None:
        if not isinstance(expected, dict):
            errors.append("expected.json deve conter um objeto JSON")
        else:
            keys = set(expected)
            if keys != EXPECTED_KEYS:
                errors.append(
                    "expected.json deve conter somente file, line e description; "
                    f"campos encontrados: {sorted(keys)}"
                )

            if expected.get("file") != "vulnerable.js":
                errors.append("o campo file deve ser exatamente 'vulnerable.js'")

            description = expected.get("description")
            if not isinstance(description, str) or not description.strip():
                errors.append("description deve ser uma string não vazia")

            line = expected.get("line")
            if isinstance(line, bool) or not isinstance(line, int) or line < 1:
                errors.append("line deve ser um número inteiro positivo")
            elif "vulnerable.js" in sources:
                lines = sources["vulnerable.js"].splitlines()
                if line > len(lines):
                    errors.append(
                        f"line aponta para {line}, mas vulnerable.js possui {len(lines)} linhas"
                    )
                elif not lines[line - 1].strip():
                    errors.append(f"line aponta para a linha vazia {line}")

    if check_syntax:
        for filename, source in sources.items():
            errors.extend(check_javascript_syntax(case_dir / filename, source))

    return [f"{case_dir.name}: {error}" for error in errors]


def parse_args():
    parser = argparse.ArgumentParser(
        description=(
            "Valida os casos CGxxx, seus expected.json e a sintaxe dos arquivos "
            "JavaScript sem executar os exemplos."
        )
    )
    parser.add_argument(
        "--skip-syntax",
        action="store_true",
        help="não verifica a sintaxe JavaScript; útil quando o Node não está instalado",
    )
    return parser.parse_args()


def main():
    args = parse_args()
    check_syntax = not args.skip_syntax

    if check_syntax and shutil.which("node") is None:
        print(
            "[ERRO] Node não encontrado no PATH. Instale o Node ou use --skip-syntax.",
            file=sys.stderr,
        )
        return 1

    entries = list(BASE_DIR.iterdir())
    errors = []

    for path in entries:
        if path.is_dir() and path.name.startswith("CG") and not CASE_PATTERN.fullmatch(path.name):
            errors.append(f"diretório com nome inválido: {path.name}; use CG seguido de três dígitos")

    case_dirs = sorted(
        (path for path in entries if path.is_dir() and CASE_PATTERN.fullmatch(path.name)),
        key=lambda path: int(CASE_PATTERN.fullmatch(path.name).group(1)),
    )

    if not case_dirs:
        errors.append("nenhum diretório de caso CGxxx encontrado")
    else:
        case_numbers = [int(CASE_PATTERN.fullmatch(path.name).group(1)) for path in case_dirs]
        expected_numbers = list(range(1, len(case_dirs) + 1))
        if case_numbers != expected_numbers:
            errors.append(
                f"a numeração deve ser contínua a partir de CG001; encontrada: {case_numbers}"
            )

    for case_dir in case_dirs:
        case_errors = validate_case(case_dir, check_syntax)
        if case_errors:
            errors.extend(case_errors)
        else:
            print(f"[OK] {case_dir.name}")

    if errors:
        for error in errors:
            print(f"[ERRO] {error}", file=sys.stderr)
        print(f"\nFalha na validação: {len(errors)} erro(s) encontrado(s).", file=sys.stderr)
        return 1

    javascript_count = len(case_dirs) * len(SOURCE_FILES)
    print(
        f"\nSucesso: {len(case_dirs)} casos e {javascript_count} arquivos JavaScript validados."
        + (" Verificação de sintaxe ignorada." if args.skip_syntax else "")
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
