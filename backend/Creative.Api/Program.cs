using System.Security.Claims;
using System.Text;
using Creative.Api;
using Creative.Api.Infrastructure;
using Dapper;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;

if(args.Length==1 && args[0]=="hash"){
 var password=Console.ReadLine();
 if(string.IsNullOrWhiteSpace(password)||password.Length<12) throw new ArgumentException("Use at least 12 characters");
 Console.WriteLine(new PasswordHasher<string>().HashPassword("",password));return;
}
var builder=WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<Db>();
builder.Services.AddSingleton<TokenService>();
builder.Services.AddSingleton<PasswordHasher<string>>();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddProblemDetails();
var signingKey=builder.Configuration["Jwt:Key"];
if(string.IsNullOrWhiteSpace(signingKey) || Encoding.UTF8.GetByteCount(signingKey)<32)
    throw new InvalidOperationException("Configure Jwt__Key as a secure 32+ byte secret before starting the API.");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o => {
    o.TokenValidationParameters=new TokenValidationParameters {
        ValidateIssuer=true,ValidIssuer=builder.Configuration["Jwt:Issuer"],
        ValidateAudience=true,ValidAudience=builder.Configuration["Jwt:Audience"],
        ValidateLifetime=true,ValidateIssuerSigningKey=true,
        IssuerSigningKey=new SymmetricSecurityKey(Encoding.UTF8.GetBytes(signingKey)),
        ClockSkew=TimeSpan.FromSeconds(30)
    };
});
builder.Services.AddAuthorization();
var origins=builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>();
builder.Services.AddCors(o=>o.AddPolicy("angular",p=>p.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod()));
var app=builder.Build();
if(app.Environment.IsDevelopment()){app.UseSwagger();app.UseSwaggerUI();}
app.UseExceptionHandler();
app.Use(async (ctx,next)=>{
 try{await next();}
 catch(Npgsql.PostgresException ex) when(ex.SqlState.StartsWith("23")||ex.SqlState.StartsWith("22")||ex.SqlState.StartsWith("P0")){
 ctx.Response.StatusCode=400;
 await ctx.Response.WriteAsJsonAsync(new {error=ex.SqlState=="P0001"?ex.MessageText:"Check required values, record IDs and current status."});
 }
});
app.UseCors("angular");app.UseAuthentication();app.UseAuthorization();
app.MapGet("/health",()=>Results.Ok(new {status="ok"}));


app.MapPost("/api/auth/login",async (LoginRequest request,Db source,TokenService tokens,PasswordHasher<string> hasher)=>{
    if(string.IsNullOrWhiteSpace(request.Username)||string.IsNullOrWhiteSpace(request.Password))return Results.BadRequest(new {error="Username and password are required."});
    await using var db=await source.Open();
    var row=await db.QuerySingleOrDefaultAsync<AuthRow>("SELECT id, username, display_name AS DisplayName, password_hash AS PasswordHash FROM users WHERE lower(username)=lower(@Username) AND is_active = true",new {request.Username});
    if(row==null || string.IsNullOrWhiteSpace(row.PasswordHash) || hasher.VerifyHashedPassword(row.Username,row.PasswordHash,request.Password)==PasswordVerificationResult.Failed) return Results.Unauthorized();
    var roles=(await db.QueryAsync<string>("SELECT r.name FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=@Id",new{row.Id})).ToArray();
    var user=new UserView(row.Id.ToString(),row.Username,row.DisplayName,roles);
    return Results.Ok(new LoginResponse(tokens.Generate(user),user));
}).AllowAnonymous();
app.MapGet("/api/auth/me",(ClaimsPrincipal user)=>Results.Ok(new UserView(user.FindFirstValue(ClaimTypes.NameIdentifier)??"",user.Identity?.Name??"",user.Identity?.Name??"",user.FindAll(ClaimTypes.Role).Select(x=>x.Value).ToArray()))).RequireAuthorization();

