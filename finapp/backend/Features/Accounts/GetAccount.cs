using Finapp.Api.Authorization;
using Finapp.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Finapp.Api.Features.Accounts;

public static class GetAccount
{
    public static void MapEndpoint(RouteGroupBuilder group)
    {
        group.MapGet("/accounts/{accountId:guid}", HandleAsync);
    }

    private static async Task<IResult> HandleAsync(Guid accountId, AppDbContext db, IAccessScope accessScope, CancellationToken cancellationToken)
    {
        var account = await db.FinancialAccounts
            .AsNoTracking()
            .SingleOrDefaultAsync(item => item.Id == accountId && item.OwnerUserId == accessScope.UserId, cancellationToken);

        if (account is null) return Results.NotFound();

        var transactionTotal = await db.FinancialTransactions
            .AsNoTracking()
            .Where(t => t.AccountId == accountId)
            .SumAsync(t => (long?)t.AmountCents, cancellationToken) ?? 0;

        var response = new Response(
            account.Id.ToString(),
            account.Name,
            account.Bank,
            account.Type,
            account.InitialBalanceCents,
            account.InitialBalanceCents + transactionTotal);

        return Results.Ok(response);
    }

    public sealed record Response(
    string Id,
    string Name,
    string Bank,
    string Type,
    long InitialBalanceCents,
    long BalanceCents,
    string Currency = "BRL");
}
