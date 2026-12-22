using System.Net;
using AgileObjects.AgileMapper.Extensions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMusic.Common;
using MyMusic.Common.Entities;
using MyMusic.Common.Services;
using MyMusic.Common.Sources;
using MyMusic.Server.DTO.Filters;
using MyMusic.Server.DTO.Sources;
using Refit;

namespace MyMusic.Server.Controllers;

[ApiController]
[Route("sources")]
public class SourcesController(
    ILogger<SourcesController> logger,
    ISourcesService sourcesService,
    IThumbnailProxyService thumbnailProxyService,
    IPurchasesSearchService purchasesSearchService) : ControllerBase
{
    private readonly ILogger<SourcesController> _logger = logger;
    private readonly IThumbnailProxyService _thumbnailProxyService = thumbnailProxyService;

    #region CRUD

    [HttpGet(Name = "ListSources")]
    public async Task<ListSourcesResponse> List(MusicDbContext context, CancellationToken cancellationToken)
    {
        var sources = await context.Sources
            .OrderBy(s => s.Name)
            .AsSplitQuery()
            .ToListAsync(cancellationToken);

        return new ListSourcesResponse
        {
            Sources = sources.Select(ListSourceItem.FromEntity).ToList(),
        };
    }

    [HttpGet("{id}", Name = "GetSource")]
    public async Task<ActionResult<GetSourceResponse>> Get(
        [FromServices] MusicDbContext db,
        [FromRoute] long id,
        CancellationToken cancellationToken = default
    )
    {
        var source = await db.Sources.FindAsync([id], cancellationToken);

        if (source is null)
        {
            return NotFound();
        }

        return new GetSourceResponse
        {
            Source = GetSourceItem.FromEntity(source),
        };
    }

    [HttpPost(Name = "CreateSource")]
    public async Task<CreateSourceResponse> Create(
        [FromServices] MusicDbContext db,
        [FromBody] CreateSourceRequest body,
        CancellationToken cancellationToken)
    {
        var source = new Source
        {
            Name = body.Source.Name,
            Address = body.Source.Address,
            Icon = body.Source.Icon,
            IsPaid = body.Source.IsPaid,
        };

        await db.AddAsync(source, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);

        return new CreateSourceResponse
        {
            Source = CreateSourceItem.FromEntity(source),
        };
    }

    [HttpPut("{id}", Name = "UpdateSource")]
    public async Task<ActionResult<UpdateSourceResponse>> Update(
        [FromServices] MusicDbContext db,
        [FromRoute] long id,
        [FromBody] UpdateSourceRequest body,
        CancellationToken cancellationToken)
    {
        var source = await db.Sources.FindAsync([id], cancellationToken);

        if (source is null)
        {
            return NotFound();
        }

        body.Source.Map()
            .OnTo(source);

        db.Update(source);
        await db.SaveChangesAsync(cancellationToken);

        return new UpdateSourceResponse
        {
            Source = UpdateSourceResponse.UpdateSourceItem.FromEntity(source),
        };
    }

    [HttpDelete("{id}", Name = "DeleteSource")]
    public async Task<ActionResult<DeleteSourceResponse>> Delete(
        [FromServices] MusicDbContext db,
        [FromRoute] long id,
        CancellationToken cancellationToken)
    {
        var source = await db.Sources.FindAsync([id], cancellationToken);

        if (source is null)
        {
            return NotFound();
        }

        db.Remove(source);
        await db.SaveChangesAsync(cancellationToken);

        return new DeleteSourceResponse
        {
            Source = DeleteSourceItem.FromEntity(source),
        };
    }

    #endregion CRUD

    #region Operations

    #region Thumbnails

    [HttpGet("thumbnails/{encodedUrl}", Name = "ProxyThumbnail")]
    public async Task<IActionResult> ProxyThumbnail(
        string encodedUrl,
        CancellationToken cancellationToken = default)
    {
        var result = await _thumbnailProxyService.GetProxyImageAsync(encodedUrl, cancellationToken);

        if (result is null)
        {
            return NotFound();
        }

        return File(result.Data, result.MimeType);
    }

    #endregion Thumbnails

    #region Songs

    [HttpGet("{id}/songs/search/{query}", Name = "Search Songs")]
    public async Task<ActionResult<List<SourceSong>>> SearchSongsAsync(
        long id,
        string query,
        CancellationToken cancellationToken = default,
        [FromQuery] string? filter = null,
        [FromQuery] bool fuzzyMatch = true)
    {
        query = SourceRoutes.UnescapeSlashes(query);

        _logger.LogInformation(
            "SearchSongsAsync called - SourceId: {SourceId}, Query: {Query}, Filter: {Filter}, FuzzyMatch: {FuzzyMatch}",
            id, query, filter ?? "(none)", fuzzyMatch);

        // Use PurchasesSearchService for centralized search logic
        var results = await purchasesSearchService.SearchAsync(id, query, filter, fuzzyMatch, cancellationToken);

        // Apply thumbnail proxy transformation
        foreach (var song in results)
        {
            song.Cover = _thumbnailProxyService.TransformArtwork(song.Cover);
            if (song.Album is not null)
            {
                song.Album.Cover = _thumbnailProxyService.TransformArtwork(song.Album.Cover);
            }
        }

        _logger.LogInformation(
            "SearchSongsAsync completed - SourceId: {SourceId}, Query: {Query}, Results: {ResultCount}",
            id, query, results.Count);

        return results;
    }

    [HttpGet("songs/filter-metadata", Name = "GetSourceSongFilterMetadata")]
    public ActionResult<FilterMetadataResponse> GetSourceSongFilterMetadata() =>
        Ok(new FilterMetadataResponse
        {
            Fields = GetSourceSongFieldMetadata(),
            Operators = FilterMetadataHelper.GetOperatorMetadata(),
        });

    private static List<FilterFieldMetadata> GetSourceSongFieldMetadata() =>
    [
        new()
        {
            Name = "title", Type = "string", Description = "Song title",
            SupportedOperators = ["eq", "neq", "contains", "startsWith", "endsWith"],
        },
        new()
        {
            Name = "year", Type = "number", Description = "Release year",
            SupportedOperators = ["eq", "neq", "gt", "gte", "lt", "lte", "between", "in", "notIn"],
        },
        new()
        {
            Name = "explicit", ClientPath = "isExplicit", Type = "boolean", Description = "Has explicit content",
            SupportedOperators = ["eq", "neq", "isTrue", "isFalse"],
        },
        new()
        {
            Name = "size", Type = "number", Description = "File size in bytes",
            SupportedOperators = ["eq", "neq", "gt", "gte", "lt", "lte", "between"],
        },
        new()
        {
            Name = "track", Type = "number", Description = "Track number",
            SupportedOperators = ["eq", "neq", "gt", "gte", "lt", "lte"],
        },
        new()
        {
            Name = "price", Type = "number", Description = "Price",
            SupportedOperators = ["eq", "neq", "gt", "gte", "lt", "lte", "between"],
        },
        new()
        {
            Name = "durationSeconds", Type = "number", Description = "Duration in seconds", IsComputed = true,
            SupportedOperators = ["eq", "neq", "gt", "gte", "lt", "lte", "between"],
        },
        new()
        {
            Name = "durationCategory", Type = "string",
            Description = "Duration category (Short: <3min, Medium: 3-6min, Long: >6min)", IsComputed = true,
            SupportedOperators = ["eq", "neq", "in", "notIn"], Values = ["Short", "Medium", "Long"],
        },
        new()
        {
            Name = "hasLyrics", ClientPath = "hasLyrics", Type = "boolean", Description = "Has lyrics", IsComputed = true,
            SupportedOperators = ["eq", "neq", "isTrue", "isFalse"],
        },
        new()
        {
            Name = "artistCount", Type = "number", Description = "Number of artists", IsComputed = true,
            SupportedOperators = ["eq", "neq", "gt", "gte", "lt", "lte"],
        },
        new()
        {
            Name = "genreCount", Type = "number", Description = "Number of genres", IsComputed = true,
            SupportedOperators = ["eq", "neq", "gt", "gte", "lt", "lte"],
        },
        new()
        {
            Name = "album.name", Type = "string", Description = "Album name",
            SupportedOperators = ["eq", "neq", "contains", "startsWith", "endsWith"],
        },
        new()
        {
            Name = "album.year", Type = "number", Description = "Album release year",
            SupportedOperators = ["eq", "neq", "gt", "gte", "lt", "lte"],
        },
    ];

    [HttpGet("{id}/songs/{songId}", Name = "Get Song")]
    public async Task<ActionResult<SourceSong>> GetSongAsync(long id, string songId,
        CancellationToken cancellationToken = default)
    {
        var source = await sourcesService.GetSourceClientAsync(id, cancellationToken);
        var song = await source.GetSongAsync(songId, cancellationToken);

        song.Cover = _thumbnailProxyService.TransformArtwork(song.Cover);
        if (song.Album is not null)
        {
            song.Album.Cover = _thumbnailProxyService.TransformArtwork(song.Album.Cover);
        }

        return song;
    }

    [HttpGet("{id}/songs/purchase/{songId}", Name = "Purchase Song")]
    public async Task<ActionResult<Stream>> PurchaseSongAsync(long id, string songId,
        CancellationToken cancellationToken = default) =>
        NotFound();

    #endregion Songs

    #region Albums

    [HttpGet("{id}/albums/search/{query}", Name = "Search Albums")]
    public async Task<ActionResult<List<SourceAlbum>>> SearchAlbumsAsync(long id,
        string query, CancellationToken cancellationToken = default) =>
        NotFound();

    #endregion Albums

    #region Lists

    [HttpGet("{id}/lists", Name = "Get Source Lists")]
    public async Task<ActionResult<List<SourceList>>> GetListsAsync(long id,
        CancellationToken cancellationToken = default)
    {
        var source = await sourcesService.GetSourceClientAsync(id, cancellationToken);

        List<SourceList> lists;

        try
        {
            lists = await source.GetListsAsync(cancellationToken);
        }
        catch (ApiException ex) when (ex.StatusCode == HttpStatusCode.NotFound)
        {
            // Sources predating lists don't have the endpoint
            _logger.LogDebug("Source {SourceId} has no lists endpoint", id);
            return new List<SourceList>();
        }

        foreach (var list in lists)
        {
            list.Cover = _thumbnailProxyService.TransformArtwork(list.Cover);
        }

        return lists;
    }

    #endregion Lists

    #region Filters

    [HttpGet("{id}/filters", Name = "Get Source Filters")]
    public async Task<ActionResult<List<SourceQueryFilter>>> GetFiltersAsync(long id,
        CancellationToken cancellationToken = default)
    {
        var source = await sourcesService.GetSourceClientAsync(id, cancellationToken);

        try
        {
            return await source.GetFiltersAsync(cancellationToken);
        }
        catch (ApiException ex) when (ex.StatusCode == HttpStatusCode.NotFound)
        {
            // Sources predating filters don't have the endpoint
            _logger.LogDebug("Source {SourceId} has no filters endpoint", id);
            return new List<SourceQueryFilter>();
        }
    }

    #endregion Filters

    [HttpGet("metadata/search/{query}", Name = "SearchMetadataAllSources")]
    public async Task<ActionResult<SearchMetadataResponse>> SearchMetadataAllSources(
        string query,
        MusicDbContext context,
        CancellationToken cancellationToken = default)
    {
        var sources = await context.Sources
            .OrderBy(s => s.Name)
            .ToListAsync(cancellationToken);

        if (sources.Count == 0)
        {
            return new SearchMetadataResponse { Results = [] };
        }

        var results = new List<SearchMetadataResult>();

        foreach (var source in sources)
        {
            try
            {
                var client = await sourcesService.GetSourceClientAsync(source.Id, cancellationToken);
                var searchResults = await client.SearchSongsAsync(query, cancellationToken);

                foreach (var song in searchResults)
                {
                    song.Cover = _thumbnailProxyService.TransformArtwork(song.Cover);
                    if (song.Album is not null)
                    {
                        song.Album.Cover = _thumbnailProxyService.TransformArtwork(song.Album.Cover);
                    }

                    results.Add(new SearchMetadataResult
                    {
                        SourceId = source.Id,
                        SourceName = source.Name,
                        SourceIcon = source.Icon,
                        Song = song,
                    });
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to search source {SourceId}", source.Id);
            }
        }

        return new SearchMetadataResponse { Results = results };
    }

    #endregion Operations
}