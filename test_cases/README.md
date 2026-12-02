# Casos de teste e validador

Este diretório contém as entradas usadas para testar o futuro scanner do CodeGuard. Cada caso `CGxxx` possui:

```text
CG001/
├── vulnerable.js   # código com a vulnerabilidade
├── secure.js       # variação sem a vulnerabilidade testada
└── expected.json   # achado esperado para o código vulnerável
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

O script `validate_cases.py` verifica:

- a presença dos três arquivos obrigatórios em cada caso;
- a numeração contínua dos diretórios, começando em `CG001`;
- o formato dos nomes dos diretórios (`CG` seguido de três dígitos);
- arquivos JavaScript vazios ou ilegíveis em UTF-8;
- se `vulnerable.js` e `secure.js` são diferentes;
- se o `expected.json` é um objeto JSON válido e contém somente `file`, `line` e `description`;
- se `file` é exatamente `vulnerable.js`;
- se `description` é uma string não vazia;
- se `line` é um inteiro positivo, existe no arquivo e não aponta para uma linha vazia;
- a sintaxe dos dois arquivos JavaScript de cada caso.

**O validador não executa os exemplos e não testa o scanner.** Ele apenas garante que as fixtures estejam consistentes para a automação futura.

## Requisitos

- Python 3;
- Node.js disponível no `PATH` para a verificação de sintaxe JavaScript.

Não há dependências Python externas. O Node é chamado com `--check`, que somente analisa a sintaxe: imports, chamadas de banco, comandos de shell e demais instruções dos exemplos **não são executados**.

## Como usar

Na raiz do repositório, execute:

```bash
python3 test_cases/validate_cases.py
```

O caminho dos casos é calculado a partir da localização do script, portanto ele também pode ser chamado de outro diretório.

Exemplo de saída para uma validação bem-sucedida:

```text
[OK] CG001
[OK] CG002
...
Sucesso: 21 casos e 42 arquivos JavaScript validados.
```

Se houver problemas, o script lista todos os erros encontrados e termina com código de saída `1`. Em caso de sucesso, o código de saída é `0`, permitindo seu uso em automação e CI.

### Sem verificar a sintaxe JavaScript

Caso o Node não esteja instalado, é possível validar apenas a estrutura e os metadados:

```bash
python3 test_cases/validate_cases.py --skip-syntax
```

Nesse modo, a saída informa explicitamente que a verificação de sintaxe foi ignorada.

### Ajuda do comando

```bash
python3 test_cases/validate_cases.py --help
```

## Como adicionar um caso

1. Crie o próximo diretório numérico, como `CG022`.
2. Adicione `vulnerable.js`, `secure.js` e `expected.json`.
3. Confira se a linha registrada no JSON aponta para o trecho vulnerável.
4. Execute o validador.

Não execute os arquivos vulneráveis para testar o validador ou o scanner. Eles devem ser tratados somente como texto.

## Limitações

Uma saída bem-sucedida significa que os casos estão estruturalmente válidos e possuem sintaxe JavaScript válida. Ela **não comprova** que:

- o scanner detecta as vulnerabilidades;
- as linhas escolhidas correspondem às regras que o scanner implementará;
- os arquivos `secure.js` estão livres de qualquer outra vulnerabilidade;
- as regras não produzirão falsos positivos ou falsos negativos.

Essas verificações dependerão do contrato e da implementação do scanner, que serão definidos pela equipe posteriormente.
