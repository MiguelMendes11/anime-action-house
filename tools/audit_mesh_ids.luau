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
local cp=game:GetService("ContentProvider")
local stop=os.clock()+22
repeat task.wait(.2) until #folder:GetChildren()>=16 or os.clock()>stop
local t={count=0,loaded=0,failed={}}
local parts,seen={},{}
for _,p in folder:GetChildren() do
 local uri=p.MeshContent.Uri
 if uri and uri:match("^rbxassetid://%d+$") and p.Transparency<1 and p.LocalTransparencyModifier<1 then
  t.count+=1
  if not seen[uri] then seen[uri]=true table.insert(parts,p) end
 end
end
cp:PreloadAsync(parts,function(uri,status)
 if status==Enum.AssetFetchStatus.Success then t.loaded+=1 else table.insert(t.failed,uri) end
end)
game.ReplicatedStorage.E021Audit:FireServer(t)
]==] client.Parent=game.StarterPlayer.StarterPlayerScripts
local ok,r=pcall(function() return game:GetService("StudioTestService"):ExecuteMultiplayerTestAsync(2,"E021") end)
event:Destroy() s:Destroy() client:Destroy() return tostring(ok).." "..tostring(r)
