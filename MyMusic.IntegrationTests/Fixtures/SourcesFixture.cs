using Microsoft.Playwright;
using MyMusic.IntegrationTests.Extensions;
using MyMusic.IntegrationTests.Fixtures.Models;
using Shouldly;

namespace MyMusic.IntegrationTests.Fixtures;

/// <summary>
/// Sources are shared by all users, so they aren't removed along with the test's user: tests must call
/// <see cref="CleanupAsync"/> when done.
/// </summary>
public class SourcesFixture
{
    private readonly List<SourceData> _created = [];

    /// <summary>
    /// Creates a source whose address can't be reached, for tests that don't depend on its results.
    /// </summary>
    public async Task<SourceData> SeedUnreachableAsync(IAPIRequestContext api)
    {
        var name = $"Source-{Guid.NewGuid()}";
        var response = await api.PostWithTraceAsync("/api/sources", new()
        {
            DataObject = new
            {
                source = new
                {
                    name,
                    icon = "IconMusic",
                    address = "http://localhost:1",
                    isPaid = false,
                },
            },
        });

        response.Ok.ShouldBeTrue($"Failed to create source: {response.Status} {response.StatusText}");

        var json = await response.JsonAsync();
        var id = json?.GetProperty("source").GetProperty("id").GetInt64()
            ?? throw new InvalidOperationException("Failed to get source ID from response");

        var source = new SourceData(id, name);
        _created.Add(source);
        return source;
    }

    /// <summary>
    /// Deletes the sources created by this fixture.
    /// </summary>
    public async Task CleanupAsync(IAPIRequestContext api)
    {
        foreach (var source in _created)
        {
            var response = await api.DeleteWithTraceAsync($"/api/sources/{source.Id}");
            response.Ok.ShouldBeTrue($"Failed to delete source: {response.Status} {response.StatusText}");
        }

        _created.Clear();
    }
}
