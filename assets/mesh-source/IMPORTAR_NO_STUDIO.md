# Fontes de malha E02.1

Os OBJ/MTL nesta pasta são fontes originais, geradas proceduralmente em Node.js. A E02.1 usa estes arquivos na reconstrução via módulos Luau. Veja o README da raiz para gerar o place completo. A importação manual abaixo é opcional. Cada OBJ tem um MTL de mesmo nome; mantenha os dois juntos ao importar.

## Importação manual

1. Gere novamente com `node tools/generate_art_assets.mjs`.
2. No Studio, use **File > 3D Importer** e selecione um OBJ e seu MTL correspondente. Importe um asset por vez para manter cada Model nomeado separadamente.
3. Confira a escala proposta pelo importador. As coordenadas-fonte usam studs como unidade; ajuste a escala para a ilha ocupar cerca de 100 studs de diâmetro e confira o tamanho dos outros modelos no mesmo referencial.
4. Revise a orientação, as cores dos materiais e a geometria gerada. OBJ/MTL não contém rig, colisão simplificada ou efeitos Roblox; desative `CanCollide` nas partes decorativas e use colisão simplificada/peças invisíveis onde fizer sentido.
5. Para árvores, pavilhões e santuários, repita o import das variantes desejadas. Adicione `ParticleEmitter`, `PointLight` e etiquetas de texto no Studio depois de validar a malha.
6. Salve uma cópia do place antes de substituir os grupos atuais. Preserve `AAH_IntegratedSpawn`, a proteção contra quedas e o modelo do navio. A malha da ilha é uma fonte de substituição; não apague a ilha atual até conferir o piso, o spawn, as colisões e a circulação no Play.

O Studio pode converter cada material OBJ em uma ou mais partes. Verifique `manifest.json` para contagem de triângulos e não trate essa contagem como contagem final de MeshParts. As cores MTL podem precisar de ajustes no importador.
