# E03 — Remodelagem artística do navio pirata

## Integração aprovada

- Arquivo principal: `AnimeAuctionHouse.rbxlx` (SHA-256 `a7eb1f583b8ca49aa7606dc931e11d6a72160e8c96314d00c66a7fca566c97d7`).
- Place original: Anime Auction House — UniverseId `10789036688`, PlaceId `139898349955001`, proprietário `310361967`.
- Salvamento concluído pelo Team Create: versão de nuvem **27**. A reabertura pelo PlaceId mostrou `persistedToCloud: true` e carregou novamente o navio da E03.
- A versão jogável publicada continua na PlaceVersion **23**. Isso é esperado: salvar pelo Studio cria uma versão de edição na nuvem, mas não publica uma atualização jogável. A experiência permaneceu privada; permissões e colaboradores não foram alterados.
- A versão online anterior foi preservada em `backups/E03/cloud-v23-workspace.b64`, com manifesto em `backups/E03/cloud-v23-manifest.txt`. SHA-256 do payload: `2f46cdb9c754922826f9b8773a5d83550ba669534961e50f08634a3c2b7ea816`.
- O arquivo completo da E02.2 continua preservado em `backups/E02.2/AnimeAuctionHouse-E02.2-completa.zip` (SHA-256 `acc019722d4850371655ff4e88292e0ef0f250d99abf8eeb0bbe071849ca7ddb`). O inventário do ZIP foi lido sem erro.

## Navio e correspondência local/remota

- A geometria aprovada foi transferida sem alterações artísticas. O modelo contém 2.124 Parts, 382 colisores e nenhuma peça móvel; as 2.124 Parts estão ancoradas.
- Uma assinatura das propriedades geométricas do navio local e do navio reaberto da nuvem foi idêntica (`2507764800`). Os dois modelos retornaram 2.184 descendentes.
- O Workspace salvo possui 4.215 BaseParts. A ilha E02.2 permanece no place; sua assinatura de conteúdo continuou igual entre local e nuvem. O PackageLink da nuvem foi preservado.
- A abertura do portão invisível junto à gangway foi mantida (`AAH_InvisibleGuard_01.CanCollide = false`).
- A travessia validada percorreu 41 pontos, incluindo acesso pela gangway, proa, níveis superiores, cabine, porão e retorno à ilha. Todos os comandos `MoveTo` completaram e as alturas corresponderam aos níveis esperados.
- Recuperação de queda: personagem deslocado abaixo do mapa retornou à altura segura do spawn; resultado observado de Y `-60` para Y `39.18`, com spawn em Y `36.04`.
- As 16 instâncias MeshPart preservadas carregaram com sucesso por `ContentProvider` (16 sucessos, nenhuma falha); os 13 IDs de malha existentes foram mantidos. O navio novo não depende de novos MeshIds.

## Construção e desempenho

- Build do Rojo 7.8.0 concluído com `default.project.json` para `build/E03-rojo-validation.rbxlx`.
- No teste multiplayer local anterior à integração, dois clientes observaram a mesma geometria: 2.124 Parts do navio por cliente, 4 pontos de travessia da gangway, 13 carregamentos de malhas e nenhuma falha reportada.
- O ensaio local de carga com oito rigs (um jogador e sete rigs de validação) manteve 60 FPS, p95 de 18,3 ms e máximo observado de 19,4 ms. Isso é uma medição local de cena; não equivale a oito clientes de rede reais.
- O painel Output do Studio estava vazio ao fim da travessia, recuperação e carregamento de malhas.
- As capturas de inspeção aprovadas estão em `assets/inspection/E03/`, incluindo [panorâmica após reabertura](assets/inspection/E03/cloud_panorama.jpg) e [vista próxima do navio na nuvem](assets/inspection/E03/cloud_ship_detail.jpg).

## Team Create, acesso e limites da confirmação

O place original abriu novamente como sessão Team Create e ficou marcado como persistido na nuvem. Nenhuma permissão, colaborador ou testador foi editado. Assim, as permissões existentes continuam sendo a regra de acesso dos colaboradores autorizados. Não foi feita uma confirmação visual usando a conta individual de cada colaborador.

O Studio salvou a versão 27 para edição compartilhada, sem publicação. Quem abrir o place original pelo Roblox Studio com acesso ao Team Create verá a versão salva; jogadores no aplicativo continuam recebendo a versão publicada 23 até uma publicação futura autorizada.

## Organização e Git

Após validar a persistência, as builds e cópias de teste em `build/` e `temp/` foram removidas. O arquivo principal permanece o único mapa de desenvolvimento na raiz. Os backups importantes, as fontes, os geradores e as capturas E03 foram preservados.

Nenhum commit, push ou publicação foi realizado. A branch continua `feat/hub`; as mudanças ficam aguardando autorização de commit.
