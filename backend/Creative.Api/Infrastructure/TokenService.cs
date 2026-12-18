using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
namespace Creative.Api.Infrastructure;
public sealed class TokenService(IConfiguration config) {
 public string Generate(UserView user) {
  var key=config["Jwt:Key"] ?? "";
  if(Encoding.UTF8.GetByteCount(key)<32) throw new InvalidOperationException("JWT key must be 32+ bytes, supplied securely by environment.");
  var claims=new List<Claim>{new(ClaimTypes.NameIdentifier,user.Id),new(ClaimTypes.Name,user.Username)};
  claims.AddRange(user.Roles.Select(role=>new Claim(ClaimTypes.Role,role)));
  var credentials=new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),SecurityAlgorithms.HmacSha256);
  return new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken(issuer:config["Jwt:Issuer"],audience:config["Jwt:Audience"],claims:claims,expires:DateTime.UtcNow.AddHours(8),signingCredentials:credentials));
 }
}
