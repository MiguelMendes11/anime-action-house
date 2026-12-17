# Anime Action House

Hub de anime para Roblox, desenvolvido com Roblox Studio, Luau e Rojo. O mapa foi montado como geometria estática para aparecer no modo de edição; não depende de scripts executados durante o Play.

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

O modelo estático contém a ilha, praça, portais, decoração, navio e ilhas de fundo. O projeto configura Atmosphere e Clouds com nomes exclusivos e preserva instâncias desconhecidas nos serviços e caminhos mapeados.

## Visualizar no Roblox Studio

1. Mantenha uma cópia de segurança dos seus places e abra `Anime Action House.rbxl` no Studio.
2. Na raiz do projeto, execute `rojo serve default.project.json` se o servidor Rojo ainda não estiver ativo.
3. Conecte o plugin Rojo ao servidor local. O conteúdo aparecerá em `Workspace.Map`; a Baseplate original fica fora desse diretório e não é removida pela configuração.
4. Após validar o mapa, se quiser removê-la, localize `Baseplate` em `Workspace` no Explorer, selecione-a e exclua manualmente.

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
