local t={}
local params=RaycastParams.new()
params.RespectCanCollide=true
params.FilterType=Enum.RaycastFilterType.Exclude
local exclude={}
for _,pl in game.Players:GetPlayers() do table.insert(exclude,pl.Character) end
params.FilterDescendantsInstances=exclude
for _,id in {"Span0","Span2","Span3","Span4","Span5","WalkSurface"} do
 local count,miss,obstacle=0,0,0
 local gap=0
 for _,p in workspace:GetDescendants() do
  if p:IsA("BasePart") and (p.Name==id.."Floor" or p.Name:match("^"..id.."_")) then
   for _,s in {-2,0,2} do
    for j=0,32 do
     local q=p.CFrame*Vector3.new(p.Size.X*(j/32-.5),p.Size.Y/2,s)
     local hit=workspace:Raycast(q+Vector3.yAxis*1.35,-Vector3.yAxis*2.7,params)
     if not hit then miss+=1 else gap=math.max(gap,math.abs(hit.Position.Y-q.Y)) end
     if workspace:Raycast(q+Vector3.yAxis*.55,Vector3.yAxis*4.5,params) then obstacle+=1 end
     count+=1
    end
   end
  end
 end
 t[id]={count,miss,obstacle,gap}
end
return game.HttpService:JSONEncode(t)
