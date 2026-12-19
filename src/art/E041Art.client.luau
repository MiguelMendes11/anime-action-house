-- E04.1. Geometry generated in local coordinates, with no asset uploads.
local assets=game:GetService("AssetService")
local run=game:GetService("RunService")
local V=Vector3.new
local X,Y,Z=Vector3.xAxis,Vector3.yAxis,Vector3.zAxis
local pi,sin,cos,abs=math.pi,math.sin,math.cos,math.abs
local tau=2*pi
local root=Instance.new("Folder")
root.Name="E041Gallery"
root.Parent=workspace
local ink,blue,jade,sea,gold,ivory,scarlet,dark,amber=0x182338,0x29435e,0x116469,0x42b5aa,0xf1b659,0xffe6b5,0xb93731,0x462439,0xc67336
local hub=V(28,36.12,-40.806)
local function flat(a) return V(cos(a),0,sin(a)) end
local function wheel(a) return V(cos(a),sin(a),0) end
local colors,vertices,mesh,tris
local total=0
local function begin()
 mesh=assert(assets:CreateEditableMesh(),"E041 mesh memory")
 colors,vertices,tris={},{},0
end
local function vertex(p)
 local id=vertices[p]
 if not id then id=mesh:AddVertex(p) vertices[p]=id end
 return id
end
local function tri(a,b,c,col)
 if (b-a):Cross(c-a).Magnitude<.00001 then return end
 local k=colors[col]
 if not k then k=mesh:AddColor(Color3.fromHex(string.format("%06x",col)),1) colors[col]=k end
 local id=mesh:AddTriangle(vertex(a),vertex(b),vertex(c))
 mesh:SetFaceColors(id,{k,k,k})
 tris+=1
end
local function quad(a,b,c,d,col)
 tri(a,b,c,col) tri(a,c,d,col)
end
local function finish(name,cf,mat,alpha)
 local fixed=assert(assets:CreateEditableMeshAsync(Content.fromObject(mesh),{FixedSize=true}))
 mesh:Destroy()
 local p=assets:CreateMeshPartAsync(Content.fromObject(fixed),{CollisionFidelity=Enum.CollisionFidelity.Box})
 p.Name=name p.Anchored=true p.CanCollide=false p.CanTouch=false p.CanQuery=false
 p.DoubleSided=true p.Material=mat or Enum.Material.SmoothPlastic
 p.Transparency=alpha or 0 p.CastShadow=not alpha and mat~=Enum.Material.Neon
 p.CFrame=cf p:SetAttribute("Faces",tris) p.Parent=root
 total+=tris
 vertices=nil
 task.wait()
 return p
end
local function grid(n,m,fn,col)
 local row={}
 for i=0,n do
  local cur={}
  for j=0,m do
   cur[j]=fn(i/n,j/m)
   if i>0 and j>0 then quad(row[j-1],cur[j-1],cur[j],row[j],type(col)=="function" and col(i,j) or col) end
  end
  row=cur
 end
end
local function ball(o,r,c,n)
 n=n or 10
 grid(n,math.ceil(n*.55),function(t,u)
  local a=(u-.5)*pi
  return o+r*(flat(t*tau)*cos(a)+Y*sin(a))
 end,c)
