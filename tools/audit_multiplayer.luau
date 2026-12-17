-- Run from Studio MCP in Edit mode on an isolated test copy.
assert(not game.ReplicatedStorage:FindFirstChild("E021Audit"))
local rs=game.ReplicatedStorage
local event=Instance.new("RemoteEvent") event.Name="E021Audit" event.Parent=rs
local s=Instance.new("Script") s.Name="AuditServer" s.Source=[==[
local results={}
local done=false
local function finish()
 if done then return end done=true
 game:GetService("StudioTestService"):EndTest(game.HttpService:JSONEncode(results))
end
task.delay(35,finish)
game.ReplicatedStorage.E021Audit.OnServerEvent:Connect(function(pl,data)
 results[pl.Name]=data
 local n=0 for _ in results do n+=1 end if n==2 then finish() end
end)
]==] s.Parent=game.ServerScriptService
local client=Instance.new('LocalScript') client.Name='AuditClient' client.Source=[==[
local folder=workspace:WaitForChild("Map"):WaitForChild("AnimeAuctionHouseHub"):WaitForChild("E02_1")
local stop=os.clock()+23
local function audit()
 local t={count=0,tri=0,colors=0,hash=0,vertices=0}
 local list=folder:GetChildren()
 table.sort(list,function(a,b) return a.Name<b.Name end)
 local seen={}
 for _,p in list do
  local m=p.MeshContent.Object
  if not m or p.Transparency>=1 then continue end
  t.count+=1
  local function mix(v) t.hash=(t.hash*131+math.round(v*10000))%2147483647 end
  for _,v in {p.CFrame:GetComponents(),} do mix(v) end
  mix(p.Size.X) mix(p.Size.Y) mix(p.Size.Z) mix(p.Transparency) mix(p.Material.Value)
  local k=p.Name:gsub("_B$","")
  if seen[k] then continue end
  seen[k]=true
  t.tri+=#m:GetFaces() t.colors+=#m:GetColors() t.vertices+=#m:GetVertices()
  for _,id in m:GetVertices() do local v=m:GetPosition(id) mix(v.X) mix(v.Y) mix(v.Z) end
  for _,id in m:GetColors() do local c=m:GetColor(id) mix(c.R) mix(c.G) mix(c.B) end
 end
 return t
end
local t repeat task.wait(.5) t=audit() until t.count==16 or os.clock()>stop
game.ReplicatedStorage.E021Audit:FireServer(t)
]==] client.Parent=game.StarterPlayer.StarterPlayerScripts
local ok,r=pcall(function() return game:GetService("StudioTestService"):ExecuteMultiplayerTestAsync(2,"E021") end)
event:Destroy() s:Destroy() client:Destroy() return tostring(ok).." "..tostring(r)
