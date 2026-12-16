namespace Finapp.Api.Shared.DTOs;

public sealed record ListResponse<T>(IReadOnlyList<T> Items, string? NextCursor = null);
