# Anime Auction House

Estas regras valem para todas as etapas a partir da E03.

## Desenvolvimento

- Trabalhe exclusivamente na branch `feat/hub`.
- Use `D:\Projetos\Anime Auction House\AnimeAuctionHouse.rbxlx` como único arquivo principal de desenvolvimento.
- Não crie outro arquivo principal nem outra experiência no Roblox.
- Preserve os arquivos originais e os backups importantes.

## Testes e organização

- É permitido criar cópias temporárias para testes, builds, validações e inspeções. Mantenha-as exclusivamente em `temp/` ou `build/`, fora do Git.
- Após concluir e validar os testes, exclua as cópias temporárias e os resíduos gerados. Confira os caminhos antes de excluir arquivos e evite acumular duplicatas.
- Feche as sessões desnecessárias do Roblox Studio sem descartar trabalho não salvo.

## Sincronização após a aprovação de cada etapa

A aprovação da etapa autoriza salvar todas as melhorias aprovadas na experiência original para os colaboradores do Roblox Studio. O salvamento local e a sincronização pelo Rojo, por si sós, não confirmam a atualização da nuvem.

| Destino exclusivo | Valor |
| --- | --- |
| Experiência | Anime Auction House |
| UniverseId | `10789036688` |
| PlaceId | `139898349955001` |
| Visibilidade | Privada |

1. Confirme os dois IDs no destino online antes de gravar. Se houver divergência, interrompa a gravação e informe o problema. Ao abrir o arquivo local, os IDs podem aparecer zerados.
2. Confira o histórico de versões e a sessão do Team Create. Preserve a versão anterior e verifique se há edições simultâneas ou alterações remotas que possam ser perdidas.
3. Salve o mapa aprovado no place original, mantendo a experiência privada e preservando permissões, colaboradores e testadores. Não publique atualizações jogáveis sem autorização expressa do usuário.
4. Reabra o place pela nuvem e compare com o arquivo local aprovado. Verifique a persistência das alterações, incluindo geometria, colisões, iluminação, efeitos, scripts e carregamento das malhas.
5. Verifique o funcionamento do Team Create e confirme a versão salva no histórico do Studio. Diferencie a presença de colaboradores na sessão de uma confirmação visual feita por eles.

## Antes de solicitar aprovação para commit

- Valide o mapa e conclua a limpeza dos temporários e das sessões de teste.
- Confirme a sincronização com a experiência original. Se alguma validação estiver bloqueada, informe a pendência sem declarar a etapa concluída.
- Revise `git status` e `git diff`. Confira a branch e garanta que nenhum temporário, backup desnecessário ou dado sensível entre no commit.
- Apresente os resultados dos testes, a versão salva na nuvem, a comparação local/remota, o estado do Team Create e do Git e eventuais limitações.
- Aguarde aprovação expressa do usuário para commit e para push. A aprovação da etapa ou do salvamento na nuvem não autoriza essas operações.

## Desenvolvimento colaborativo com Team Create

- Lucas desenvolve sistemas de leilão diretamente no Roblox Studio compartilhado pelo Team Create, em paralelo ao desenvolvimento do hub pelo Codex.
- Nunca sobrescreva nem exclua scripts, interfaces, RemoteEvents, módulos ou objetos criados por Lucas ou por outros colaboradores.
- Antes de qualquer sincronização, inspecione o estado remoto e identifique as contribuições dos colaboradores. Preserve integralmente os sistemas de terceiros.
- Limite alterações da etapa aos componentes do hub e aos efeitos visuais e sonoros. Não substitua integralmente o Workspace nem outros serviços sem preservar e reconciliar as alterações remotas.
- Verifique conflitos entre Rojo e Team Create antes de sincronizar. Se houver conflito ou estado remoto não verificável, interrompa a sincronização e relate o diagnóstico.
- Não mova arquivos de Lucas. Planeje a incorporação segura das contribuições locais e remotas ao GitHub e ao arquivo principal, preservando ambas as origens.
- Não execute commit ou push sem autorização explícita.
