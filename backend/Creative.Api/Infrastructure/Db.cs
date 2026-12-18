using System.Data;
using Npgsql;
namespace Creative.Api.Infrastructure;
public sealed class Db(IConfiguration cfg) {
 public async Task<NpgsqlConnection> Open(CancellationToken ct=default) {
   var cs=cfg.GetConnectionString("Creative");
   if(string.IsNullOrWhiteSpace(cs)) throw new InvalidOperationException("Set ConnectionStrings__Creative to the low-privilege creative_app connection string.");
   var db=new NpgsqlConnection(cs);await db.OpenAsync(ct);return db;
 }
}