var projects=app.MapGroup("/api/projects").RequireAuthorization();
projects.MapGet("",async (Db source)=>{
    await using var db=await source.Open();
    return Results.Ok(await db.QueryAsync<ProjectView>(ProjectSql.Value));
}).RequireAuthorization(p=>p.RequireRole("Sales","Admin","Evaluator","Perfumer","Shipper","Sampler"));
projects.MapGet("/{id:long}",async (long id,Db source)=>{
    await using var db=await source.Open();
    var project=await db.QuerySingleOrDefaultAsync<ProjectView>(ProjectSql.Value+" WHERE p.id=@id",new{id});
    return project==null?Results.NotFound():Results.Ok(project);
});
projects.MapPost("",async (NewProjectRequest payload,Db source,ClaimsPrincipal caller)=>{
    if(string.IsNullOrWhiteSpace(payload.Name) || payload.CustomerId<=0 || payload.ProjectTypeId<=0 || payload.ApplicationId<=0 || payload.Dosage<0 || payload.Dosage>100 || payload.Volume<=0)
        return Results.BadRequest(new{error="Invalid project name, customer, type, application, dosage or volume."});
    await using var db=await source.Open();await using var tx=await db.BeginTransactionAsync();

    if(await db.ExecuteScalarAsync<int?>("select id from customers where id=@cid and active for share",new{cid=payload.CustomerId},tx)==null)return Results.BadRequest(new{error="Choose an active customer."});
    var id=await db.ExecuteScalarAsync<long>("INSERT INTO projects (name,customer_id,project_type_id,application_id,dosage,volume,project_manager_id,description,status) VALUES (@Name,@CustomerId,@ProjectTypeId,@ApplicationId,@Dosage,@Volume,@ProjectManagerId,@Description,'New') RETURNING id",new{payload.Name,payload.CustomerId,payload.ProjectTypeId,payload.ApplicationId,payload.Dosage,payload.Volume,payload.ProjectManagerId,payload.Description},tx);
    if(payload.Details is {} details)
        await db.ExecuteAsync("update projects set request_data=cast(@data as jsonb) where id=@id",new{id,data=details.GetRawText()},tx);
    await db.ExecuteAsync("INSERT INTO project_events (project_id, event_type, actor_user_id, details) VALUES (@id,'ProjectCreated',@actor,'Created')",new{id,actor=long.Parse(caller.FindFirstValue(ClaimTypes.NameIdentifier)!)},tx);
    await tx.CommitAsync();return Results.Created($"/api/projects/{id}",new{id});
}).RequireAuthorization(p=>p.RequireRole("Sales","Admin"));
projects.MapPut("/{id:long}/request",async(long id,NewProjectRequest payload,Db source,ClaimsPrincipal caller)=>{
    if(string.IsNullOrWhiteSpace(payload.Name)||payload.Volume<=0||payload.Dosage<0||payload.Dosage>100)
        return Results.BadRequest(new{error="Check project name, volume and dosage."});
    await using var db=await source.Open();
    await using var tx=await db.BeginTransactionAsync();
    if(await db.ExecuteScalarAsync<int?>("select id from customers where id=@cid and active for share",new{cid=payload.CustomerId},tx)==null)
        return Results.BadRequest(new{error="Choose an active customer."});
    var changed=await db.ExecuteAsync("""
     update projects set name=@Name,customer_id=@CustomerId,project_type_id=@ProjectTypeId,
     application_id=@ApplicationId,dosage=@Dosage,volume=@Volume,project_manager_id=case when status='New' then @ProjectManagerId else project_manager_id end,
     description=@Description,request_data=cast(@data as jsonb),approved=case when status='New' then false else approved end
     where id=@id and (status='New' or (status='Open' and project_type_id=@ProjectTypeId))
     """,new{id,payload.Name,payload.CustomerId,payload.ProjectTypeId,payload.ApplicationId,payload.Dosage,payload.Volume,payload.ProjectManagerId,payload.Description,data=payload.Details?.GetRawText()??"{}"},tx);
    if(changed!=1)return Results.BadRequest(new{error="Closed projects cannot be edited. Open projects must keep their original workflow type."});
    await db.ExecuteAsync("insert into project_events(project_id,event_type,actor_user_id) values(@id,'RequestUpdated',@actor)",new{id,actor=Actor(caller)},tx);
    await tx.CommitAsync();return Results.Ok(new{id});
}).RequireAuthorization(p=>p.RequireRole("Sales"));
projects.MapPut("/{id:long}/allocation",async (long id,AllocationRequest payload,Db source,ClaimsPrincipal caller)=>{
    if(payload.ProjectManagerId is null || payload.EvaluatorId is null || payload.ShipperId is null || payload.Cost is <0)
        return Results.BadRequest(new{error="Select a manager, evaluator and shipper. Cost cannot be negative."});
    await using var db=await source.Open();await using var tx=await db.BeginTransactionAsync();

    var matching=await db.ExecuteScalarAsync<bool?>("select t.requires_perfumer from projects p join project_types t on t.id=p.project_type_id where p.id=@id and p.status='New' for update of p",new{id},tx);
    if(matching is null)return Results.BadRequest(new{error="New projects only."});
    if(matching.Value!=payload.PerfumerId.HasValue)return Results.BadRequest(new{error=matching.Value?"Choose a perfumer for Matching.":"Do not assign a perfumer for Collection."});
    if(!await db.ExecuteScalarAsync<bool>("select exists(select 1 from users where id=@manager and is_active)",new{manager=payload.ProjectManagerId},tx))
        return Results.BadRequest(new{error="Choose an active project manager."});
    if(await db.ExecuteAsync("UPDATE projects SET approved=false,allocation_cost=@Cost,deadline=cast(@deadline as date),project_manager_id=@ProjectManagerId WHERE id=@id AND status='New'",new{id,payload.ProjectManagerId,payload.Cost,deadline=payload.InternalDeadline?.ToString("yyyy-MM-dd")},tx)==0) return Results.BadRequest(new{error="New projects only"});
    await db.ExecuteAsync("DELETE FROM project_resources WHERE project_id=@id",new{id},tx);
    foreach(var (role,userId) in new[]{("Evaluator",payload.EvaluatorId),("Perfumer",payload.PerfumerId),("Shipper",payload.ShipperId)}) {
       if(userId is null)continue;
       var eligible=await db.ExecuteScalarAsync<int>("SELECT count(*) FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=@userId AND r.name=@role",new{userId,role},tx);
       if(eligible==0)return Results.BadRequest(new{error=$"The selected user does not hold the {role} role."});
       await db.ExecuteAsync("INSERT INTO project_resources (project_id,user_id,role) VALUES (@id,@userId,@role) ON CONFLICT (project_id,role) DO UPDATE SET user_id=EXCLUDED.user_id",new{id,userId,role},tx);
    }
    await db.ExecuteAsync("INSERT INTO project_events (project_id,event_type,actor_user_id,details) VALUES (@id,'ResourcesAllocated',@actor,'Allocation updated')",new{id,actor=long.Parse(caller.FindFirstValue(ClaimTypes.NameIdentifier)!)},tx);
    await tx.CommitAsync();return Results.NoContent();
}).RequireAuthorization(p=>p.RequireRole("Admin"));
projects.MapPost("/{id:long}/start",async (long id,Db source,ClaimsPrincipal caller)=>{
    await using var db=await source.Open();await using var tx=await db.BeginTransactionAsync();
    var updated=await db.ExecuteAsync("UPDATE projects SET status='Open' WHERE id=@id AND approved AND status='New' AND EXISTS (SELECT 1 FROM project_resources pr WHERE pr.project_id=@id AND pr.role='Evaluator' AND pr.user_id=@actor) AND (NOT EXISTS (SELECT 1 FROM project_types pt WHERE pt.id=projects.project_type_id AND pt.requires_perfumer) OR EXISTS (SELECT 1 FROM project_resources pr WHERE pr.project_id=@id AND pr.role='Perfumer'))",new{id,actor=Actor(caller)},tx);
    if(updated==0)return Results.BadRequest(new{error="Project must be New and have the required evaluator/perfumer allocation."});
    await db.ExecuteAsync("INSERT INTO project_events (project_id,event_type,actor_user_id,details) VALUES (@id,'ProjectStarted',@actor,'Project opened')",new{id,actor=long.Parse(caller.FindFirstValue(ClaimTypes.NameIdentifier)!)},tx);
    await tx.CommitAsync();return Results.NoContent();
}).RequireAuthorization(p=>p.RequireRole("Evaluator"));
app.MapGet("/api/queue",async (Db source,ClaimsPrincipal caller)=>{
    await using var db=await source.Open();
    var id=long.Parse(caller.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var roles=caller.FindAll(ClaimTypes.Role).Select(x=>x.Value).ToArray();
    if(roles.Contains("Sales") || roles.Contains("Admin") || roles.Contains("Sampler"))return Results.Ok(await db.QueryAsync<ProjectView>(ProjectSql.Value+" WHERE p.status<>'Closed'"));
    var records=await db.QueryAsync<ProjectView>(ProjectSql.Value+" WHERE p.status<>'Closed' AND EXISTS (SELECT 1 FROM project_resources pr WHERE pr.project_id=p.id AND pr.user_id=@id)",new{id});
    return Results.Ok(records);
}).RequireAuthorization();

static long Actor(ClaimsPrincipal u)=>long.Parse(u.FindFirstValue(ClaimTypes.NameIdentifier)!);
app.MapGet("/api/messages",async(Db source,ClaimsPrincipal u)=>{
 await using var db=await source.Open();
 return Results.Ok(await db.QueryAsync("""
 select m.id,m.subject,m.body,m.read_at,m.created_at,coalesce(u.display_name,'System') as sender,
 case when e.event_type in ('dispatch','request','sales-sample') then 'Shipping Request'
      when e.event_type='make' then 'Sample Request' else 'Project Info' end as kind,
 p.id as project_id,c.name as customer,p.request_data->>'Deadline' as deadline,
 p.request_data->>'Request Sample Type' as sample_type,p.request_data->>'Sample Notes' as sample_notes
 from messages m left join projects p on p.id=substring(m.body from '^Project #([0-9]{1,18}) ')::bigint
 left join customers c on c.id=p.customer_id
 left join lateral (select actor_user_id,event_type from project_events
 where project_id=p.id and created_at=m.created_at and event_type=split_part(m.body,' • ',2)
 order by id desc limit 1) e on true
 left join users u on u.id=e.actor_user_id
 where m.user_id=@actor and not m.archived order by m.id desc
 """,new{actor=Actor(u)}));
}).RequireAuthorization();
app.MapPost("/api/messages/batch",async(long[] ids,bool archive,Db source,ClaimsPrincipal u)=>{
 await using var db=await source.Open();
 await db.ExecuteAsync(archive?"update messages set archived=true where user_id=@actor and id=any(@ids)":
 "update messages set read_at=coalesce(read_at,now()) where user_id=@actor and id=any(@ids)",new{ids,actor=Actor(u)});
 return Results.NoContent();
}).RequireAuthorization();
app.MapGet("/api/service-projects",async(Db source,ClaimsPrincipal u,bool? assigned)=>{
 await using var db=await source.Open();
 return Results.Ok(await db.QueryAsync("""
 select p.id,p.name,p.status,p.approved,p.outcome,p.dosage,p.volume,p.customer_id,p.application_id,p.project_type_id,p.description,c.code as customer_code,
 (select name from project_types where id=p.project_type_id) as project_type,
 (select u.display_name from project_events e join users u on u.id=e.actor_user_id
 where e.project_id=p.id and e.event_type='ProjectCreated' order by e.id limit 1) as entered_by,p.deadline::text as internal_date,
 p.request_data->>'Deadline' as client_date,p.request_data->>'End Use Country' as country,
 p.request_data->>'Division' as division,p.request_data->>'Date of Brief' as brief_date,
 (select min(created_at) from project_events where project_id=p.id and event_type='ProjectCreated') as created,
 c.name as customer,c.profile->>'short' as short_name,a.name as application,
 (select string_agg(u.display_name,', ') from project_resources r join users u on u.id=r.user_id where r.project_id=p.id and r.role='Perfumer') as creators,
 exists(select from submissions where project_id=p.id and status='Submitted') as submitted
 from projects p join customers c on c.id=p.customer_id join applications a on a.id=p.application_id
 where @wide or exists(select from project_resources pr where pr.project_id=p.id and pr.user_id=@actor and pr.role='Evaluator')
 order by p.id desc
 """,new{wide=assigned!=true&&(u.IsInRole("Sales")||u.IsInRole("Admin")),actor=Actor(u)}));
}).RequireAuthorization(p=>p.RequireRole("Sales","Admin","Evaluator"));
app.MapGet("/api/lookups",async(Db source,ClaimsPrincipal u)=>{
 await using var db=await source.Open();
 return Results.Content(await db.ExecuteScalarAsync<string>("""
 select json_build_object('customers',(select json_agg(json_build_object('id',c.id,'name',c.name,'code',c.code,'profile',case when @sales then c.profile else null end)) from customers c where active),
 'types',(select json_agg(t) from project_types t),'applications',(select json_agg(a) from applications a),
 'people',(select json_agg(x) from (select u.id,u.display_name as name,r.name as role from users u join user_roles ur on ur.user_id=u.id join roles r on r.id=ur.role_id where is_active) x),
 'books',(select json_agg(b) from cost_books b),'ingredients',(select json_agg(i) from ingredients i))::text
 """,new{sales=u.IsInRole("Sales")||u.IsInRole("Admin")}),"application/json");
}).RequireAuthorization();
app.MapGet("/api/collection",async(Db source,string? query)=>{
 await using var db=await source.Open();
 return Results.Ok(await db.QueryAsync("select id,name,final_code as \"finalCode\",status from formulas where project_id is null and status='Finalized' and (name||' '||final_code) ilike @term",new{term="%"+query+"%"}));
}).RequireAuthorization(p=>p.RequireRole("Evaluator","Admin","Perfumer"));
projects.MapGet("/{id:long}/work",async(long id,Db source,ClaimsPrincipal u)=>{
 await using var db=await source.Open();
 var json=await db.ExecuteScalarAsync<string>("""
 select json_build_object('allocationCost',p.allocation_cost,'internalDeadline',p.deadline,'manager',p.project_manager_id,'details',p.request_data,'approved',p.approved,'matching',t.requires_perfumer,'status',p.status,'outcome',p.outcome,
 'team',(select json_agg(r) from project_resources r where project_id=p.id),
 'evaluations',(select json_agg(to_jsonb(e)||jsonb_build_object('by',u.display_name) order by e.id) from evaluations e join users u on u.id=e.evaluator where e.project_id=p.id),
 'dosage',p.dosage,'application',(select name from applications where id=p.application_id),
 'formulas',(select json_agg(f) from (select id,name,status,review,feedback,comment,final_code,regulatory,sds,catalogue,(select name from cost_books where id=h.cost_book_id) as book,
 case when @technical then (select json_agg(i) from formula_items i where i.formula_id=h.id) end as items
 from formulas h where project_id=p.id or (not t.requires_perfumer and project_id is null and status='Finalized')) f),
 'items',(select json_agg(json_build_object('item',to_jsonb(s)||jsonb_build_object('shipping',case when s.shipping='None' then 'Pending' else s.shipping end),
 'product',(select name from formulas where id=s.formula_id),
 'requests',(select json_agg(sr order by sr.id desc) from sales_samples sr where sr.submission_id=s.id),
 'responses',(select json_agg(cf order by cf.id desc) from client_feedback cf where cf.submission_id=s.id),
 'code',(select final_code from formulas where id=s.formula_id),'sample',a,'shipment',b) order by s.id) from submissions s left join sample_requests a on a.submission_id=s.id left join shipments b on b.submission_id=s.id where s.project_id=p.id),
 'events',(select json_agg(e order by e.id desc) from project_events e where project_id=p.id))::text
 from projects p join project_types t on t.id=p.project_type_id where p.id=@id and (@wide or exists(select from project_resources where project_id=p.id and user_id=@actor))
 """,new{id,actor=Actor(u),wide=u.IsInRole("Admin")||u.IsInRole("Sales")||u.IsInRole("Sampler"),technical=u.IsInRole("Perfumer")||u.IsInRole("Evaluator")});
 return json==null?Results.Forbid():Results.Content(json,"application/json");
});
projects.MapPost("/{id:long}/work/{op}",async(long id,string op,System.Text.Json.JsonElement data,Db source,ClaimsPrincipal u)=>{
 await using var db=await source.Open();
 await using var tx=await db.BeginTransactionAsync();
 var workArgs=new{id,actor=Actor(u),op,payload=data.GetRawText()};
 if(op is "request" or "make" or "dispatch")
   await db.ExecuteAsync("select shipping_action(@id,@actor,@op,cast(@payload as jsonb))",workArgs,tx);
 else if(op is "evaluate" or "submit-item" or "submit-project")
   await db.ExecuteAsync("select evaluation_action(@id,@actor,@op,cast(@payload as jsonb))",workArgs,tx);
 else if(op is "select" or "submit" or "release" && await db.ExecuteScalarAsync<bool>("select exists(select from projects p join project_types t on t.id=p.project_type_id where p.id=@id and not t.requires_perfumer and (@op='select' or exists(select from evaluations where project_id=@id)))",new{id,op},tx))
   return Results.BadRequest(new{error="Use the Evaluation workspace."});
 else if(op is "sales-sample" or "service-details" or "acknowledge")
   await db.ExecuteAsync("select service_action(@id,@actor,@op,cast(@payload as jsonb))",workArgs,tx);
 else
   await db.ExecuteAsync("select advance(@id,@actor,@op,cast(@payload as jsonb))",workArgs,tx);
 if(op=="result")
   await db.ExecuteAsync("""
    insert into client_feedback(submission_id,author,selling,result,feedback)
    select id,@actor,selling,result,feedback from submissions
    where project_id=@id and id=(cast(@payload as jsonb)->>'id')::bigint
    """,workArgs,tx);
 await tx.CommitAsync();
 return Results.NoContent();
});
app.MapGet("/api/shipping-queue",async(bool sampling,Db source,ClaimsPrincipal u)=>{
 if(!u.IsInRole(sampling?"Sampler":"Shipper")) return Results.Forbid();
 await using var db=await source.Open();
 var rows=await db.ExecuteScalarAsync<string>("select shipping_queue(@actor,@sampling)::text",new{actor=Actor(u),sampling});
 return Results.Content(rows,"application/json");
}).RequireAuthorization();
app.MapWorkspace();
app.Run();
internal static class ProjectSql { public const string Value="SELECT p.id AS Id,p.name AS Name,c.name AS CustomerName,pt.name AS ProjectType,p.status AS Status,a.name AS Application,p.deadline::text AS Deadline,p.description AS Description FROM projects p LEFT JOIN customers c ON c.id=p.customer_id LEFT JOIN project_types pt ON pt.id=p.project_type_id LEFT JOIN applications a ON a.id=p.application_id"; }
public partial class Program {}
internal sealed class AuthRow {public long Id {get;set;} public string Username {get;set;}="";public string DisplayName {get;set;}="";public string PasswordHash {get;set;}="";}
