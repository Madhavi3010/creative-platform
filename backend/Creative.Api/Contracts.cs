namespace Creative.Api;
public record LoginRequest(string Username,string Password);
public record UserView(string Id,string Username,string DisplayName,string[] Roles);
public record LoginResponse(string Token,UserView User);
public record ProjectView(long Id,string Name,string CustomerName,string ProjectType,string Status,string? Application,string? Deadline,string? Description);
public record NewProjectRequest(string Name,long CustomerId,long ProjectTypeId,long ApplicationId,decimal Dosage,decimal Volume,long? ProjectManagerId,string? Description,System.Text.Json.JsonElement? Details);
public record AllocationRequest(long? ProjectManagerId,long? EvaluatorId,long? PerfumerId,long? ShipperId,DateOnly? InternalDeadline,decimal? Cost);
