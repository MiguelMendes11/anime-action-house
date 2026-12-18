-- E04 ambience is intentionally client-side: no networked physics and no edits to approved map geometry.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

local player = Players.LocalPlayer
local map = workspace:WaitForChild("Map", 30)
local hub = map and map:WaitForChild("AnimeAuctionHouseHub", 30)
if not hub then
	warn("[E04] Hub did not stream to the client within 30 seconds; local atmosphere skipped.")
	return
end

local existing = workspace:FindFirstChild("AAH_E04_LocalAtmosphere")
if existing then
	existing:Destroy()
end
local camera = workspace.CurrentCamera
local staleListener = camera and camera:FindFirstChild("E04_CameraAudioListener")
if staleListener then
	staleListener:Destroy()
end

local effects = Instance.new("Folder")
effects.Name = "AAH_E04_LocalAtmosphere"
effects.Parent = workspace
effects:SetAttribute("E04_Stage", "initialized")

local function findPart(fragment)
	for _, item in ipairs(workspace:GetDescendants()) do
		if item:IsA("BasePart") and string.find(item.Name, fragment, 1, true) then
			return item
		end
	end
	return nil
end

local function invisibleAnchor(name, position)
	local anchor = Instance.new("Part")
	anchor.Name = name
	anchor.Size = Vector3.new(0.25, 0.25, 0.25)
	anchor.CFrame = CFrame.new(position)
	anchor.Transparency = 1
	anchor.Anchored = true
	anchor.CanCollide = false
	anchor.CanTouch = false
	anchor.CanQuery = false
	anchor.CastShadow = false
	anchor.Parent = effects
	return anchor
end

-- Roblox's modular Audio API provides positional falloff without legacy Sound objects.
local function addSpatialAudio(label, assetId, position, volume, distances)
	local anchor = invisibleAnchor("E04_" .. label .. "Anchor", position)
	local attachment = Instance.new("Attachment")
	attachment.Name = "EmitterAttachment"
	attachment.Parent = anchor

	local emitter = Instance.new("AudioEmitter")
	emitter.Name = "Emitter"
	emitter.Parent = attachment
	local points = {}
	for _, point in ipairs(distances) do
		points[point[1]] = point[2]
	end
	local okCurve = pcall(function()
		emitter:SetDistanceAttenuation(points)
	end)
	if not okCurve then
		warn("[E04] Could not configure spatial attenuation for " .. label .. ".")
		return nil
	end

	local playerAudio = Instance.new("AudioPlayer")
	playerAudio.Name = "E04_" .. label
	playerAudio.Asset = "rbxassetid://" .. tostring(assetId)
	playerAudio.Looping = true
	playerAudio.Volume = volume
	playerAudio.Parent = effects

	local wire = Instance.new("Wire")
	wire.Name = label .. "ToEmitter"
	wire.SourceInstance = playerAudio
	wire.TargetInstance = emitter
	wire.Parent = effects

	local okPlay = pcall(function()
		playerAudio:Play()
	end)
	return { player = playerAudio, emitter = emitter, playRequested = okPlay }
end

-- DefaultListenerLocation is restricted to PluginOrOpenCloud. Build the camera
-- listener and device route explicitly so this client script can own the audio graph.
local listenerOk, listenerError = pcall(function()
	local audioListener = Instance.new("AudioListener")
	audioListener.Name = "E04_CameraAudioListener"
	audioListener.Parent = camera

	local output = Instance.new("AudioDeviceOutput")
	output.Name = "E04_LocalAudioOutput"
	output.Parent = effects

	local outputWire = Instance.new("Wire")
	outputWire.Name = "E04_CameraToOutput"
	outputWire.SourceInstance = audioListener
	outputWire.TargetInstance = output
	outputWire.Parent = audioListener
end)
if not listenerOk then
	warn("[E04] Could not create a camera audio route: " .. tostring(listenerError))
end

local audioStates = {}
local function registerAudio(state)
	if state then table.insert(audioStates, state) end
