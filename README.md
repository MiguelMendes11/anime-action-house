# Anime Auction House

O arquivo principal `AnimeAuctionHouse.rbxlx` contém o hub da [E04.1 aprovada](E04.1-relatorio.md). A versão 81 foi salva no Team Create em 19/12/2026, sem publicação. O [repositório](https://github.com/MiguelMendes11/anime-auction-house) mantém a branch `feat/hub`.

Abra o arquivo completo e use Play para ver as 25 malhas privadas de `ReplicatedStorage.E041Meshes`. Os IDs e transformações estão em `scene/e041-meshes.json`. O gerador original fica em `src/art/E041Art.client.luau`. O cliente persistente usa `src/client/E041Gallery.client.luau`. O Rojo sozinho não monta o mapa completo. Não conecte o Rojo ao Team Create nem sobrescreva o place com o arquivo local. A nuvem também contém os sistemas dos colaboradores.

## Reprodução do hub E02.2

Execute `node tools/build_e022.mjs` na raiz com Node e Rojo 7.8.0. O comando recria a base histórica em `build/E02.1.rbxlx` com a iluminação vigente e gera `build/E02.2.rbxlx`. Abra a segunda build para conferência. Preserve uma cópia do arquivo principal antes de promovê-la e feche o place antes de substituí-lo.

O gerador transforma o terreno, os acessos e o navio da cena exportada. Os acabamentos estáticos ficam em `Workspace.E02_2`. As malhas persistentes continuam em `Workspace.Map.AnimeAuctionHouseHub.E02_1`. A cachoeira é gerada por `tools/waterfall.mjs`. O exportador OBJ e os reforços de galhos usam `tools/cherry_geometry.mjs`. Regenerar só os OBJ não monta a cena completa.

Em Play solo, execute `tools/audit_hub_route.luau` via MCP no Client a partir do spawn. Aguarde o término sem controlar o personagem. O percurso passa pelas quatro ilhas e pelas cinco pontes.

## Desenvolvimento diário

Abra apenas `AnimeAuctionHouse.rbxlx` na raiz em **File → Open from File**. Use Play para testar e salve localmente. Esse arquivo é a cópia de trabalho. Não publique nem substitua o arquivo por uma build sem antes preservar as edições locais.

Na branch `feat/hub`, conecte o Rojo com `rojo serve default.project.json` apenas à cópia local. Confira o diff antes de aceitar a sincronização. O mapa fica fora do escopo do sync. A iluminação é gerenciada pelo projeto Rojo.

- `backups/originais/` guarda os dois arquivos originais.
- `backups/E02.1-portable.rbxl` é a cópia independente de recuperação.
- `backups/E02.1-backup.rbxl` é anterior à correção.
- `build/` contém saídas de reprodução e prévias. Não salve o trabalho diário lá.
- `temp/` contém os testes e as exportações intermediárias.

Os arquivos recentes do Studio podem apontar para caminhos antigos. Use o caminho da raiz para retomar o desenvolvimento.

Hub de anime para Roblox, desenvolvido com Roblox Studio, Luau e Rojo. A E02.2 expandiu a ilha principal para aproximadamente 128,26 × 125,45 studs, com praça de 35 studs e cinco pontes. A E03 integrou o navio Tsuruhime e validou a recuperação de quedas.

## Estrutura

```text
src/                    Fontes Luau de cliente e servidor, além do mapa histórico E02
scene/                  Hub E02.1 e Baseplate exportados do Studio
tools/generate_map.mjs  Gera o mapa estático E02 em RBXMX
tools/generate_art_assets.mjs  Gera fontes originais OBJ/MTL para a E02.1
tools/validate_render_meshes.mjs  Valida fontes e renderiza prévias técnicas offline
assets/mesh-source/     Fontes 3D e instruções de importação manual no Studio
```

## E02.1 — pipeline de malhas

O gerador cria 13 fontes 3D: uma ilha facetada afunilada, três variações de cerejeira, quatro pavilhões, três santuários de portal, uma fonte e uma cachoeira em fitas. Os modelos são OBJ/MTL triangulados, criados sem Blender nem assets externos. O manifesto registra os limites dimensionais e a contagem de geometria. Gere-os com:

```powershell
node tools/generate_art_assets.mjs
```

A cópia E02.1-portable.rbxl contém os OBJ/MTL em módulos de dados em ReplicatedStorage.E021Geometry. O cliente reconstrói 16 instâncias a partir de 13 fontes, com cores difusas Kd por face. As colisões permanecem no servidor. O carregamento por script requer permissão para EditableMesh na experiência original. Os arquivos locais funcionam em Play. A portable permanece como backup. A build atual e a versão 15 usam scene/mesh-ids.json. Veja [o relatório](E02.1-relatorio.md).

Valide OBJ/MTL e gere capturas técnicas de múltiplos ângulos com:

```powershell
node tools/validate_render_meshes.mjs
```

As capturas e `validation-report.json` ficam em `assets/mesh-source/previews`. O renderizador local é uma inspeção geométrica offline, não uma captura nem uma aprovação do Roblox Studio.

## Atmosfera

`default.project.json` configura horário de fim de tarde, Atmosphere, Clouds no Terrain, Bloom, ColorCorrection e SunRays com intensidades moderadas. Essas propriedades aparecem em uma build Rojo; a avaliação visual precisa ser feita no Studio.

## Reprodução da E02.1

Para reproduzir a etapa anterior separadamente, use Node e Rojo 7.8.0 disponíveis no PATH.

```powershell
node tools/build_e021.mjs
```

O resultado fica em build/E02.1.rbxlx. O gerador inclui scene/AnimeAuctionHouseHub.rbxm, scene/Baseplate.rbxm e os 13 pares OBJ/MTL. A build falha se o projeto de sincronização voltar a referenciar src/map. O arquivo original do Studio contém as configurações do place. A build aplica as configurações de iluminação do projeto Rojo.

Na build atual, o Studio carrega as malhas por ID. O procedimento a seguir vale apenas para a portable antiga. No modo Edit, enquanto as malhas ainda não tiverem IDs de asset, execute uma vez por abertura na Command Bar do Studio:

```lua
require(game.ReplicatedStorage.E021Geometry)(workspace.Map:FindFirstChild("E02_1", true))
```

O Studio descarta as referências temporárias ao gravar em disco. Os dados de reconstrução ficam armazenados nos módulos junto com o place. Não use o backup anterior à correção para distribuição.

## Sincronização

Use `rojo serve default.project.json` com a cópia completa já aberta. O projeto padrão sincroniza os scripts e configurações de ambiente e preserva Workspace.Map, Workspace.E02_2 e os módulos de dados do place. Ele não gera um mapa sozinho. Ao mudar OBJ/MTL, atualize os assets e confira os IDs antes de gerar nova build. O gerador antigo tools/generate_map.mjs e o importador inicial tools/pack_hub.mjs são históricos.

## Teste multiplayer

Execute tools/audit_multiplayer.luau via MCP em Edit numa cópia de teste isolada. O teste lança dois clientes e compara a contagem de instâncias, vértices, cores, triângulos e a assinatura de posicionamento e geometria. O teste cobre a reconstrução por EditableMesh. Para a build atual, execute tools/audit_mesh_ids.luau em Edit em uma cópia isolada. Confira 16 instâncias, 13 carregamentos e nenhuma falha por cliente.

A Baseplate permanece na fonte histórica e é removida na build E02.2. A E03 preserva o spawn e a recuperação de quedas, validados durante a travessia do navio.

## E03 — Navio pirata

A E03 foi integrada ao arquivo principal e salva no Team Create da experiência original (UniverseId `10789036688`, PlaceId `139898349955001`) como versão de edição 27. A experiência continua privada e não houve publicação; a PlaceVersion jogável permanece 23. Consulte [`E03-relatorio.md`](E03-relatorio.md) para validações, backup da versão remota anterior e limites do teste de colaboradores.

## E04 — Animações, efeitos visuais e sonoros

O script src/client/E04Atmosphere.client.luau corresponde a StarterPlayer.StarterPlayerScripts.E04Atmosphere no arquivo principal, no Rojo e na nuvem. Para gerar uma cópia de teste, execute `node tools/build_e04.mjs`. Consulte o [relatório da E04](E04-relatorio.md).

## Roadmap

- E04: animações, efeitos visuais e sonoros (integrada na versão 44).
- E04.1 — Remodelagem artística e estrutural integrada na versão 81. Futuras melhorias artísticas terão etapas independentes.
- E05: otimização e desempenho.
- E06: validação multiplayer e finalização do hub.
