using Creative.Api.Infrastructure;
using System.Security.Claims;
using System.Text.Json;
using Dapper;
using Microsoft.AspNetCore.Identity;
namespace Creative.Api;

public static class Workspace
{
    static long Id(ClaimsPrincipal u)=>long.Parse(u.FindFirstValue(ClaimTypes.NameIdentifier)!);
    static IResult Json(string? value)=>Results.Content(value??"[]","application/json");
    static async Task<bool> Allowed(Npgsql.NpgsqlConnection db,ClaimsPrincipal u,string permission)=>
        u.IsInRole("Admin") || await db.ExecuteScalarAsync<bool>("select exists(select from function_access where user_id=@id and permission=@permission)",new{id=Id(u),permission});

    public static void MapWorkspace(this WebApplication app){
        var api=app.MapGroup("/api").RequireAuthorization();
        api.MapGet("/workspace",async(Db source,ClaimsPrincipal u)=>{
            await using var db=await source.Open();
            return Json(await db.ExecuteScalarAsync<string>("""
              select json_build_object('prefs',preferences,
               'permissions',(select json_agg(permission) from function_access where user_id=@id),
               'unread',(select count(*) from messages where user_id=@id and not archived and read_at is null),
               'pending',(select count(*) from projects where status in ('New','Open')))::text
              from users where id=@id
              """,new{id=Id(u)}));
        });
        api.MapPut("/preferences",async(JsonElement data,Db source,ClaimsPrincipal u)=>{
            await using var db=await source.Open();
            await db.ExecuteAsync("update users set preferences=cast(@value as jsonb) where id=@id",new{id=Id(u),value=data.GetRawText()});
            return Results.NoContent();
        });
        api.MapPost("/password",async(PasswordChange change,Db source,ClaimsPrincipal u,PasswordHasher<string> hash)=>{
            await using var db=await source.Open();
            var id=Id(u);
            var old=await db.ExecuteScalarAsync<string>("select password_hash from users where id=@id",new{id});
            if(old==null||string.IsNullOrEmpty(change.Current)||change.Next?.Length is not >=12||hash.VerifyHashedPassword("",old,change.Current)==PasswordVerificationResult.Failed)return Results.BadRequest();
            await db.ExecuteAsync("update users set password_hash=@value where id=@id",new{id,value=hash.HashPassword("",change.Next)});
            return Results.NoContent();
        });
        api.MapPost("/accounts",async(Account a,Db source,PasswordHasher<string> hash)=>{
            if(string.IsNullOrWhiteSpace(a.Username)||string.IsNullOrWhiteSpace(a.Name)||a.Password?.Length is not >=12)return Results.BadRequest();
            await using var db=await source.Open();
            await using var tx=await db.BeginTransactionAsync();
            var id=await db.ExecuteScalarAsync<long>("insert into users(username,display_name,password_hash) values (@login,@name,@value) returning id",new{login=a.Username.Trim(),a.Name,value=hash.HashPassword("",a.Password)},tx);
            await db.ExecuteAsync("insert into user_roles values (@id,(select id from roles where name=@role))",new{id,a.Role},tx);
            await tx.CommitAsync();
            return Results.Ok(new{id});
        }).RequireAuthorization(p=>p.RequireRole("Admin"));
        api.MapGet("/access/{id:long}",async(long id,Db source)=>{
            await using var db=await source.Open();
            return Results.Ok(await db.QueryAsync<string>("select permission from function_access where user_id=@id",new{id}));
        }).RequireAuthorization(p=>p.RequireRole("Admin"));
        api.MapPut("/access/{id:long}",async(long id,string[] permissions,Db source)=>{
            await using var db=await source.Open();
            await using var tx=await db.BeginTransactionAsync();
            await db.ExecuteAsync("delete from function_access where user_id=@id",new{id},tx);
            foreach(var permission in permissions.Distinct())
                await db.ExecuteAsync("insert into function_access values (@id,@permission)",new{id,permission},tx);
            await tx.CommitAsync();
            return Results.NoContent();
        }).RequireAuthorization(p=>p.RequireRole("Admin"));
        api.MapGet("/notes",async(Db source)=>{
            await using var db=await source.Open();
            return Results.Ok(await db.QueryAsync("select n.id,n.subject,n.body,n.created_at as stamp,u.display_name as author from notes n join users u on u.id=n.author order by n.id desc"));
        });
        api.MapPost("/notes",async(Note n,Db source,ClaimsPrincipal u)=>{
            await using var db=await source.Open();
            await db.ExecuteAsync("insert into notes(author,subject,body) values(@id,@subject,@body)",new{id=Id(u),n.Subject,n.Body});
            return Results.NoContent();
        });
        api.MapPost("/messages/{id:long}/read",async(long id,Db source,ClaimsPrincipal u)=>{
            await using var db=await source.Open();
            await db.ExecuteAsync("update messages set read_at=now() where id=@id and user_id=@actor",new{id,actor=Id(u)});
            return Results.NoContent();
        });
        api.MapGet("/customers",async(Db source,ClaimsPrincipal u)=>{
            await using var db=await source.Open();
            if(!await Allowed(db,u,"Customer"))return Results.Forbid();
            return Json(await db.ExecuteScalarAsync<string>("""
             select json_agg(x order by x.name)::text from (select c.*,a.display_name as creator,b.display_name as editor
             from customers c left join users a on c.created_by=a.id left join users b on c.updated_by=b.id) x
             """));
        });
        api.MapPost("/customers",async(Customer c,Db source,ClaimsPrincipal u)=>{
            await using var db=await source.Open();
            if(!await Allowed(db,u,"Customer")||!await Allowed(db,u,"Customer.Edit"))return Results.Forbid();
            if(string.IsNullOrWhiteSpace(c.Name)||c.Profile.ValueKind!=JsonValueKind.Object)return Results.BadRequest();
            var id=await db.ExecuteScalarAsync<int?>(c.Id==null?
                "insert into customers(name,profile,created_by,updated_by) values(@name,cast(@data as jsonb),@actor,@actor) returning id":
                "update customers set name=@name,profile=cast(@data as jsonb),updated_by=@actor,updated_at=now() where id=@id and active returning id",
                new{c.Id,name=c.Name.Trim(),data=c.Profile.GetRawText(),actor=Id(u)});
            return id==null?Results.NotFound():Results.Ok(new{id});
        });
        api.MapDelete("/customers/{id:int}",async(int id,Db source,ClaimsPrincipal u)=>{
            await using var db=await source.Open();
            if(!await Allowed(db,u,"Customer")||!await Allowed(db,u,"Customer.Delete"))return Results.Forbid();
            await using var tx=await db.BeginTransactionAsync();
            await db.ExecuteAsync("select id from customers where id=@id for update",new{id},tx);
            var linked=await db.ExecuteScalarAsync<bool>("select exists(select from projects where customer_id=@id)",new{id},tx);
            if(!linked)await db.ExecuteAsync("delete from customer_contacts where customer_id=@id",new{id},tx);
            await db.ExecuteAsync(linked?"update customers set active=false,updated_at=now(),updated_by=@actor where id=@id":"delete from customers where id=@id",new{id,actor=Id(u)},tx);
            await tx.CommitAsync();
            return Results.Ok(new{linked});
        });
    }
    public record Customer(int? Id,string Name,JsonElement Profile);
    public record Note(string? Subject,string Body);
    public record PasswordChange(string Current,string Next);
    public record Account(string Username,string Name,string Password,string Role);
}
