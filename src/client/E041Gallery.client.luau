-- Presentation only. The 25 private MeshParts are stored in the place.
local run=game:GetService("RunService")
local V=Vector3.new
local Y,Z=Vector3.yAxis,Vector3.zAxis
local source=game:GetService("ReplicatedStorage"):WaitForChild("E041Meshes")
local root=source:Clone()
root.Name="E041Gallery"
root.Parent=workspace
local function hide(v)
 if not v:IsA("BasePart") then return end
 local n=v.Name
 if v:IsA("SpawnLocation") and n=="AAH_IntegratedSpawn" then v.LocalTransparencyModifier=1 end
 if n=="AAH_CrystalFountain" or n:match("^AAH_Pavilion_") or n:match("^AAH_PortalSanctuary_") or n:find("AAH_EdgeGrassTuft") or n:match("^AAH_Portal_.+_EnergyHalo")
  or n:match("^AAH_DistantIsle_%d_Boulder") or n:match("^AAH_DistantIsle_%d_UndersideSpur") then
  v.LocalTransparencyModifier=1
 end
end

local spinning={}
local function spin(part,cf,speed,axis)
 table.insert(spinning,{part,cf,speed,axis})
end

local cf=root.Spray.CFrame
local drops=root.Spray
 run.Heartbeat:Connect(function()
  local t=(os.clock()*.82)%1
  drops.Size=Vector3.new(1,0,1)*((5.61-3.59*t)*2+.184)+Y*.30
  drops.CFrame=cf+Y*(1.09+10*t*(1-t)+2.63*t)
 end)

spin(root.Ripples,root.Ripples.CFrame,.08,Y)
for i,name in {"DawnSeal","TideSeal","EclipseSeal"} do
 local p=root[name]
 spin(p,p.CFrame,({.17,-.34,.105})[i],Z)
end
 local lamp=Instance.new("Part")
 lamp.Size=V(.1,.1,.1) lamp.Position=cf.Position+Y*6 lamp.Anchored=true lamp.Transparency=1
 lamp.CanCollide=false lamp.CanTouch=false lamp.CanQuery=false lamp.Parent=root
 local l=Instance.new("PointLight") l.Color=Color3.fromRGB(113,236,255) l.Range=12 l.Brightness=1.21 l.Parent=lamp
local function animate()
 local time=0
 run.RenderStepped:Connect(function(dt)
  time+=dt
  for _,v in spinning do
   v[1].CFrame=v[2]*CFrame.fromAxisAngle(v[4],v[3]*time)
  end
 end)
end
workspace.DescendantAdded:Connect(hide)
for _,p in workspace:GetDescendants() do hide(p) end
animate()
root:SetAttribute("Ready",true)
