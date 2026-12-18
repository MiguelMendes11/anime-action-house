local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local localPlayer = Players.LocalPlayer

local eventos = ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Remotes")
local iniciarLeilao = eventos:WaitForChild("IniciarLeilao")
local darLance = eventos:WaitForChild("DarLance")
local atualizarLeilao = eventos:WaitForChild("AtualizarLeilao")
local finalizarLeilao = eventos:WaitForChild("FinalizarLeilao")

local leilaoGui = localPlayer:WaitForChild("PlayerGui"):WaitForChild("LeilaoGui")
local frame = leilaoGui:WaitForChild("frame_leilao")
local j1Label = frame:WaitForChild("label_j1")
local j2Label = frame:WaitForChild("label_j2")

local btnLance1 = frame:WaitForChild("btn_lance1")
local btnLance5 = frame:WaitForChild("btn_lance5")
local btnLance10 = frame:WaitForChild("btn_lance10")
local btnDesistir = frame:WaitForChild("btn_desistir")
local labelPreco = frame:WaitForChild("label_preco")

iniciarLeilao.OnClientEvent:Connect(function(jogador1, jogador2)
	if localPlayer == jogador1 or localPlayer == jogador2 then
		leilaoGui.Enabled = true
		
		j1Label.Text = localPlayer.Name
		j2Label.Text = localPlayer == jogador1 and jogador2.Name or jogador1.Name
	end
end)

btnLance1.MouseButton1Click:Connect(function()
	darLance:FireServer(1)
end)

btnLance5.MouseButton1Click:Connect(function()
	darLance:FireServer(5)
end)

btnLance10.MouseButton1Click:Connect(function()
	darLance:FireServer(10)
end)

btnDesistir.MouseButton1Click:Connect(function()
	darLance:FireServer(0)
end)

atualizarLeilao.OnClientEvent:Connect(function(preco)
	labelPreco.Text = preco
end)	

finalizarLeilao.OnClientEvent:Connect(function()
	task.wait(5)
	
	leilaoGui.Enabled = false
	labelPreco.Text = "$ 1"
end)
