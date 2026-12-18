# E04 — Animações, efeitos visuais e sonoros

Aprovada visual e sonoramente em 18/12/2026 e integrada ao arquivo principal e à versão 44 do Team Create, sem publicação.

## Implementação

- `src/client/E04Atmosphere.client.luau` executa os efeitos localmente, sem alterar terreno, arquitetura, colisões ou geometria aprovada.
- As velas do Tsuruhime recebem balanço e deslocamento modulados pelo vento; 40 partes de bandeiras oscilam de modo sutil. Casco, convés, escadas, passarela e interiores permanecem imóveis.
- Quatro PointLights locais iluminam lanternas do navio. As nove luzes existentes dos portais recebem um pulso de intensidade baixo. Quatro luzes locais de fachada são adicionadas às construções quando os componentes chegam por streaming.
- Nove emissores distribuem pétalas pelas copas das cerejeiras. As malhas integradas das árvores não são movidas.
- As nuvens mantêm o drift nativo do Roblox. A cachoeira aprovada não foi remodelada; recebeu apenas um ponto de áudio espacial com atenuação por distância.
- Três AudioPlayers usam a Audio API atual com AudioEmitter/Wire e reprodução em loop espacial. Os assets Creator Store abaixo foram verificados como gratuitos e carregaram nos dois clientes locais:
  - [Waterfall Steady Stream 1](https://create.roblox.com/store/asset/9120552550) — ProSoundEffects, 27 s, água.
  - [Mountain Birds 1](https://create.roblox.com/store/asset/9112832288) — ProSoundEffects, 31,5 s, natureza/ar exterior.
  - [Boat Creaks 1](https://create.roblox.com/store/asset/9112750181) — ProSoundEffects, 36 s, madeira e cordame.

## Validação anterior à revisão final

- Rojo 7.8.0: `rojo build default.project.json` completou. O artefato de validação em `build/` foi removido.
- Build E04: `node tools/build_e04.mjs` gerou `temp/E04.rbxlx` (6.141.444 bytes). O place foi aberto e testado diretamente no Roblox Studio.
- Dois clientes locais: ambos inicializaram os efeitos (18 pétalas, 9 luzes de portal, 4 do navio e 4 das fachadas); os três AudioPlayers ficaram `IsReady=true` e `IsPlaying=true`.
- Circulação: os 29 pontos do percurso do hub foram alcançados com personagem real, incluindo ilhas secundárias e pontes.
- Recuperação de queda: queda forçada no servidor local retornou o personagem ao spawn (Y 38,89; spawn Y 36,04).
- Output do Studio sem mensagens durante o teste E04.
- FPS no mesmo enquadramento: baseline E03 60,0; E04 60,0. Média 16,667 → 16,666 ms; p95 18,199 → 18,022 ms; máximo 20,149 → 18,769 ms.
- SceneAnalysis: instâncias 5.597 → 5.641 (+44 em runtime); áudio carregado 3.229.898 bytes.
- A leitura de memória total do processo variou de 2.030,2 para 2.467,4 MB após reabrir o place várias vezes. Como o uso de áudio medido foi 3,1 MB e os tempos de frame permaneceram estáveis, essa diferença não pode ser atribuída com segurança à E04; uma comparação em processo recém-iniciado seria mais controlada.
- O teste multiplayer legado de malhas E02.1 retornou zero meshes nos dois clientes, então ele não foi usado como validação das malhas. O teste local específico da E04 passou nos dois clientes.

## Integração e preservação

O Studio identificou o universo 10789036688 e o place 139898349955001. A sessão inicial indicava a versão 42. O histórico confirmou o salvamento automático 43 às 11h29 e o salvamento 44 às 11h33. Antes da integração, o comando Baixar uma cópia exportou o place completo para backups/E03/cloud-v42-completo.rbxl. O nome reflete a versão informada pela sessão. Os backups ficam fora do Git.

A única inclusão na nuvem foi StarterPlayer.StarterPlayerScripts.E04Atmosphere. Após reabrir pelo Team Create, o código habilitado coincidiu com os 13.594 bytes aprovados. A comparação remota manteve os scripts anteriores, as propriedades de geometria e colisão verificadas e a iluminação. Havia uma conta na sessão. Nenhum outro colaborador confirmou visualmente a integração.

O arquivo principal e a nuvem têm 4.214 peças sem contar Terrain, incluindo 16 MeshParts e 1.017 peças com colisão. Diferenças anteriores foram mantidas. Brightness é 2,25 no arquivo e aproximadamente 3,135 na nuvem. ColorGrading e ServerScriptService.Server.SistemaLeilao foram preservados no destino. O script de leilão continua aguardando jogador_1 e jogador_2. O aviso sobre jogador_1 é esperado e o funcionamento do leilão não foi validado. Para incorporar contribuições futuras ao Git, comparar a versão compartilhada com o backup e revisar cada objeto com o autor antes de sincronizar.

No Play da versão reaberta, as 16 malhas recuperaram a contagem de triângulos esperada. Os três áudios tocaram, 18 emissores estavam ativos na posição observada e as velas e 40 peças das bandeiras se moveram. Com a simulação do personagem sob controle do servidor, o retorno após queda estabilizou 3,14 studs acima do spawn com 100 de vida.

## Capturas e build

- Referência anterior: `assets/inspection/E04/before_hub.jpg`.
- Demonstração do movimento: `assets/inspection/E04/e04_motion_demo.mp4`.
- Capturas panorâmica e aproximadas de cerejeira, cachoeira, portais/fachadas e navio foram realizadas pelo MCP e aparecem nesta conversa.
- A versão integrada usa a build aprovada com uma quebra de linha em branco removida fora do script. A cópia regravada pelo Studio continha nomes padrão e serviços adicionais e foi usada apenas para comparação.

## Revisão aprovada

Rojo 7.8.0 gerou o projeto com uma cópia idêntica do script. No Play local via MCP, os três áudios estavam prontos e em reprodução, nove emissores estavam ativos e houve movimento nas velas e em 40 peças das bandeiras. Após queda forçada, o personagem voltou a 3,14 studs do spawn com 100 de vida. O backup integral da E03 está em backups/E03/E03-pre-E04.rbxlx.
