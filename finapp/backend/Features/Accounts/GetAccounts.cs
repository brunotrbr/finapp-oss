using Finapp.Api.Authorization;
using Finapp.Api.Data;
using Finapp.Api.Shared.DTOs;
using Microsoft.EntityFrameworkCore;
namespace Finapp.Api.Features.Accounts;

public static class GetAccounts
{
    public static void MapEndpoint(RouteGroupBuilder group)
    {
        group.MapGet("/accounts", HandleAsync);
    }

    private static async Task<IResult> HandleAsync(AppDbContext db, IAccessScope accessScope, CancellationToken cancellationToken)
    {
        var accounts = await db.FinancialAccounts
            .AsNoTracking()
            .Where(account => account.OwnerUserId == accessScope.UserId)
            .OrderBy(account => account.Name)
            .ToListAsync(cancellationToken);

        var accountIds = accounts.Select(a => a.Id).ToList();

        var balances = await db.FinancialTransactions
            .AsNoTracking()
            .Where(t => accountIds.Contains(t.AccountId))
            .GroupBy(t => t.AccountId)
            .Select(g => new { AccountId = g.Key, AmountCents = g.Sum(t => t.AmountCents) })
            .ToDictionaryAsync(item => item.AccountId, item => item.AmountCents, cancellationToken);

        var items = accounts.Select(account => new AccountItemResponse(
            account.Id.ToString(),
            account.Name,
            account.Bank,
            account.Type,
            account.InitialBalanceCents,
            account.InitialBalanceCents + balances.GetValueOrDefault(account.Id)
        )).ToArray();

        return Results.Ok(new ListResponse<AccountItemResponse>(items));
    }

    public sealed record AccountItemResponse(
        string Id,
        string Name,
        string Bank,
        string Type,
        long InitialBalanceCents,
        long BalanceCents,
        string Currency = "BRL");
}