end
local waterfall = findPart("AAH_Waterfall_MainVeil") or findPart("AAH_Waterfall_FoamPool")
if waterfall then
	registerAudio(addSpatialAudio("Cascade", 9120552550, waterfall.Position + Vector3.new(0, 2, 0), 0.62,
		{{0, 0.95}, {28, 0.78}, {72, 0.35}, {120, 0}}))
end

registerAudio(addSpatialAudio("IslandBreeze", 9112832288, Vector3.new(19, 39, -43), 0.24,
	{{0, 0.8}, {45, 0.56}, {125, 0.14}, {190, 0}}))
registerAudio(addSpatialAudio("TsuruhimeTimbers", 9112750181, Vector3.new(90.5, 53, -24.8), 0.34,
	{{0, 0.9}, {18, 0.72}, {48, 0.18}, {78, 0}}))

for _, state in ipairs(audioStates) do
	if state then
		state.player:SetAttribute("E04PlayRequested", state.playRequested)
	end
end
effects:SetAttribute("E04_Stage", "audio-created")
task.delay(3, function()
	local output = effects:FindFirstChild("E04_LocalAudioOutput")
	local listener = workspace.CurrentCamera and workspace.CurrentCamera:FindFirstChild("E04_CameraAudioListener")
	if not output or not listener then
		warn("[E04] Spatial audio is not routed to the camera output (listener/output missing).")
	end
	effects:SetAttribute("E04_AudioRouteReady", output ~= nil and listener ~= nil and listener:FindFirstChild("E04_CameraToOutput") ~= nil)
	for _, state in ipairs(audioStates) do
		if not state.player.IsReady then
			warn("[E04] Audio asset is not ready: " .. state.player.Name)
		elseif not state.player.IsPlaying then
			warn("[E04] AudioPlayer is not playing: " .. state.player.Name)
		end
	end
end)

-- Gentle wind-driven motion for the existing cloth assembly only. Hull, rigging, deck and walkways remain fixed.
local ship = hub:FindFirstChild("AAH_FloatingSkyship", true)
local sails = ship and ship:FindFirstChild("Sails")
local sailBase = sails and sails:GetPivot()
local sailWasNear = false

-- Existing pennant pieces are static decorative cloth; a small local oscillation adds a hint of breeze.
local pennants = {}
if ship then
	local rigging = ship:FindFirstChild("Rigging")
	if rigging then
		for _, item in ipairs(rigging:GetDescendants()) do
			if item:IsA("BasePart") and (string.find(item.Name, "Pennant", 1, true) or string.find(item.Name, "BannerEdge", 1, true)) then
				table.insert(pennants, { part = item, base = item.CFrame, phase = item.Position.X * 0.19 + item.Position.Z * 0.07 })
			end
		end
	end
end

