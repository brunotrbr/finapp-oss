using Finapp.Api.Authorization;
using Finapp.Api.Data;
using Finapp.Api.Domain;
using Finapp.Api.Domain.Common;
using Microsoft.EntityFrameworkCore;

namespace Finapp.Api.Features.Accounts;

public static class CreateAccount
{
    private static readonly HashSet<string> AccountTypes = ["Corrente", "Poupança", "Carteira"];

    public static void MapEndpoint(RouteGroupBuilder group)
    {
        group.MapPost("/accounts", HandleAsync);
    }
    private static async Task<IResult> HandleAsync(
        CreateAccountRequest request,
        HttpRequest httpRequest,
        AppDbContext db,
        IAccessScope accessScope,
        CancellationToken cancellationToken)
    {
        var errors = ValidateAccount(request);
        if (errors.Count > 0) return Results.ValidationProblem(errors, statusCode: StatusCodes.Status422UnprocessableEntity);
        if (!TryGetIdempotencyKey(httpRequest, out var key)) return MissingIdempotencyKey();

        var existing = await FindIdempotentResource(db, accessScope.UserId, "accounts.create", key, cancellationToken);
        if (existing is not null)
        {
            var previous = await db.FinancialAccounts.AsNoTracking().SingleOrDefaultAsync(account => account.Id == existing.ResourceId, cancellationToken);
            if (previous is not null) return Results.Ok(previous);
        }

        var account = new FinancialAccount
        {
            Id = Guid.NewGuid(),
            OwnerUserId = accessScope.UserId,
            Name = request.Name.Trim(),
            Bank = request.Bank.Trim(),
            Type = request.Type,
            InitialBalanceCents = request.InitialBalanceCents
        };
        db.Add(account);
        db.Add(Idempotency(accessScope.UserId, "accounts.create", key, account.Id));
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            var recovered = await RecoverAccountAfterIdempotencyRace(db, accessScope.UserId, key, cancellationToken);
            if (recovered is not null) return Results.Ok(recovered);
            throw;
        }

        return Results.Created($"/api/v1/accounts/{account.Id}", account);
    }

    private sealed record CreateAccountRequest(
    string Name,
    string Bank,
    string Type,
    long InitialBalanceCents);

    private static Dictionary<string, string[]> ValidateAccount(CreateAccountRequest request)
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(request.Name) || request.Name.Trim().Length > 100) errors["name"] = ["Informe um nome com até 100 caracteres."];
        if (string.IsNullOrWhiteSpace(request.Bank) || request.Bank.Trim().Length > 100) errors["bank"] = ["Informe o banco com até 100 caracteres."];
        if (!AccountTypes.Contains(request.Type)) errors["type"] = ["Tipo de conta inválido."];
        return errors;
    }

    private static Task<IdempotencyRecord?> FindIdempotentResource(AppDbContext db, string owner, string operation, string key, CancellationToken cancellationToken) =>
        db.IdempotencyRecords.AsNoTracking().SingleOrDefaultAsync(record => record.OwnerUserId == owner && record.Operation == operation && record.Key == key, cancellationToken);

    private static IdempotencyRecord Idempotency(string owner, string operation, string key, Guid resourceId) =>
        new() { Id = Guid.NewGuid(), OwnerUserId = owner, Operation = operation, Key = key, ResourceId = resourceId };

    private static async Task<FinancialAccount?> RecoverAccountAfterIdempotencyRace(AppDbContext db, string owner, string key, CancellationToken cancellationToken)
    {
        DetachAddedEntries(db);
        var existing = await FindIdempotentResource(db, owner, "accounts.create", key, cancellationToken);
        return existing is null ? null : await db.FinancialAccounts.AsNoTracking().SingleOrDefaultAsync(account => account.Id == existing.ResourceId, cancellationToken);
    }

    private static void DetachAddedEntries(AppDbContext db)
    {
        foreach (var entry in db.ChangeTracker.Entries().Where(entry => entry.State == EntityState.Added))
            entry.State = EntityState.Detached;
    }

    private static bool TryGetIdempotencyKey(HttpRequest request, out string key)
    {
        key = request.Headers["Idempotency-Key"].ToString().Trim();
        return key.Length is >= 8 and <= 128;
    }

    private static IResult MissingIdempotencyKey() => Results.Problem(
        detail: "Envie uma chave entre 8 e 128 caracteres.",
        statusCode: StatusCodes.Status400BadRequest,
        title: "Idempotency-Key obrigatório",
        extensions: new Dictionary<string, object?> { ["code"] = "idempotency_key_required" });

}
