-- The server owns the anchored proxies and collisions. Load geometry per renderer.
local assets = game:GetService("AssetService")
local cache = {}
local function build(source)
    local mesh = assert(assets:CreateEditableMesh(), "EditableMesh unavailable")
    local colors, vertices = {}, {}
    local mtl, obj = unpack(require(source))
    for key, r, g, b in mtl:gmatch("newmtl (%w+)%s+Kd (%S+) (%S+) (%S+)") do
        colors[key] = mesh:AddColor(Color3.new(tonumber(r), tonumber(g), tonumber(b)), 1)
    end
    local color
    for line in obj:gmatch("[^\r\n]+") do
        local k, x, y, z = line:match("^(%w+) (%S+) *(%S*) *(%S*)")
        if k == "v" then
            table.insert(vertices, mesh:AddVertex(Vector3.new(tonumber(x), tonumber(y), tonumber(z))))
        elseif k == "usemtl" then
            color = assert(colors[x], x)
        elseif k == "f" then
            local face = mesh:AddTriangle(vertices[tonumber(x)], vertices[tonumber(y)], vertices[tonumber(z)])
            mesh:SetFaceColors(face, {color, color, color})
        end
    end
    local fixed = assets:CreateEditableMeshAsync(Content.fromObject(mesh), {FixedSize = true})
    mesh:Destroy()
    mesh = assert(fixed, "fixed mesh unavailable")
    local part = assets:CreateMeshPartAsync(Content.fromObject(mesh), {
        CollisionFidelity = Enum.CollisionFidelity.Box,
    })
    part.DoubleSided = true
    return {part = part, mesh = mesh, triangles = #mesh:GetFaces()}
end

return function(folder)
    local function apply(part)
        if not part:IsA("MeshPart") or part.MeshId ~= "" then return end
        local key = part.Name:gsub("_B$", "")
        local source = script:WaitForChild(key, 15)
        assert(source, key)
        if not cache[key] then cache[key] = build(source) end
        local data = cache[key]
        assert(data.triangles == part:GetAttribute("Triangles"), key)
        local size, cf = part.Size, part.CFrame
        part:ApplyMesh(data.part)
        part.Size, part.CFrame = size, cf
        part:SetAttribute("LocalTriangles", data.triangles)
    end
    local queue, running = {}, false
    local function enqueue(part)
        table.insert(queue, part)
        if running then return end
        running = true
        while #queue > 0 do
            local nextPart = table.remove(queue, 1)
            if nextPart.Parent == folder then
                local ok, err = pcall(apply, nextPart)
                if not ok then warn(nextPart.Name, err) end
            end
        end
        running = false
    end
    folder.ChildAdded:Connect(enqueue)
    for _, part in folder:GetChildren() do enqueue(part) end
end
