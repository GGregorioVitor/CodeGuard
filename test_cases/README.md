# Casos de teste e validador

Cada diretório `CGxxx` contém uma fixture para o futuro scanner:

```text
CG001/
├── vulnerable.js   # código com a vulnerabilidade
├── secure.js       # variação sem a vulnerabilidade testada
└── expected.json   # achado esperado
```

O `expected.json` segue este formato, sem campos adicionais:

```json
{
  "file": "vulnerable.js",
  "line": 3,
  "description": "Descrição básica da vulnerabilidade."
}
```

## O que o validador faz

O script `validate_cases.py` verifica somente a consistência dos casos:

- existência dos três arquivos obrigatórios;
- numeração contínua dos diretórios a partir de `CG001`;
- arquivos JavaScript preenchidos e legíveis em UTF-8;
- diferença entre `vulnerable.js` e `secure.js`;
- `expected.json` válido e contendo somente `file`, `line` e `description`;
- `file` igual a `vulnerable.js`;
- descrição não vazia;
- linha inteira, positiva, existente e não vazia.

**Ele não executa os exemplos, não analisa a sintaxe JavaScript e não testa o scanner.**

## Requisitos

Apenas Python 3, sem dependências externas.

## Como usar

Na raiz do repositório:

```bash
python3 test_cases/validate_cases.py
```

O script também pode ser chamado de outro diretório, pois localiza os casos a partir do próprio caminho.

Exemplo de sucesso:

```text
[OK] CG001
[OK] CG002
...
Sucesso: 21 casos validados.
```

O script para no primeiro erro, imprime a causa e retorna código `1`. Quando todos os casos são válidos, retorna código `0`, permitindo seu uso em automação e CI.

## Como adicionar um caso

1. Crie o próximo diretório numérico, como `CG022`.
2. Adicione `vulnerable.js`, `secure.js` e `expected.json`.
3. Confira se a linha registrada aponta para o trecho vulnerável.
4. Execute `python3 test_cases/validate_cases.py`.

Não execute os arquivos vulneráveis: eles devem ser tratados somente como texto.

## Limitações

Uma validação bem-sucedida não comprova que o scanner detectará as vulnerabilidades, que as linhas serão compatíveis com suas regras ou que os arquivos `secure.js` estão livres de outras vulnerabilidades. O contrato do scanner será definido pela equipe posteriormente.
