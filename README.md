# Anime Action House

Hub de anime para Roblox, desenvolvido com Roblox Studio, Luau e Rojo. A geometria do mapa é estática e aparece no modo de edição; um script de servidor cuida do spawn e da recuperação de quedas durante o Play.

## Requisitos

- Roblox Studio e o plugin Rojo
- [Rokit](https://github.com/rojo-rbx/rokit), que instala Rojo 7.8.0 conforme `rokit.toml`
- Node.js 24 ou compatível apenas para regenerar o modelo estático

## Estrutura

```text
src/
  client/  -> StarterPlayer.StarterPlayerScripts.Client
  map/     -> Workspace.Map (modelo estático .rbxmx)
  server/  -> ServerScriptService.Server
  shared/  -> ReplicatedStorage.Shared
tools/
  generate_map.mjs -> gera src/map/AnimeActionHouseHub.rbxmx
```

O modelo estático contém a ilha, praça, portais, decoração, navio e ilhas de fundo. O `SpawnLocation` neutro fica no gramado ao lado da praça. O script de servidor define esse local como spawn dos jogadores. A recuperação de quedas ainda não funciona corretamente e permanece como pendência para uma etapa futura. O projeto configura Atmosphere e Clouds com nomes exclusivos e preserva instâncias desconhecidas nos serviços e caminhos mapeados.

## E02 — Expansão visual

A ilha principal tem aproximadamente 100 studs de diâmetro e a praça, 35 studs. A construção usa geometria estática sincronizável pelo Rojo; o gerador cria 763 BaseParts, incluindo caminhos, pavilhões reservados para Summon, loja, missões e rankings, além do cenário externo. O navio voador foi mantido sem remodelagem nesta etapa.

## Visualizar no Roblox Studio

1. Mantenha uma cópia de segurança dos seus places e abra `Anime Action House.rbxl` no Studio.
2. Na raiz do projeto, execute `rojo serve default.project.json` se o servidor Rojo ainda não estiver ativo.
3. Conecte o plugin Rojo ao servidor local. O conteúdo aparecerá em `Workspace.Map`; a Baseplate original fica fora desse diretório e não é removida pela configuração.
4. Após validar o mapa, se quiser removê-la, localize `Baseplate` em `Workspace` no Explorer, selecione-a e exclua manualmente.

Se o place aberto ainda tiver o spawn padrão `Workspace.SpawnLocation` no nível da Baseplate, você pode desativá-lo ou excluí-lo pelo Explorer. Mantenha `Workspace.Map.AAH_FantasyFloatingHub.AAH_Folder_IslandAndPlaza.AAH_FallProtection.AAH_IntegratedSpawn`; o script do servidor usa esse objeto.

Para visualizar uma build isolada, sem alterar o place aberto, execute:

```powershell
rojo build default.project.json --output AnimeActionHouse-preview.rbxlx
```

Abra o arquivo de preview no Studio. Ele contém a árvore do projeto Rojo e não substitui os arquivos `.rbxl` existentes.

## Regenerar e validar

```powershell
node tools/generate_map.mjs
rojo build default.project.json --output AnimeActionHouse-preview.rbxlx
```

O mapa ainda é uma primeira versão estática: o navio não tem sistemas de exploração ou teletransporte, e o limite de oito jogadores deve ser definido nas configurações do place no Roblox Studio.
