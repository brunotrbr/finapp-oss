using Finapp.Api.Authorization;
using Finapp.Api.Data;
using Finapp.Api.Shared.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Finapp.Api.Features.Accounts;

public static class GetAccountBills
{
    public static void MapEndpoint(RouteGroupBuilder group)
    {
        group.MapGet("/accounts/{accountId:guid}/bills", HandleAsync);
    }

    private static async Task<IResult> HandleAsync(Guid accountId, AppDbContext db, IAccessScope accessScope, CancellationToken cancellationToken)
    {
        if (!await db.FinancialAccounts.AsNoTracking().AnyAsync(account => account.Id == accountId && account.OwnerUserId == accessScope.UserId, cancellationToken)) return Results.NotFound();
        var items = await db.Bills.AsNoTracking()
            .Where(bill => bill.AccountId == accountId && bill.OwnerUserId == accessScope.UserId)
            .OrderBy(bill => bill.DueDate)
            .Select(bill => new BillResponse(bill.Id.ToString(), bill.AccountId.ToString(), bill.Description, bill.AmountCents, bill.DueDate, bill.Currency))
            .ToListAsync(cancellationToken);
        return Results.Ok(new ListResponse<BillResponse>(items));
    }

    public sealed record BillResponse(
    string Id,
    string AccountId,
    string Description,
    long AmountCents,
    DateOnly DueDate,
    string Currency = "BRL");
}