-- Animate the existing portal glow lights; do not alter portal geometry or color identity.
local portalLights = {}
local portals = hub:FindFirstChild("AAH_ThreeAnimePortals", true)
if portals then
	for _, item in ipairs(portals:GetDescendants()) do
		if item:IsA("PointLight") and item.Name == "AAH_SoftGlow" then
			local parentPart = item.Parent
			local hue = parentPart and parentPart.Color or Color3.fromRGB(185, 205, 255)
		table.insert(portalLights, { light = item, brightness = item.Brightness, range = item.Range, color = hue, phase = #portalLights * 1.9 })
		end
	end
end

-- Add a few restrained, local lantern glows to the already approved ship lanterns.
local shipLights = {}
if ship then
	local candidates = {}
	for _, item in ipairs(ship:GetDescendants()) do
		if item:IsA("BasePart") and string.find(item.Name, "LanternCap", 1, true) then
			table.insert(candidates, item)
		end
	end
	table.sort(candidates, function(a, b) return a.Name < b.Name end)
	for index, body in ipairs(candidates) do
		if index <= 4 then
			local light = Instance.new("PointLight")
			light.Name = "E04_ShipLanternGlow"
			light.Color = Color3.fromRGB(255, 204, 132)
			light.Brightness = 0.32
			light.Range = 9
			light.Shadows = false
			light.Parent = body
			table.insert(shipLights, { light = light, phase = index * 1.35 })
		end
	end
end

-- Warm, low-range lighting at each existing storefront entrance.
local buildingLights = {}
local storefronts = {
	{ fragment = "ShopScreen", color = Color3.fromRGB(255, 190, 112) },
	{ fragment = "SummonScreen", color = Color3.fromRGB(209, 160, 255) },
	{ fragment = "RankingsScreen", color = Color3.fromRGB(255, 213, 139) },
	{ fragment = "QuestsScreen", color = Color3.fromRGB(147, 221, 186) },
}

local function illuminateStorefront(screen)
	if not screen:IsA("BasePart") then return end
	for index, storefront in ipairs(storefronts) do
		if string.find(screen.Name, storefront.fragment, 1, true) and not screen:FindFirstChild("E04_StorefrontGlow") then
			local light = Instance.new("PointLight")
			light.Name = "E04_StorefrontGlow"
			light.Color = storefront.color
			light.Brightness = 0.22
			light.Range = 11
			light.Shadows = false
			light.Parent = screen
			table.insert(buildingLights, { light = light, phase = index * 1.4 })
			effects:SetAttribute("E04_BuildingLights", #buildingLights)
			break
		end
	end
end
for _, item in ipairs(workspace:GetDescendants()) do
	illuminateStorefront(item)
end
workspace.DescendantAdded:Connect(illuminateStorefront)

-- Camera-local particle emitters are distributed across existing sakura crowns.
-- Their particles are non-physical, softly tinted, varied in scale/rotation and budgeted
-- to roughly 50-65 simultaneous petals across all six trees.
local petals = {}
local petalTexture = "rbxasset://textures/particles/sparkles_main.dds"
local petalOffsets = {
	Vector3.new(-0.42, 0.44, -0.32),
	Vector3.new(0.38, 0.48, 0.30),
	Vector3.new(0.02, 0.58, -0.02),
}
local petalColors = {
	Color3.fromRGB(255, 142, 194),
	Color3.fromRGB(255, 190, 220),
	Color3.fromRGB(242, 119, 178),
}
local random = Random.new(41226)
local petalClusters = {}
for _, tree in ipairs(hub:GetDescendants()) do
	if tree:IsA("MeshPart") and string.find(tree.Name, "AAH_CherryTree", 1, true) then
		local canopyAnchor = invisibleAnchor("E04_SakuraCanopyAnchor", tree.Position)
		canopyAnchor.CFrame = tree.CFrame
		local cluster = { center = tree.Position, emitters = {} }
		table.insert(petalClusters, cluster)
		for index, offset in ipairs(petalOffsets) do
			local attachment = Instance.new("Attachment")
			attachment.Name = "E04_SakuraCanopyEmitter_" .. index
			attachment.Position = Vector3.new(offset.X * tree.Size.X, tree.Size.Y * offset.Y, offset.Z * tree.Size.Z)
			attachment.Parent = canopyAnchor

			local emitter = Instance.new("ParticleEmitter")
			emitter.Name = "E04_SakuraPetals"
			emitter.Texture = petalTexture
			emitter.Color = ColorSequence.new(petalColors[random:NextInteger(1, #petalColors)])
			emitter.LightEmission = 0.035
			emitter.LightInfluence = 0.18
			emitter.Rate = 1.12
			emitter.Lifetime = NumberRange.new(5.0, 6.6)
			emitter.Speed = NumberRange.new(1.6, 2.8)
			emitter.Acceleration = Vector3.new(0.42, -0.16, -0.28)
			emitter.Drag = 0.1
			emitter.EmissionDirection = Enum.NormalId.Bottom
			emitter.SpreadAngle = Vector2.new(16, 22)
			emitter.Rotation = NumberRange.new(0, 360)
			emitter.RotSpeed = NumberRange.new(-75, 75)
			emitter.Size = NumberSequence.new({
				NumberSequenceKeypoint.new(0, random:NextNumber(0.50, 0.63)),
				NumberSequenceKeypoint.new(0.55, random:NextNumber(0.62, 0.74)),
				NumberSequenceKeypoint.new(1, 0.36),
			})
			emitter.Transparency = NumberSequence.new({
				NumberSequenceKeypoint.new(0, 0.025),
				NumberSequenceKeypoint.new(0.75, 0.08),
				NumberSequenceKeypoint.new(1, 0.44),
			})
			emitter.Enabled = false
			emitter.Parent = attachment
			table.insert(cluster.emitters, emitter)
		end
	end
end

local clock = 0
local updateClock = 0
RunService.Heartbeat:Connect(function(dt)
	clock += dt
	updateClock += dt
	if updateClock < 1 / 12 then
		return
	end
	dt = updateClock
	updateClock = 0

	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if not root then return end

	local islandNear = (root.Position - Vector3.new(19, 39, -43)).Magnitude < 185
	local shipNear = (root.Position - Vector3.new(157, 59, -31)).Magnitude < 235
	if sails and sailBase and shipNear then
		sailWasNear = true
		local phase = clock * 0.52
		local gust = 0.58 + 0.42 * math.max(0, math.sin(clock * 0.21 - 0.8))
		local drift = math.sin(phase) * 0.13 * gust
		sails:PivotTo(sailBase * CFrame.new(drift, math.sin(phase * 0.61) * 0.045, 0) * CFrame.Angles(math.rad(math.sin(phase * 0.73) * 1.15 * gust), 0, math.rad(math.sin(phase) * 2.15 * gust)))
	elseif sails and sailBase and sailWasNear then
		sails:PivotTo(sailBase)
		sailWasNear = false
	end
	for _, flag in ipairs(pennants) do
		if shipNear and flag.part.Parent then
			local wave = math.sin(clock * 1.45 + flag.phase)
			local gust = 0.58 + 0.42 * math.max(0, math.sin(clock * 0.21 - 0.8))
			flag.part.CFrame = flag.base * CFrame.new(wave * 0.12 * gust, math.sin(clock * 1.08 + flag.phase) * 0.07 * gust, 0) * CFrame.Angles(math.rad(wave * 2.2 * gust), 0, math.rad(math.cos(clock * 0.92 + flag.phase) * 1.7 * gust))
		elseif flag.part.Parent then
			flag.part.CFrame = flag.base
		end
	end

	for _, entry in ipairs(portalLights) do
		local pulse = 0.8 + math.sin(clock * 0.72 + entry.phase) * 0.2
		entry.light.Brightness = entry.brightness * pulse
		entry.light.Range = entry.range * (0.94 + pulse * 0.12)
	end
	for _, entry in ipairs(shipLights) do
		entry.light.Brightness = 0.52 + math.sin(clock * 1.05 + entry.phase) * 0.12
	end
	for _, entry in ipairs(buildingLights) do
		entry.light.Brightness = 0.36 + math.sin(clock * 0.65 + entry.phase) * 0.08
	end

	for _, cluster in ipairs(petalClusters) do
		local emit = islandNear and (root.Position - cluster.center).Magnitude < 82
		for _, emitter in ipairs(cluster.emitters) do
			if emitter.Enabled ~= emit then
				emitter.Enabled = emit
			end
		end
	end
end)

-- Expose compact local diagnostics for Studio playtest validation.
effects:SetAttribute("E04_AudioPlayers", #audioStates)
effects:SetAttribute("E04_PetalEmitters", #petalClusters * #petalOffsets)
effects:SetAttribute("E04_PortalLights", #portalLights)
effects:SetAttribute("E04_ShipLights", #shipLights)
effects:SetAttribute("E04_BuildingLights", #buildingLights)
effects:SetAttribute("E04_PennantParts", #pennants)
effects:SetAttribute("E04_Stage", "running")
