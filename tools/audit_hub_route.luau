-- Run via MCP in Client during solo Play from spawn.
local char=game.Players.LocalPlayer.Character
local h=char.Humanoid
local log={}
local function walk(x,z)
 h:MoveTo(Vector3.new(x,char:GetPivot().Y,z))
 local ok=h.MoveToFinished:Wait()
 local p=char:GetPivot().Position
 table.insert(log,string.format("%.1f %.1f %.1f %s",p.X,p.Y,p.Z,tostring(ok)))
 return ok and p.Y>21
end
for _,p in {{52,-47},{55,-48},{54,-53},{43,-55},{54,-64},{40,-57},{28,-71},{23,-56},{-3,-60},{9,-50},{-10,-41},{8,-34},{2,-26},{14,-22},{28,-4},{35,-20},{53,-26},{46,-39},{37,-51},{22,-52},{-7.35,-82.94},{-47,-105.8},{8,-140.8},{68,-145.8},{46.8,-92.5},{34,-57},{46.8,-92.5},{68,-145.8},{120,-105.8}} do assert(walk(unpack(p)),table.concat(log,' / ')) end
return table.concat(log,"\n")
