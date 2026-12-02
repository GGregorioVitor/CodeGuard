#!/usr/bin/env python3
"""Valida os casos de teste sem executar os exemplos."""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def check(condition, message):
    if not condition:
        print(f"[ERRO] {message}", file=sys.stderr)
        raise SystemExit(1)


def read_file(case, name):
    path = case / name
    check(path.is_file(), f"{case.name}: arquivo ausente: {name}")
    try:
        return path.read_text(encoding="utf-8")
    except (OSError, UnicodeError) as error:
        check(False, f"{case.name}: falha ao ler {name}: {error}")


def validate_case(case):
    vulnerable = read_file(case, "vulnerable.js")
    secure = read_file(case, "secure.js")
    check(vulnerable.strip(), f"{case.name}: vulnerable.js está vazio")
    check(secure.strip(), f"{case.name}: secure.js está vazio")
    check(vulnerable != secure, f"{case.name}: vulnerable.js e secure.js são idênticos")

    try:
        expected = json.loads(read_file(case, "expected.json"))
    except json.JSONDecodeError as error:
        check(False, f"{case.name}: expected.json inválido: {error}")

    check(isinstance(expected, dict), f"{case.name}: expected.json deve conter um objeto")
    check(
        set(expected) == {"file", "line", "description"},
        f"{case.name}: expected.json deve ter somente file, line e description",
    )
    check(expected["file"] == "vulnerable.js", f"{case.name}: file deve ser 'vulnerable.js'")
    check(
        isinstance(expected["description"], str) and expected["description"].strip(),
        f"{case.name}: description deve ser uma string não vazia",
    )

    line = expected["line"]
    check(type(line) is int and line > 0, f"{case.name}: line deve ser um inteiro positivo")
    lines = vulnerable.splitlines()
    check(line <= len(lines), f"{case.name}: linha {line} não existe; arquivo tem {len(lines)}")
    check(lines[line - 1].strip(), f"{case.name}: linha {line} está vazia")


def main():
    cases = sorted(
        (path for path in ROOT.glob("CG[0-9][0-9][0-9]") if path.is_dir()),
        key=lambda path: int(path.name[2:]),
    )
    check(cases, "nenhum caso CGxxx encontrado")

    numbers = [int(case.name[2:]) for case in cases]
    check(
        numbers == list(range(1, len(cases) + 1)),
        f"a numeração deve ser contínua desde CG001; encontrada: {numbers}",
    )

    for case in cases:
        validate_case(case)
        print(f"[OK] {case.name}")

    print(f"\nSucesso: {len(cases)} casos validados.")


if __name__ == "__main__":
    main()
