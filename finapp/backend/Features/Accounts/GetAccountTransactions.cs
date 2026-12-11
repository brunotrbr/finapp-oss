using Finapp.Api.Authorization;
using Finapp.Api.Data;
using Finapp.Api.Shared.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Finapp.Api.Features.Accounts;

public static class GetAccountTransactions
{
    public static void MapEndpoint(RouteGroupBuilder group)
    {
        group.MapGet("/accounts/{accountId:guid}/transactions", HandleAsync);
    }

    private static async Task<IResult> HandleAsync(Guid accountId, AppDbContext db, IAccessScope accessScope, CancellationToken cancellationToken)
    {
        if (!await db.FinancialAccounts.AsNoTracking().AnyAsync(account => account.Id == accountId && account.OwnerUserId == accessScope.UserId, cancellationToken)) return Results.NotFound();

        var items = await db.FinancialTransactions.AsNoTracking()
            .Where(transaction => transaction.AccountId == accountId && transaction.OwnerUserId == accessScope.UserId)
            .OrderByDescending(transaction => transaction.Date)
            .ThenByDescending(transaction => transaction.CreatedAt)
            .Select(transaction => new TransactionResponse(
                Id: transaction.Id.ToString(),
                AccountId: transaction.AccountId.ToString(),
                Description: transaction.Description,
                AmountCents: transaction.AmountCents,
                Date: transaction.Date,
                Category: transaction.Category,
                Note: transaction.Note,
                Currency: transaction.Currency
            ))
            .ToListAsync(cancellationToken);
        return Results.Ok(new ListResponse<TransactionResponse>(items));
    }

    public sealed record TransactionResponse(
    string Id,
    string AccountId,
    string Description,
    long AmountCents,
    DateOnly Date,
    string Category,
    string Note,
    string Currency = "BRL");
}
