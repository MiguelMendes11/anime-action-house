local Players = game:GetService("Players")
local Workspace = game:GetService("Workspace")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local jogador1Part = Workspace:WaitForChild("jogador1")
local jogador2Part = Workspace:WaitForChild("jogador2")

local jogador1 = nil
local jogador2 = nil
local debounce = {}
local partidaIniciada = false

local eventos = ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Remotes")
local iniciarLeilao = eventos:WaitForChild("IniciarLeilao")
local darLance = eventos:WaitForChild("DarLance")
local atualizarLeilao = eventos:WaitForChild("AtualizarLeilao")
local finalizarLeilao = eventos:WaitForChild("FinalizarLeilao")

local vez = nil
local preco = 1

-- Funções e eventos começar leilão
local function iniciarPartida(j1, j2)
	if partidaIniciada then
		return
	end
	partidaIniciada = true

	print(`Ambos os jogadores definidos. Jogador 1: {jogador1.Name} | Jogador 2: {jogador2.Name}`)
	iniciarLeilao:FireAllClients(jogador1, jogador2)
	vez = jogador1
end

local function atribuirJogador(hit, slot)
	if partidaIniciada then
		return
	end

	local character = hit.Parent
	if not character then
		return
	end

	local player = Players:GetPlayerFromCharacter(character)
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	if not player or not humanoid or humanoid.Health <= 0 then
		return
	end

	if debounce[player] then
		return
	end
	debounce[player] = true
	task.delay(0.5, function()
		debounce[player] = nil
	end)

	if jogador1 == player or jogador2 == player then
		return
	end

	if slot == 1 and jogador1 == nil then
		jogador1 = player
		print(`Jogador 1 definido: {player.Name}`)
	elseif slot == 2 and jogador2 == nil then
		jogador2 = player
		print(`Jogador 2 definido: {player.Name}`)
	end

	if jogador1 and jogador2 and jogador1 ~= jogador2 then
		iniciarPartida(jogador1, jogador2)
	end
end

local function reinicarPartida()
	finalizarLeilao:FireClient(jogador1)
	finalizarLeilao:FireClient(jogador2)

	jogador1 = nil
	jogador2 = nil
	partidaIniciada = false
	vez = nil
	preco = 1
end

jogador1Part.Touched:Connect(function(hit)
	atribuirJogador(hit, 1)
end)

jogador2Part.Touched:Connect(function(hit)
	atribuirJogador(hit, 2)
end)


-- Funções e eventos dar lance
darLance.OnServerEvent:Connect(function(player, lance)
	if not partidaIniciada or not jogador1 or not jogador2 then
		return
	end

	if player ~= jogador1 and player ~= jogador2 then
		return
	end

	if player ~= vez then
		return
	end

	local valor = tonumber(lance)
	if not valor or valor < 0 then
		return
	end

	if lance == 0 then
		local outro = player == jogador1 and jogador2 or jogador1
		atualizarLeilao:FireClient(vez, `{outro.Name} levou o lutador por ${preco}`)
		atualizarLeilao:FireClient(outro, `Você levou o lutador por ${preco}`)

		reinicarPartida()

		print(`{vez.Name} desistiu`)
		return
	end

	print(`{player.Name} deu um lance de {valor}`)

	preco += valor
	atualizarLeilao:FireClient(jogador1, "$ " .. preco)
	atualizarLeilao:FireClient(jogador2, "$ " .. preco)

	if vez == jogador1 then
		vez = jogador2
	else
		vez = jogador1
	end
end)
