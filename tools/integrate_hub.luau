local h=workspace.Map.AnimeAuctionHouseHub
assert(not h:FindFirstChild("E02_1"))
local center=h:FindFirstChild("AAH_Island_GreenCrown",true).Position-Vector3.new(0,47.15,0)
local a=game:GetService("AssetService")
local folder=Instance.new("Folder")
folder.Name="E02_1"
local count=0
local function build(src)
 local name,mtl,obj=unpack(src)
 local m=a:CreateEditableMesh()
 local colors,vertices={},{}
 for key,r,g,b in mtl:gmatch("newmtl (%w+)%s+Kd (%S+) (%S+) (%S+)") do
  colors[key]=m:AddColor(Color3.new(tonumber(r),tonumber(g),tonumber(b)),1)
 end
 local c
 for line in obj:gmatch("[^\r\n]+") do
  local k,x,y,z=line:match("^(%w+) (%S+) *(%S*) *(%S*)")
  if k=="v" then table.insert(vertices,m:AddVertex(Vector3.new(tonumber(x),tonumber(y),tonumber(z))))
  elseif k=="usemtl" then c=assert(colors[x],x)
  elseif k=="f" then
   local f=m:AddTriangle(vertices[tonumber(x)],vertices[tonumber(y)],vertices[tonumber(z)])
   m:SetFaceColors(f,{c,c,c})
   count+=1
  end
 end
 local status,content=a:CreateDataModelContentAsync(Content.fromObject(m))
 assert(status==Enum.CreateContentResult.Success,tostring(status))
 local p=a:CreateMeshPartAsync(content,{CollisionFidelity=Enum.CollisionFidelity.Box})
 p.Name=name p.Anchored=true p.CanCollide=false p.CanTouch=false p.CanQuery=false
 p.DoubleSided=true p.Color=Color3.new(1,1,1)
 p:SetAttribute("Triangles",#m:GetFaces())
 m:Destroy()
 return p
end
local spots={
 Island_GeologicalShell={0,47.79,0}, CrystalFountain={0,48.38,0},
 SkyfallWaterfall={-8,47.1,-48.6},
 Pavilion_Summon={24,47.88,-22,1.38},Pavilion_Shop={34,47.88,-9,1.52},
 Pavilion_Quests={0,47.88,31,1.58},Pavilion_Rankings={-28,47.88,-17,1.58},
 PortalSanctuary_Violet={0,48.13,-38},PortalSanctuary_Gilded={-32.91,48.13,19},
 PortalSanctuary_Azure={32.91,48.13,19},
 CherryTree_Variant_1={21,47.89,-36.4},CherryTree_Variant_2={42,47.89,0},CherryTree_Variant_3={21,47.89,36.4}
}
for _,src in sources do
 local p=build(src)
 local x,y,z,s=unpack(spots[p.Name:sub(5)])
 s=s or 1
 local pos=center+Vector3.new(x,y,z)
 local cf=CFrame.new(pos)
 if p.Name:find("Pavilion") or p.Name:find("Portal") then cf=CFrame.lookAt(pos,center+Vector3.yAxis*y) end
 if p.Name:find("Waterfall") then cf*=CFrame.Angles(0,math.pi,0) p.Transparency=.17 p.Material=Enum.Material.Neon end
 p.Size*=s
 p.CFrame=cf
 p.Parent=folder
 if p.Name:find("Cherry") then
  local twin=p:Clone() twin.Name..="_B"
  twin.CFrame=CFrame.new(center+Vector3.new(-x,y,-z))*CFrame.Angles(0,math.pi,0)
  twin.Parent=folder
 end
end
assert(count==20346 and #folder:GetChildren()==16)
local hidden=0
for _,v in h:GetDescendants() do
 if not v:IsA("BasePart") then continue end
 local n=v.Name
 if n:match("^AAH_Cliff") or n:match("^AAH_IslandKeel") or n:match("^AAH_Waterfall") or n:match("^AAH_CherryTree") or n:match("^AAH_Fountain") or n:match("^AAH_Station") or n:match("^AAH_Portal_") then
  if n:find("EnergyHalo") then
   v.Size=Vector3.new(7.48,7.7,.25)
   v.Position=Vector3.new(v.Position.X,center.Y+52.72,v.Position.Z)
   continue
  end
  v:SetAttribute("E02Transparency",v.Transparency)
  v:SetAttribute("E02Collision",v.CanCollide)
  v.Transparency=1
  if not (n:find("Foundation") or n:find("Paving") or n:find("Basin") or n:find("Threshold") or n:find("Trunk") or n:match("_%a+Column$") or n:find("PedestalLower")) then v.CanCollide=false end
  hidden+=1
 end
end
folder.Parent=h
for _,v in h:GetDescendants() do
 if not v:IsA("Part") then continue end
 if v.Name:find("TurfLobe") or v.Name:find("EdgeGrassTuft") or v.Name:find("ExposedRoot") or v.Name:find("GreenCrown") or v.Name:find("EdgePebble") then
 v:SetAttribute("E02Transparency",v.Transparency) v.Transparency=1
 elseif v.Name:find("EnergyHalo") then
 v.Shape=Enum.PartType.Cylinder v.Size=Vector3.new(.22,7.9,7.6)
 v.CFrame=v.CFrame*CFrame.Angles(0,math.pi/2,0)
 end
end
return {count,hidden,#folder:GetChildren()}
