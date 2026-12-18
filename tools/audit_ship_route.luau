-- Run via Studio MCP on the solo Play client at spawn. No teleports.
local c=game.Players.LocalPlayer.Character
local h=c.Humanoid
local frame=CFrame.new(158.5125,48,-30.806)*CFrame.Angles(0,math.rad(12),0)
local log={}
local function walk(index,x,z,land)
 local target=land and Vector3.new(x,0,z) or frame*Vector3.new(x,0,z)
 h:MoveTo(Vector3.new(target.X,c:GetPivot().Y,target.Z))
 local ok=h.MoveToFinished:Wait()
 local p=frame:PointToObjectSpace(c:GetPivot().Position)
 table.insert(log,string.format("%.1f %.1f %.1f %s",p.X,p.Y,p.Z,tostring(ok)))
 if index==9 then assert(p.Y>5,"Bow") end
 if index>=13 and index<=18 then assert(p.Y>11,"Quarterdeck") end
 if index>=28 and index<=33 then assert(p.Y< -3 and p.Y> -7,"Hold") end
 if index==23 then assert(math.abs(p.Y-3)<1,"Cabin") end
 return ok
end

local route={
    {77,-40.8,true}, -- Island and gangway
    {86,-40.8,true},
    {110,-39.6,true},
    {130,-36.5,true},
    {-10,-5},
    {-4,-5}, -- Forecastle
    {-4,-15},
    {0,-17},
    {0,-25},
    {0,-17},
    {-3,-8}, -- Stairs to the wheel
    {-8.45,0},
    {-8.45,16},
    {-5,17},
    {-5,22},
    {2,22},
    {-5,18},
    {-8.45,16},
    {-8.45,0}, -- Return to the chart room
    {-3,0},
    {-3,9},
    {0,12},
    {0,19},
    {0,11},
    {-2,6}, -- Hold and back
    {-2,-11},
    {5.5,-12},
    {5.5,5},
    {0,9},
    {0,-12},
    {2,0},
    {2,6},
    {5.5,4.5},
    {5.5,-12},
    {-3,-12}, -- Return to the island
    {-4,-5},
    {-10,-5},
    {128,-36.8,true},
    {107,-40,true},
    {81,-40.8,true},
    {47,-40.8,true},
}
for i,p in route do
    assert(walk(i,unpack(p)),"Stopped at "..i.." "..log[#log])
end
return table.concat(log,"\n")
