namespace Finapp.Api.Features.Accounts;

public static class AccountsModule
{
    public static IEndpointRouteBuilder MapAccountsEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api/v1").RequireAuthorization();

        GetAccount.MapEndpoint(group);
        GetAccounts.MapEndpoint(group);
        CreateAccount.MapEndpoint(group);
        GetAccountTransactions.MapEndpoint(group);
        GetAccountBills.MapEndpoint(group);

        return endpoints;
    }
}
