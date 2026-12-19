-- Run from Studio MCP in Edit mode on an isolated test copy.
assert(game.PlaceId==0 and game.GameId==0,"local only")
assert(not game.ReplicatedStorage:FindFirstChild("E041Audit"))
local rs=game.ReplicatedStorage
local event=Instance.new("RemoteEvent") event.Name="E041Audit" event.Parent=rs
local s=Instance.new("Script") s.Name="AuditServer" s.Source=[==[
local results={}
local done=false
local function finish()
 if done then return end done=true
 game:GetService("StudioTestService"):EndTest(game.HttpService:JSONEncode(results))
end
task.delay(53,finish)
game.ReplicatedStorage.E041Audit.OnServerEvent:Connect(function(pl,data)
 results[pl.Name]=data
 local n=0 for _ in results do n+=1 end if n==2 then finish() end
end)
]==] s.Parent=game.ServerScriptService
local client=Instance.new('LocalScript') client.Name='AuditClient' client.Source=[==[
local cp=game:GetService("ContentProvider")
local gallery=workspace:WaitForChild('E041Gallery',25)
local old=workspace:WaitForChild("Map"):WaitForChild("AnimeAuctionHouseHub"):WaitForChild("E02_1")
local untilLoaded=os.clock()+20
repeat task.wait(.2) until #old:GetChildren()>=16 or os.clock()>untilLoaded
local parts={} local ids={} local failures={} local loaded={}
for _,folder in {gallery,old} do
 for _,p in folder:GetChildren() do
  if p:IsA("MeshPart") then
   table.insert(parts,p)
   local id=p.MeshId:match("%d+$")
   if not id then table.insert(failures,p.Name) else ids[id]=true end
  end
 end
end
cp:PreloadAsync(parts,function(uri,status)
 local id=uri:match("%d+$")
 if id and ids[id] and status==Enum.AssetFetchStatus.Success then loaded[id]=true end
end)
local n=0 for id in ids do if loaded[id] then n+=1 else table.insert(failures,id) end end
local t={loaded=n,parts=#parts,failures=failures}
local deadline=os.clock()+35
repeat
 task.wait(.5)
 local a=workspace:FindFirstChild("E041Gallery")
 t.ready=a and a:GetAttribute("Ready") or false
 t.audio=0 t.mesh=0 t.petals=0
 for _,v in game:GetDescendants() do
  if v:IsA("AudioPlayer") and v.IsPlaying and v.IsReady then t.audio+=1 end
  if v:IsA("MeshPart") and v:GetAttribute("LocalTriangles") then t.mesh+=1 end
  if v.Name=="E04_SakuraPetals" and v.Enabled then t.petals+=1 end
 end
until (t.ready and t.audio==3 and t.mesh==16 and t.petals>0) or os.clock()>deadline
t.height=game.Players.LocalPlayer.Character:GetPivot().Y
game.ReplicatedStorage.E041Audit:FireServer(t)
]==] client.Parent=game.StarterPlayer.StarterPlayerScripts
local ok,r=pcall(function() return game:GetService("StudioTestService"):ExecuteMultiplayerTestAsync(2,"E041") end)
event:Destroy() s:Destroy() client:Destroy() return tostring(ok).." "..tostring(r)
