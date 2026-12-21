using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using Creative.Api.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace Creative.Api.Tests;

public class TokenServiceTests
{
    [Fact]
    public void GeneratedTokenPreservesOnlyAssignedRoles()
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection().Build();
        var key = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
        configuration["Jwt:Key"] = key;
        configuration["Jwt:Issuer"] = "test-issuer";
        configuration["Jwt:Audience"] = "test-client";
        var user = new UserView("7", "example", "Example", ["Sales", "Evaluator"]);

        var token = new TokenService(configuration).Generate(user);
        var principal = new JwtSecurityTokenHandler().ValidateToken(token, new TokenValidationParameters
        {
            ValidIssuer = configuration["Jwt:Issuer"],
            ValidAudience = configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(System.Text.Encoding.UTF8.GetBytes(key)),
            ValidateIssuerSigningKey = true
        }, out _);

        Assert.Equal(user.Id, principal.FindFirstValue(ClaimTypes.NameIdentifier));
        Assert.Equal(user.Roles, principal.FindAll(ClaimTypes.Role).Select(c => c.Value).ToArray());
        Assert.False(principal.IsInRole("Admin"));
    }
}