end
local function tube(points,r,c,n)
 local last,prev
 for i,p in points do
  local tang=(points[math.min(i+1,#points)]-points[math.max(i-1,1)]).Unit
  local b=tang:Cross(abs(tang.Y)>.96 and Z or Y).Unit
  if last then b=(last-tang*last:Dot(tang)).Unit end
  local d=tang:Cross(b)
  local ring={}
  for j=1,n or 6 do
   local a=tau*j/(n or 6)
   ring[j]=p+(b*cos(a)+d*sin(a))*(type(r)=="table" and r[i] or r)
  end
  if last then
   for j=1,#ring do
    local k=j%#ring+1
    quad(ring[j],ring[k],prev[k],prev[j],c)
   end
  end
  prev=ring last=b
 end
 prev=nil
end
local function curve(n,fn,r,c,s)
 local a={}
 for i=0,n do a[i+1]=fn(i/n) end
 tube(a,r,c,s)
end
local function vase(rows,n)
 for i=2,#rows do
  local a,b=rows[i-1],rows[i]
  grid(n,1,function(t,u)
   local v=u==0 and a or b
   return flat(t*tau)*v[1]+Y*v[2]
  end,b[3])
 end
end
local function gem(o,x,y,z,c,d)
 local ring={x,z,-x,-z}
 for i,v in ring do
  local w=ring[i%4+1]
  tri(o+v,o+w,o+y,i%2==0 and c or d)
  tri(o+w,o+v,o-y,i%2==0 and d or c)
 end
end
local function hide(v)
 if not v:IsA("BasePart") then return end
 local n=v.Name
 if v:IsA("SpawnLocation") and n=="AAH_IntegratedSpawn" then v.LocalTransparencyModifier=1 end
 if n=="AAH_CrystalFountain" or n:match("^AAH_Pavilion_") or n:match("^AAH_PortalSanctuary_") or n:find("AAH_EdgeGrassTuft") or n:match("^AAH_Portal_.+_EnergyHalo")
  or n:match("^AAH_DistantIsle_%d_Boulder") or n:match("^AAH_DistantIsle_%d_UndersideSpur") then
  v.LocalTransparencyModifier=1
 end
end
local function architecture()
 local specs={
  {"Shop",V(70.535,35.96,-52.065),8.42,3.25,jade,0x248089,0xe5713f},
  {"Quests",V(28,35.96,3.194),8.6,3.8,0x8e302b,0xb34c36,0x4aa89c},
  {"Rankings",V(-9.611,35.96,-63.641),9.55,2.9,0x24395a,0x375680,gold},
  {"Summon",V(60.435,35.96,-70.538),8.16,3.65,0x492f60,0x705087,0xee8fad},
 }
 for id,v in specs do
  local name,pos,w,rise,tile,light,cloth=unpack(v)
  local z=(pos-V(hub.X,pos.Y,hub.Z)).Unit
  local cf=CFrame.fromMatrix(pos,Y:Cross(z),Y,z)
  begin()
  local function roof(h,width,depth,lift,top)
   -- A stepped pavilion has an open rectangular throat instead of a buried ridge.
   local stepped=id>=3 and not top
   local ridge=width*(top and .255 or id==4 and .28 or .49)
   local function corner(s,t,u)
    if top then
     local x=u<=.5 and ridge+(3.18-ridge)*2*u or 3.18+(width-3.18)*(2*u-1)
     local z=u<=.5 and 3.56*u or 1.78+(depth-1.78)*(2*u-1)
     return V(s*x,h+lift*(1-u)^2+1.56*math.max(0,2*u-1)^3,t*z)
    end
    local x0=stepped and 3.18 or ridge
    local z0=stepped and 1.78 or 0
    local height=stepped and lift*.615 or lift
    return V(s*(x0+(width-x0)*u),h+height*(1-u)^2+1.56*u^4,t*(z0+(depth-z0)*u))
   end
   for k=0,3 do
    local sx=k<2 and 1 or -1
    local sz=(k==0 or k==3) and 1 or -1
    local function surface(t,u)
     local p=corner(sx,sz,u)
     local q=k%2==0 and corner(-sx,sz,u) or corner(sx,-sz,u)
     local curl=top and math.max(0,2*u-1)^3 or u^4
     return p:Lerp(q,t)-Y*(1.49*curl*(1-(2*t-1)^6))
    end
    local count=k%2==0 and 24 or 16
    grid(count,12,surface,function(i,j) return j==12 and ink or i%4==0 and light or tile end)
    grid(count,1,function(t,u) return surface(t,1)-Y*.36*u end,scarlet)
    grid(count,12,function(t,u) return surface(t,u)-Y*.36 end,dark)
    if not top and k%2==0 then
     -- A purlin sits on the rafter tops. Its upper edge uses the same roof vertices.
     local u=stepped and 9/12 or 10/12
     local function seat(j)
      local p=surface(j/count,u)-Y*.36
      return p,V(p.X,7.605,p.Z)
     end
     for j=3,count-4 do
      local a,b=seat(j)
      local c,d=seat(j+1)
      quad(a,b,d,c,dark)
     end
    end
    for i=2,count-2,2 do
     curve(12,function(u) return surface(i/count,u)+Y*.052 end,.063,light,4)
    end
    curve(count,function(t) return surface(t,1)-Y*.04 end,.095,gold,5)
    curve(12,function(t) return surface(0,t)+Y*.12 end,.15,gold)
    local p=surface(0,1)
    tube({p,p+V(.32*sx,.33,.3*sz),p+V(.57*sx,1.14,.5*sz)},{.23,.18,.018},gold)
    if not top then
     tube({p-Y*.24,p-Y*1.42},.043,gold,4)
     gem(p-Y*1.62,X*.2,Y*.48,Z*.2,cloth,gold)
    end
   end
   if stepped then return end
   for _,s in {-1,1} do
    tube({Y*(h+lift),V(s*ridge,h+lift,0),V(s*(ridge+.8),h+lift+.32,0),V(s*(ridge+1.2),h+lift+1.02,0)},{.24,.24,.18,.025},ink,8)
   end
  end
  -- Open rafters, supported by the lintels at 7.305.
  for x=-4,4 do
   tube({V(x,1,3.68),V(x,6.8,3.68)},.083,dark,4)
  end
  for j=0,2 do tube({V(-4.65,1+j*2.76,3.71),V(4.65,1+j*2.76,3.71)},.125,scarlet,4) end
  for j=0,id do
   local p=V((j-id/2)*1.64,2.45,3.82)
   gem(p,X*.7,Y*1.12,Z*.11,tile,light)
   gem(p+Z*.1,X*.4,Y*.73,Z*.07,cloth,gold)
  end
  for x=-6,6 do
   local function at(s,t,z) return V(x+.115*s,7.455+.15*t,5.84*z) end
   local c=x%2==0 and amber or dark
   for _,s in {-1,1} do
    quad(at(s,-1,-1),at(s,-1,1),at(s,1,1),at(s,1,-1),c)
    quad(at(-1,s,-1),at(-1,s,1),at(1,s,1),at(1,s,-1),c)
    quad(at(-1,-1,s),at(-1,1,s),at(1,1,s),at(1,-1,s),amber)
   end
  end
  for _,s in {-1,1} do
   for _,q in {-1,1} do
    local foot=V(4.68*s,5.38,3.4*q)
    tube({foot+X*s*.31,foot+V(s*.83,.68,0),foot+V(s*1.79,1.31,0)},.18,amber,5)
    local endY=q<0 and 6.755 or 7.305
    local function brace(x,t,h)
     return V(s*(4.68+.32*t+x*.108),5.61+(endY-5.61)*t,q*(3.73+1.54*t+h*.17*t))
    end
    for _,r in {-1,1} do
     tri(brace(r,0,0),brace(r,1,-1),brace(r,1,1),scarlet)
     quad(brace(-1,0,0),brace(1,0,0),brace(1,1,r),brace(-1,1,r),scarlet)
    end
   end
   for j=0,4 do
    local x=4.68*s
    local z=2.95-j*.75
    tube({V(x,.85,z),V(x,6.695,z)},.092,dark,4)
    if j>0 then quad(V(x,1,z),V(x,6.695,z),V(x,6.695,z+.75),V(x,1,z+.75),ivory) end
   end
   for j=1,4 do tube({V(4.68*s,j+.9,-.1),V(4.68*s,j+.9,3.16)},.075,amber,4) end
   for j=1,3 do
    local p=V(s*5.94,3.15+j*.84,-4.56)
    gem(p,X*(.17+.055*j),Y*.36,Z*.04,ivory,gold)
   end
  end
  -- Each service counter carries the insignia of its house.
  for _,sign in {-1,1} do
   tube({V(sign*3.89,.97,-4.46),V(sign*3.89,2.85,-4.46)},.084,gold,5)
   if id~=2 then
    tube({V(0,1.08,-4.46),V(sign*3.91,1.08,-4.46)},.067,amber,5)
    tube({V(0,2.69,-4.46),V(sign*3.91,2.69,-4.46)},.067,amber,5)
   end
  end
  if id~=2 then
   local o=V(0,1.9,-4.53)
   curve(24,function(t) return o+wheel(t*tau)*.76 end,.058,gold,5)
   for j=1,id+2 do
    local a=j*tau/(id+2)
    gem(o+wheel(a)*.36,wheel(a+pi/2)*.15,wheel(a)*.32,Z*.06,cloth,ivory)
   end
  end
  local base=8.07
  roof(base,w,6.66,rise,false)
  if id>=3 then
   local y=base+rise
   local bottom=base+rise*.615
   local crown=y+.96
   local upperW=id==3 and 6.2 or 4.86
   local upperLift=id==4 and 2.75 or 1.98
   local cap=crown+upperLift*.25-.36
   for _,s in {-1,1} do
    quad(V(-3.18,bottom-.36,s*1.78),V(3.18,bottom-.36,s*1.78),V(3.18,cap,s*1.78),V(-3.18,cap,s*1.78),ink)
    quad(V(s*3.18,bottom-.36,-1.78),V(s*3.18,bottom-.36,1.78),V(s*3.18,cap,1.78),V(s*3.18,cap,-1.78),scarlet)
    for x=-5,5 do tube({V(x*.53,bottom+.07,s*1.84),V(x*.53,cap,s*1.84)},.07,gold,4) end
    for _,h in {bottom+.06,cap} do
     tube({V(-3.24,h,s*1.82),V(3.24,h,s*1.82)},.087,amber,4)
     tube({V(s*3.22,h,-1.82),V(s*3.22,h,1.82)},.087,amber,4)
    end
   end
   -- At u=.5 the soffit and the four wall tops share the exact same perimeter.
   roof(crown,upperW,3.48,upperLift,true)
   if id==4 then
    local seat=crown+upperLift+.21
    tube({Y*seat,Y*(seat+.24)},.31,gold,8)
    gem(Y*(seat+1.46),X*.66,Y*1.34,Z*.66,cloth,gold)
   end
  elseif id==1 then
   for i=-3,3 do
    local p=V(i*1.54,7.29,-5.585)
    grid(5,4,function(t,u) return p+V((t-.5)*1.49,-u*(1.09+.13*sin(pi*t)),(.105*sin(t*tau)-.12)*u) end,i%2==0 and cloth or 0xb74432)
    gem(p-Y*.58-Z*.18,X*.18,Y*.31,Z*.05,gold,ivory)
   end
  else
   for _,s in {-1,1} do
    -- Built-in scroll shelves. End boards rest on the veranda and join the screen.
    for _,z in {.21,2.87} do
     quad(V(3.65*s,.85,z),V(4.55*s,.85,z),V(4.55*s,5.28,z),V(3.65*s,5.28,z),dark)
     tube({V(3.65*s,.85,z),V(3.65*s,5.34,z)},.08,amber,4)
    end
    for level=0,3 do
     local y=1.05+level*1.4
     quad(V(3.65*s,y,.21),V(4.55*s,y,.21),V(4.55*s,y,2.87),V(3.65*s,y,2.87),amber)
     tube({V(3.65*s,y,.21),V(3.65*s,y,2.87)},.086,dark,4)
     if level<3 then
      for j=1,5 do
       local p=V(4.09*s,y,.47+(j-1)*.53)
       local top=p+Y*(.74+.12*((j+level)%3))
       tube({p,top},.19,(j+level)%2==0 and ivory or jade,8)
       tube({top-Y*.13,top},.2,gold,8)
       ball(top,V(.19,.06,.19),dark,6)
      end
     end
    end
    gem(V(s*3,1.9,-4.49),X*.42,Y*.47,Z*.1,cloth,gold)
   end
  end
  finish(name,cf)
 end
end

local spinning={}
local function spin(part,cf,speed,axis)
 table.insert(spinning,{part,cf,speed,axis})
end
local function fountain()
 local cf=CFrame.new(28,36.54,-40.806)*CFrame.Angles(0,pi/2,0)
 begin()
 vase({{0,0},{6.5,0,ink},{6.5,.28,blue},{6.21,.41,gold},{6.14,.86,ink},{6.33,1.02,jade},{6.33,1.12,gold},{5.76,1.12,ivory},{5.67,.63,sea},{0,.63,jade}},48)
 vase({{0,.76},{2.9,.76,jade},{2.43,1.4,blue},{1.48,1.85,gold},{1.21,2.94,jade},{2.48,3.52,ink},{2.57,3.7,gold},{0,3.7,sea}},36)
 for i=1,24 do
  local a=i*tau/24
  local d=flat(a)
  local side=flat(a+pi/2)
  gem(d*6.235+Y*.67,side*.42,Y*.27,d*.12,gold,amber)
  if i%2==0 then
   grid(8,6,function(t,u)
    return d*(1.19+1.82*t)+side*((u-.5)*1.45*sin(t*pi)^.7)+Y*(2.3+1.68*t^2+.25*abs(2*u-1)*sin(t*pi))
   end,function(_,j) return (j==1 or j==6) and gold or jade end)
  end
 end
 finish("Lotus",cf)
 begin()
 -- Matched koi in counterpoise. Vary cross section along the spine.
 for _,s in {-1,1} do
  local base=s==1 and 0xe04425 or 0x137d88
  local shade=s==1 and 0x9a2826 or 0x163f66
  local light=s==1 and 0xff9342 or 0x60dacc
  local function path(t)
   return V(s*(.68+3.13*sin(pi*t*.95)),3.06+t*9.7,-s*1.32*cos(pi*t))
  end
  local function basis(t)
   local f=(path(t+.001)-path(t-.001)).Unit
   local d=f:Cross(Z).Unit*s
   return f,d,d:Cross(f).Unit
  end
  local function skin(t,u,h)
   local f,d,z=basis(t)
   local r=.14+1.4*math.max(0,sin(t*pi))^.52*(.38+t)
   return path(t)+(d*cos(u)*1.16+z*sin(u)*.81)*(r+(h or 0))
  end
  grid(36,20,function(t,u) return skin(t,tau*u) end,function(i,j)
   if j>=9 and j<=12 then return ivory end
   if i>28 then return j%4==0 and light or base end
   return (math.floor(i/4)+math.floor(j/3))%5==0 and ivory or j%3==0 and light or base
  end)
  for k=1,9 do
   local t=.22+k*.053
   for j=-4,4 do
    local a=j*.42+(k%2)*.21
    curve(4,function(u) return skin(t-.027*sin(u*pi),a+u*.4,.019) end,.026,gold,3)
   end
  end
  for _,side in {-1,1} do
   local f,d,z=basis(.84)
   local p=skin(.84,side*1.32)
   ball(p,V(.34,.34,.34),gold)
   ball(p+z*side*.17,V(.24,.24,.24),ink)
   ball(p+z*side*.37+Y*.08,V(.078,.078,.078),ivory,6)
   curve(9,function(t) return skin(.73+.04*sin(pi*t),side*(.15+t*2.52),.04) end,.062,gold)
   curve(14,function(t) return skin(.957,side*1.33)+V(s*(2.8*t-1.45*sin(pi*t)),1.15*sin(t*tau)-1.41*t,side*t*1.28) end,.046,gold,5)
   -- Fine ribbed pectoral and forked caudal fins.
   for _,tail in {true,false} do
    local function fin(t,u)
     if tail then
      return path(.14*(1-t))+V(s*t*(1.4+2.8*u),-t*(1.9-1.65*u)+.51*sin(pi*t),side*t*(.84+1.5*u))
     end
     return skin(.6+.12*u,side*1.69)+V(s*t*(1+1.48*u),-t*(3.25-1.95*u)+sin(t*pi)*.44,side*t*(2.55-.47*u))
    end
    grid(8,8,fin,function(i,j) return i==8 and gold or j%2==0 and light or shade end)
    for j=0,8,2 do curve(6,function(t) return fin(t,j/8) end,.04,gold,4) end
   end
  end
  grid(32,3,function(t,u)
   local k=.14+t*.68
   local _,d=basis(k)
   return skin(k,0)+d*(u*(.84+.24*cos(t*16*pi))*sin(t*pi))-Y*u*.6
  end,function(i,j) return j==3 and gold or i%2==0 and shade or light end)
  ball(path(1),V(.29,.22,.23),gold)
 end
 finish("Koi",cf)
 begin()
 ball(Y*13.6,V(.97,.97,.97),0xffe39a,22)
 finish("Pearl",cf,Enum.Material.Neon)
 begin()
 for i=1,2 do curve(64,function(t) return wheel(t*tau)*(i==1 and 5.89 or 6.1)+Y*9.1-Z*2.28 end,.065,gold) end
 for i=1,36 do
  local d=wheel(i*tau/36)
  gem(d*6.13+Y*9.1-Z*2.28,wheel(i*tau/36+pi/2)*.13,d*(i%3==0 and .64 or .25),Z*.085,ivory,gold)
 end
 finish("Aureole",cf)
 begin()
 vase({{0,.89},{5.76,.89,0x29b4ce}},56)
 for i=1,12 do
  local d=flat(tau*(i+.5)/12)
  local e=flat(tau*(i+.5)/12+pi/2)
  grid(12,5,function(t,u)
   return d*(2.25+1.97*t)+e*((u-.5)*(.68-.21*t))+Y*(3.73+.55*t-3.43*t*t)
  end,function(_,j) return j==1 and 0xadffff or 0x51ccea end)
 end
 finish("SilkWater",cf,Enum.Material.SmoothPlastic,.12)
 begin()
 for i=1,8 do
  local d=flat(i*tau/8)
  curve(20,function(t) return d*(5.61-3.59*t)+Y*(1.09+10*t*(1-t)+2.63*t) end,.065,0x78eaff,5)
 end
 finish("Jets",cf,Enum.Material.Neon,.38)
 begin()
 for i=1,8 do ball(flat(i*tau/8)*5.61,V(.092,.15,.092),0xb6ffff,6) end
 local drops=finish("Spray",cf,Enum.Material.Neon,.15)
 run.Heartbeat:Connect(function()
  local t=(os.clock()*.82)%1
  drops.Size=Vector3.new(1,0,1)*((5.61-3.59*t)*2+.184)+Y*.30
  drops.CFrame=cf+Y*(1.09+10*t*(1-t)+2.63*t)
 end)
 begin()
 for i=1,12 do
  local d=flat(tau*(i+.5)/12)
  for j=1,3 do
   curve(10,function(t) return d*4.2+flat(pi*t+i+j)*(.21*j)+Y*(.923+j*.012) end,.029,0xbfffff,4)
  end
 end
 spin(finish("Ripples",cf,Enum.Material.Neon,.26),cf,.08,Y)
 local lamp=Instance.new("Part")
 lamp.Size=V(.1,.1,.1) lamp.Position=cf.Position+Y*6 lamp.Anchored=true lamp.Transparency=1
 lamp.CanCollide=false lamp.CanTouch=false lamp.CanQuery=false lamp.Parent=root
 local l=Instance.new("PointLight") l.Color=Color3.fromRGB(113,236,255) l.Range=12 l.Brightness=1.21 l.Parent=lamp
end
local function gates()
 for i,spec in {{"Dawn",150,0xffb843,0xc14c30},{"Tide",30,0x58eafa,0x16718c},{"Eclipse",-90,0xdca1ff,0x573276}} do
  local name,a,lit,deep=unpack(spec)
  local d=flat(math.rad(a))
  local cf=CFrame.lookAt(hub+d*38+Y*4.72,hub+d*39+Y*4.72)
  begin()
  grid(40,5,function(t,u)
   local widths={6.8,6.8,6.4,6.4,5.8,0}
   local heights={-5.15,-4.61,-4.49,-4.26,-4.05,-4.05}
   local k=math.round(u*5)+1
   return flat(t*tau)*V(1,0,.49)*widths[k]+Y*heights[k]
  end,function(_,j) return ({ink,gold,blue,deep,ink})[j] end)

  for _,s in {-1,1} do
   local p=X*4.27*s
   tube({p-Y*4.52,p-Y*3.62,p-Y*3.38,p+Y*1.65},{.96,1.03,.74,.61},ink,8)
   for _,y in {-3.66,-3.31,.75,1.35} do tube({p+Y*y,p+Y*(y+.18)},y<0 and 1.03 or .74,gold,8) end
   for j=1,3 do
    local start=p+V(s*.47,-3.5+.4*j,0)
    local function plume(t,u)
     local lift=i==2 and 4.9 or i==3 and 3.68 or 2.7
     local reach=i==1 and 1.42 or i==3 and .73 or 1
     local curl=i==2 and 1.24*sin(t*pi*1.56) or 0
     return start+V(s*((4.3-.67*j)*reach*t+sin(t*pi)*u*.81+curl),t*(lift+j*1.34)-sin(t*pi)*(.67+u),.3*j+sin(t*pi)*.3)
    end
    grid(14,4,plume,function(_,k) return k==1 and gold or k==2 and lit or deep end)
    curve(14,function(t) return plume(t,1) end,.092,gold)
   end
  end
  for j=0,2 do
   curve(40,function(t) return wheel(t*pi)*(4.33+.37*j)+Z*(.42-.39*j) end,j==1 and .36 or .14,j==1 and ink or gold,8)
  end
  for j=0,16 do
   local a=j*pi/16
   local len=i==1 and (j%2==0 and 1.68 or .76) or i==2 and .34+.88*abs(cos(a*3)) or .3+1.46*sin(a)^9
   gem(wheel(a)*(5+len*.5),wheel(a+pi/2)*.31,wheel(a)*len*.62,Z*.28,j%2==0 and lit or gold,deep)
  end
  if i==3 then
   curve(24,function(t) return V((t-.5)*14,4.99+1.36*(2*t-1)^4,-.26) end,.21,ink)
   for _,s in {-1,1} do
    local p=V(s*6.65,6,-.26)
    tube({p,p-Y*2.43},.038,gold)
    gem(p-Y*2.54,X*.26,Y*.64,Z*.26,lit,gold)
   end
  end
  finish(name,cf)
  begin()
  grid(56,12,function(t,u)
   return wheel(t*tau)*3.98*u-Z*(.28+1.24*(1-u)^2)
  end,function(j,k) return k<5 and ink or k==12 and lit or (j+math.floor(k*1.64))%9<2 and blue or deep end)
  finish(name.."Well",cf,Enum.Material.SmoothPlastic,.09)
  begin()
  for j=1,3 do
   curve(28,function(t) return wheel(t*1.78+j*tau/3)*(3.6-t*.53)+Z*.05 end,.048,lit,4)
  end
  for j=1,24 do
   local a=j*tau/24
   gem(wheel(a)*3.73+Z*.11,wheel(a+pi/2)*.079,wheel(a)*.19,Z*.06,ivory,lit)
  end
  if i==1 then
   for j=1,8 do local d=wheel(j*pi/4) gem(d*1.5+Z*.1,wheel(j*pi/4+pi/2)*.3,d*.85,Z*.15,lit,gold) end
   ball(Z*.13,V(.78,.78,.2),lit,16)
  elseif i==2 then
   for j=1,3 do curve(24,function(t) return wheel(t*pi*1.38+j*tau/3)*(.23+2.22*t)+Z*.16 end,.105,lit) end
  else
   grid(36,1,function(t,u) return wheel(t*tau)*(1.56-.33*u)+X*.31*u+Z*.15 end,lit)
   gem(X*.37+Z*.2,X*.32,Y*.89,Z*.11,ivory,lit)
  end
  spin(finish(name.."Seal",cf,Enum.Material.Neon,.12),cf,({.17,-.34,.105})[i],Z)
 end
end

local function arrival()
 -- Continue the existing 17.5-stud circular paving up to the first stone on the dock path.
 local function floorY(x)
  return .124-.188*math.clamp((x-17.5)/7.6,0,1)
 end
 local function paving(x,z,lift)
  return V(x,floorY(x)+(lift or 0),z)
 end
 local function edge(side,t)
  local w=2.7+1.03*(1-t)^2
  return paving(17.1+8*t,w*side)
 end
 begin()
 for _,s in {-1,1} do
  grid(32,1,function(t,u)
   local p=edge(s,t)
   return p-Y*(u*.54)
  end,blue)
 end
 grid(10,32,function(t,u)
  return edge(-1,u):Lerp(edge(1,u),t)
 end,function(i,j)
  if i==1 or i==10 then return j%4==0 and 0x46536a or 0x374458 end
  return (math.floor((j-1)/4)+math.floor((i-1)/2))%2==0 and 0xb4a798 or 0xc5b7a5
 end)
 for _,s in {-1,1} do
  for _,f in {.81,.94} do curve(16,function(t)
   local p=edge(s,t)
   return paving(p.X,p.Z*f,.022)
  end,.03,gold,5) end
  for j=1,6 do
   local p=edge(s,j/7)
   gem(paving(p.X,p.Z*.875,.033),X*.21,Y*.019,Z*.15,amber,ivory)
  end
 end
 -- The petal medallion follows the slope and stays within the existing border.
 local function disc(r,a,lift) return paving(20.35+r*cos(a),r*sin(a),lift) end
 for _,b in {{0,1.92,0x244450},{1.92,2.01,gold},{2.01,2.18,ink},{2.18,2.24,amber}} do
  grid(64,1,function(t,u) return disc(b[1]+(b[2]-b[1])*u,t*tau,.027) end,b[3])
 end
 for j=1,8 do
  local a=j*tau/8
  for _,s in {-1,1} do
   grid(1,8,function(t,u)
    return disc(.32+1.45*u,a+s*t*sin(pi*u)*.285,.043)
   end,s==1 and 0x68bcb3 or 0x308687)
   curve(10,function(u) return disc(.32+1.45*u,a+s*sin(pi*u)*.285,.052) end,.022,gold,4)
  end
 end
 grid(20,1,function(t,u) return disc(u*.31,t*tau,.053) end,gold)
 finish("Arrival",CFrame.new(hub))
end
local function meadow()
 -- Barycentric interpolation on the original upper shell, excluding its skirt.
 local verts,faces={},{}
 local source=require(game.ReplicatedStorage.E021Geometry.AAH_Island_GeologicalShell)[2]
 for line in source:gmatch("[^\r\n]+") do
  local op,x,y,z=line:match("^(%w+) (%S+) (%S+) (%S+)")
  if op=="v" then
   table.insert(verts,V(tonumber(x)*1.28,tonumber(y)-.33,tonumber(z)*1.28))
  elseif op=="f" then
   local a,b,c=verts[tonumber(x)],verts[tonumber(y)],verts[tonumber(z)]
   if math.min(a.Y,b.Y,c.Y)>=-.331 and math.max(a.Y,b.Y,c.Y)<-.12 then
    table.insert(faces,{a,b-a,c-a})
   end
  end
 end
 local function ground(p)
  for _,f in faces do
   local a,b,c=f[1],f[2],f[3]
   local d=p-a
   local det=b.X*c.Z-b.Z*c.X
   if abs(det)<.001 then continue end
   local u,v=(d.X*c.Z-d.Z*c.X)/det,(b.X*d.Z-b.Z*d.X)/det
   if u>=0 and v>=0 and u+v<=1 then
    local normal=b:Cross(c).Unit
    return a+b*u+c*v,normal.Y>0 and normal or -normal
   end
  end
 end
 local rng=Random.new(41044)
 local function rand(a,b) return rng:NextNumber(a,b) end
 local obstacles={}
 for _,part in workspace:WaitForChild("E02_2"):GetChildren() do
  if not part:IsA("BasePart") then continue end
  local name=part.Name:match("^(%a+)_")
  if name=="Moss" or name=="Knoll" or name=="RiverRock" or name=="Seat" or name=="Andesite" or name=="TrunkCollider" then
   table.insert(obstacles,{part.CFrame,part.Size*.5})
  end
 end
 local function clear(p)
  if p.Magnitude<19 or p.Magnitude>54 or p.X< -26 and abs(p.Z)<13 then return false end
  for _,angle in {-149,-130,-90,-70,-42.5,-15,0,30,90,150,180} do
   local d=flat(math.rad(angle))
   if p:Dot(d)>0 and abs(p:Dot(d:Cross(Y)))<5.1 then return false end
  end
  for _,angle in {-149,-42.5,-15,90} do
   if (p-flat(math.rad(angle))*44).Magnitude<11.4 then return false end
  end
  for _,angle in {-90,30,150} do if (p-flat(math.rad(angle))*38).Magnitude<9.5 then return false end end
  for _,v in obstacles do
   local q=v[1]:PointToObjectSpace(hub+p)
   if abs(q.X)<v[2].X+.38 and abs(q.Z)<v[2].Z+.38 then return false end
  end
  return true
 end
 begin()
 local clumps,leaves=0,0
 local function pigment(c)
  if not colors[c] then colors[c]=mesh:AddColor(Color3.fromHex(string.format("%06x",c)),1) end
  return colors[c]
 end
 -- Both sides receive sky light; retain the darker root even on backlit slopes.
 local normals={}
 for i=1,12 do normals[i]=mesh:AddNormal((Y+flat(i*tau/12)*.44).Unit) end
 local function bladeFace(a,b,c,n,lo,mid,hi)
  local ia,ib,ic=vertex(a),vertex(b),vertex(c)
  local face=mesh:AddTriangle(ia,ib,ic)
  mesh:SetFaceNormals(face,{n,n,n})
  mesh:SetFaceColors(face,{lo,mid,hi})
  tris+=1
 end
 for i=1,290 do
  local p=flat(rand(0,tau))*rand(20,53)
  if not clear(p) then continue end
  local axis=flat(rand(0,tau))
  local breeze=flat(.84+.44*sin(p.Z*.13))
  local scale=rand(.55,1.1)
  local tint=({0x78a953,0x689e63,0x92b65e,0x5a975e})[rng:NextInteger(1,4)]
  for j=1,rng:NextInteger(4,10) do
   local q=p+axis*rand(-2.1,2.1)+axis:Cross(Y)*rand(-1.08,1.08)
   if not clear(q) then continue end
   local o,up=ground(q)
   if not o then continue end
   clumps+=1
   local phase=rand(0,tau)
   local height=scale*rand(.42,.86)
   for k=1,rng:NextInteger(4,7) do
    local d=flat(phase+2.4*k+rand(-.32,.32))
    local side=d:Cross(up).Unit
    local length=height*rand(.67,1.23)
    local lean=d*rand(.25,.79)+breeze*.21
    local width=rand(.034,.069)*scale
    local start=o+d*.046-up*.008
    local function leaf(t)
     local center=start+length*(up*(t*1.44-.54*t*t)+lean*t*t)
     local w=(side+d*(t*.44))*width*(1-t*t)*(.74+.37*sin(t*pi))
     return center-w,center+w
    end
    local a,b=leaf(0)
    local c,d1=leaf(.43)
    local e,f=leaf(.76)
    local n=normals[(i+j+3*k)%12+1]
    local foot,stem= pigment(0x436b43),pigment(tint)
    local tip=pigment(k%3==1 and 0xc1d771 or 0x98c165)
    bladeFace(a,b,d1,n,foot,foot,stem)
    bladeFace(a,d1,c,n,foot,stem,stem)
    bladeFace(c,d1,f,n,stem,stem,tip)
    bladeFace(c,f,e,n,stem,tip,tip)
    bladeFace(e,f,leaf(1),n,tip,tip,tip)
    leaves+=1
   end
   if j==1 and i%4==0 then
    local bud=o+up*(height+.18)+breeze*.15
    tube({o,bud},.015,0x739b4e,3)
    for k=1,5 do
     local d=flat(k*tau/5)
     tri(bud,bud+up*.064+d*.116+d:Cross(up)*.068,bud+up*.064+d*.116-d:Cross(up)*.068,i%2==0 and ivory or 0xff9980)
    end
   end
  end
 end
 local grass=finish("Meadow",CFrame.new(hub))
 grass.CastShadow=false
 grass:SetAttribute("Clumps",clumps)
 grass:SetAttribute("Blades",leaves)
end
local function islands()
 begin()
 for i,v in {{-47,27.4,-105.806,13.5},{8,23.4,-140.806,11.475},{68,28.4,-145.806,13.5},{120,24.4,-105.806,10.8}} do
  local o=V(v[1],v[2],v[3])-hub
  local function rim(a,h)
   local k=({1,.995,.96,.76,.53,.24,.012})[h]
   local y=({-.06,-.66,-1.5,-4.35,-7.8,-11.1,-14.6})[h]
   local jitter=(h-1)*.022*sin(a*7+i+h)
   return o+flat(a)*v[4]*(k+jitter*k)+Y*(y+math.min(h-1,3)*.19*cos(5*a+i))+X*.054*(h-1)^2
  end
  grid(36,6,function(t,u) return rim(t*tau,1+math.round(u*6)) end,function(j,k)
   if k==1 then return 0x588149 elseif k==2 then return 0x735044 end
   return ({0x445169,0x596079,0x333b53,0x655865})[1+(j*7+k*i)%4]
  end)
  for j=1,16 do
   local a=j*tau/16
   local d=flat(a)
   local p=o+d*v[4]*.82-Y*(3+.56*cos(7*a))
   tube({p+d*.8+Y*1.95,p,p-d*1.8-Y*(2.42+sin(5*a)),p-d*3.34-Y*(4.4+1.77*cos(7*a))},{.54,1.52,1.07,.01},j%3==0 and blue or 0x525d73,6)
   if j%2==0 then
    local b=o+d*(v[4]-.28)-Y*.31
    curve(9,function(t) return b+d*(.16+.44*sin(t*pi))-Y*t*(2+.8*sin(3*a)) end,.073,0x416440,4)
    for k=1,5 do
     local t=k/6
     local q=b+d*(.16+.44*sin(t*pi))-Y*t*(2+.8*sin(3*a))
     gem(q,d:Cross(Y)*.22,Y*.38,d*.16,0x669447,0x456741)
    end
   end
  end
 end
 finish("SkyReefs",CFrame.new(hub))
end
local function bridges()
 local model=workspace:WaitForChild("E041Crossings")
 begin()
 for _,p in model:GetChildren() do
  if p.Name:match("Rail$") and p.Color.R>.38 then
   local function at(u,h) return p.CFrame*V(u*p.Size.X,h,0)-hub end
   for j=-1,1 do
    local x=j*.30
    tube({at(x-.144,.01),at(x,.7),at(x+.144,.01)},.075,amber,4)
    tube({at(x-.144,1.51),at(x,.7),at(x+.144,1.51)},.075,amber,4)
    gem(at(x,.7),p.CFrame.RightVector*.16,Y*.24,p.CFrame.LookVector*.12,gold,scarlet)
   end
  elseif p.Name:match("Keel$") then
   local function at(u,h) return p.CFrame*V(u*p.Size.X,h,0)-hub end
   tube({at(-.5,0),at(0,-1.09),at(.5,0)},.14,dark,5)
   tube({at(0,0),at(0,-1.09)},.13,scarlet,5)
  end
 end
 finish("Trusses",CFrame.new(hub))
end
local function animate()
 local time=0
 run.RenderStepped:Connect(function(dt)
  time+=dt
  for _,v in spinning do
   v[1].CFrame=v[2]*CFrame.fromAxisAngle(v[4],v[3]*time)
  end
 end)
end
fountain()
gates()
architecture()
workspace.DescendantAdded:Connect(hide)
for _,p in workspace:GetDescendants() do hide(p) end
animate()
bridges()
islands()
arrival()
meadow()
root:SetAttribute("Faces",total)
root:SetAttribute("Ready",true)
