# CodeGuard

Ferramenta de apoio à revisão de código seguro, desenvolvida como protótipo para a disciplina ICC330 - **Fundamentos de Cibersegurança e Desenvolvimento Seguro**, dentro da trilha **Trilha 2 — CodeGuard**.

## Contexto do projeto

Esta disciplina propõe que cada equipe desenvolva um protótipo funcional de uma ferramenta de segurança aplicada, alinhado aos conteúdos do módulo Segurança Aplicada e Privacidade. Diferente de outras disciplinas do curso, aqui as equipes trabalham em trilhas distintas, cada uma associada a um problema real da área de segurança ofensiva, segurança de aplicações ou desenvolvimento seguro.

As ferramentas do módulo mobilizam conhecimentos principalmente de três disciplinas:

- **Segurança de Redes**, com foco em reconhecimento, enumeração, superfície de ataque, análise de vulnerabilidades e exploração controlada.
- **Segurança de Aplicações Web e Móveis**, com foco em vulnerabilidades clássicas como XSS, SQL Injection, CSRF, falhas de validação e problemas de controle de acesso.
- **Projeto e Desenvolvimento de Código Seguro**, com foco em Secure SDLC, OWASP Top 10, autenticação, autorização, proteção de senhas, validação de entrada e revisão de código segura.

Não se espera uma solução em nível industrial, mas sim um protótipo funcional, coerente e bem justificado, com potencial de evolução futura.

## Visão geral

O **CodeGuard** é uma ferramenta de apoio à revisão de código orientada à segurança. Seu objetivo é ajudar desenvolvedores e analistas a identificar padrões inseguros em trechos de código ou pequenos projetos, destacando problemas e sugerindo correções iniciais.

No desenvolvimento real, muitas falhas de segurança surgem diretamente do código-fonte, por exemplo:

- segredos expostos
- autenticação mal implementada
- autorização inconsistente
- uso inseguro de entrada e saída
- renderização insegura
- proteção inadequada de dados

O CodeGuard foi pensado para apoiar uma revisão inicial desses aspectos.

## Problema real que a ferramenta resolve

Nem toda equipe possui ferramentas maduras de análise estática ou processos consistentes de revisão de código seguro. Como resultado, falhas simples podem permanecer no sistema até que provoquem vulnerabilidades mais graves.

A proposta do CodeGuard é apoiar a detecção inicial de padrões inseguros, funcionando como uma ferramenta leve de revisão de segurança.

## Quem usaria essa ferramenta

- desenvolvedores
- professores e alunos
- equipes AppSec pequenas
- grupos de pesquisa
- laboratórios acadêmicos
- projetos que querem incorporar revisão de segurança ao processo de desenvolvimento

## O que a ferramenta pode fazer

A equipe poderá desenvolver uma solução que permita:

- receber arquivos ou trechos de código
- aplicar regras simples de análise
- identificar padrões inseguros
- registrar e exibir achados
- associar o achado a categorias de risco
- sugerir correções

## Funcionalidades mínimas esperadas

- leitura ou upload de código
- identificação de padrões inseguros por regras simples
- exibição dos achados encontrados
- descrição do problema
- recomendação de correção

## Exemplos de padrões que podem ser buscados

- segredos hardcoded
- senha em texto puro
- rota sem proteção
- uso inseguro de entrada
- renderização vulnerável a XSS
- autenticação ou autorização mal implementada
- padrões de validação insuficientes

## Relação com as disciplinas do módulo

### Projeto e Desenvolvimento de Código Seguro

Essa é a disciplina mais fortemente associada a esta trilha, especialmente em:

- revisão de código segura
- Secure SDLC
- autenticação e autorização
- OWASP Top 10
- validação de entrada
- boas práticas de implementação

### Segurança de Aplicações Web e Móveis

A ferramenta pode dialogar com:

- XSS
- falhas de validação
- problemas de controle de acesso
- padrões inseguros em aplicações web e móveis

### Segurança de Redes

A relação aqui é mais complementar, por exemplo:

- análise de endpoints ou serviços expostos no código
- observação de padrões inseguros relacionados à comunicação ou exposição da aplicação

## O que não é esperado

Não se espera que a equipe desenvolva:

- um SAST completo
- um sistema robusto de parsing multi-linguagem
- integração complexa com pipelines DevSecOps
- uma solução industrial de análise estática

O objetivo é construir uma ferramenta simples, explicável e funcional, baseada em regras claras e alinhadas aos conteúdos da disciplina.

## Exemplo de uso

Um usuário envia um arquivo ou trecho de código. A ferramenta analisa padrões previamente definidos e informa, por exemplo, que há um segredo hardcoded, uma rota sem proteção ou um ponto de renderização insegura. Em seguida, apresenta uma breve explicação e uma recomendação de correção.

## Perfil da trilha

Esta trilha é indicada para equipes que desejam trabalhar com:

- revisão de código
- boas práticas de implementação segura
- análise orientada à segurança
- detecção de padrões inseguros no código
