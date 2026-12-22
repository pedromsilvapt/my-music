using System.Net;
using Microsoft.Extensions.Logging;
using MyMusic.Common.Services;
using MyMusic.Common.Sources;
using MyMusic.Server.Controllers;
using NSubstitute;
using NSubstitute.ExceptionExtensions;
using Refit;
using Shouldly;

namespace MyMusic.Common.Tests.Controllers;

public class SourcesControllerSpecs_GetFilters
{
    private const long SourceId = 1;

    private readonly ISource _source = Substitute.For<ISource>();
    private readonly SourcesController _controller;

    public SourcesControllerSpecs_GetFilters()
    {
        var sourcesService = Substitute.For<ISourcesService>();
        sourcesService.GetSourceClientAsync(SourceId, Arg.Any<CancellationToken>()).Returns(_source);

        _controller = new SourcesController(
            Substitute.For<ILogger<SourcesController>>(),
            sourcesService,
            Substitute.For<IThumbnailProxyService>(),
            Substitute.For<IPurchasesSearchService>());
    }

    [Fact]
    public async Task GetFilters_ReturnsTheSourcesFilters()
    {
        List<SourceQueryFilter> filters = [new() { Name = "artist", Description = "Artist ID" }];
        _source.GetFiltersAsync(Arg.Any<CancellationToken>()).Returns(filters);

        var result = await _controller.GetFiltersAsync(SourceId, TestContext.Current.CancellationToken);

        result.Value.ShouldBe(filters);
    }

    [Fact]
    public async Task GetFilters_SourceWithoutEndpoint_ReturnsNone()
    {
        _source.GetFiltersAsync(Arg.Any<CancellationToken>())
            .ThrowsAsync(await CreateApiException(HttpStatusCode.NotFound));

        var result = await _controller.GetFiltersAsync(SourceId, TestContext.Current.CancellationToken);

        result.Value.ShouldBeEmpty();
    }

    [Fact]
    public async Task GetFilters_SourceFails_Throws()
    {
        _source.GetFiltersAsync(Arg.Any<CancellationToken>())
            .ThrowsAsync(await CreateApiException(HttpStatusCode.InternalServerError));

        await Should.ThrowAsync<ApiException>(() =>
            _controller.GetFiltersAsync(SourceId, TestContext.Current.CancellationToken));
    }

    private static async Task<ApiException> CreateApiException(HttpStatusCode statusCode)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, "http://source/filters");

        return await ApiException.Create(request, HttpMethod.Get, new HttpResponseMessage(statusCode),
            new RefitSettings());
    }
}
