local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local Workspace = game:GetService("Workspace")

local spawnLocation = Workspace
	:WaitForChild("Map")
	:WaitForChild("AAH_FantasyFloatingHub")
	:WaitForChild("AAH_Folder_IslandAndPlaza")
	:WaitForChild("AAH_FallProtection")
	:WaitForChild("AAH_IntegratedSpawn")

assert(spawnLocation:IsA("SpawnLocation"), "AAH_IntegratedSpawn must be a SpawnLocation")

spawnLocation.Anchored = true
spawnLocation.Enabled = true
spawnLocation.Neutral = true

local SAFE_OFFSET = Vector3.new(0, 3.5, 0)
local FALL_THRESHOLD = spawnLocation.Position.Y - 24
local RECOVERY_COOLDOWN = 1

local recoveryTimes: { [Player]: number } = {}
local configuredPlayers: { [Player]: boolean } = {}

local function moveCharacterToSpawn(character: Model)
	local root = character:WaitForChild("HumanoidRootPart", 10)
	if not root or not root:IsA("BasePart") or not character.Parent then
		return
	end

	character:PivotTo(spawnLocation.CFrame + SAFE_OFFSET)
	root.AssemblyLinearVelocity = Vector3.zero
	root.AssemblyAngularVelocity = Vector3.zero
end

local function configurePlayer(player: Player)
	if configuredPlayers[player] then
		return
	end
	configuredPlayers[player] = true
	player.RespawnLocation = spawnLocation

	player.CharacterAdded:Connect(function(character)
		task.spawn(moveCharacterToSpawn, character)
	end)

	if player.Character then
		task.spawn(moveCharacterToSpawn, player.Character)
	end
end

Players.PlayerAdded:Connect(configurePlayer)
Players.PlayerRemoving:Connect(function(player)
	recoveryTimes[player] = nil
	configuredPlayers[player] = nil
end)

for _, player in Players:GetPlayers() do
	configurePlayer(player)
end

local elapsed = 0
RunService.Heartbeat:Connect(function(deltaTime)
	elapsed += deltaTime
	if elapsed < 0.2 then
		return
	end
	elapsed = 0

	local now = os.clock()
	for _, player in Players:GetPlayers() do
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart")
		local humanoid = character and character:FindFirstChildOfClass("Humanoid")

		if character and character.Parent and root and root:IsA("BasePart") and humanoid and humanoid.Health > 0 and root.Position.Y < FALL_THRESHOLD then
			local previousRecovery = recoveryTimes[player] or 0
			if now - previousRecovery >= RECOVERY_COOLDOWN then
				recoveryTimes[player] = now
				character:PivotTo(spawnLocation.CFrame + SAFE_OFFSET)
				root.AssemblyLinearVelocity = Vector3.zero
				root.AssemblyAngularVelocity = Vector3.zero
				humanoid:ChangeState(Enum.HumanoidStateType.GettingUp)
			end
		end
	end
end)
