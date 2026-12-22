using Refit;

namespace MyMusic.Common.Sources;

public interface ISource
{
    // /// <summary>
    // /// Given a URL, try  to extrapolate the most likely search string that would give a return for the music associated with it
    // /// </summary>
    // /// <param name="url"></param>
    // /// <returns></returns>
    // public Task<string> ReverseSearch(string url);

    /// <summary>
    ///     Searches the source for songs. Tokens of the form <c>key:value</c> in the query are reserved for
    ///     source-specific modifiers, and my-music ignores them when fuzzy matching the results.
    /// </summary>
    [Get("/songs/search/{query}")]
    public Task<List<SourceSong>> SearchSongsAsync(string query, CancellationToken cancellationToken = default);

    [Get("/songs/{id}")]
    public Task<SourceSong> GetSongAsync(string id, CancellationToken cancellationToken = default);

    [Get("/songs/purchase/{id}")]
    public Task<Stream> PurchaseSongAsync(string id, CancellationToken cancellationToken = default);

    [Get("/albums/search/{query}")]
    public Task<List<SourceAlbum>> SearchAlbumsAsync(string query, CancellationToken cancellationToken = default);

    /// <summary>
    ///     Lists the ready-made song lists the source offers, such as liked songs or playlists. Each list's songs are
    ///     the results of searching for its <see cref="SourceList.Query" />. Sources without lists return none.
    /// </summary>
    [Get("/lists")]
    public Task<List<SourceList>> GetListsAsync(CancellationToken cancellationToken = default);

    /// <summary>
    ///     Lists the <c>key:value</c> filters the source accepts in <see cref="SearchSongsAsync" /> queries, so their
    ///     names can be auto-completed. Sources without filters return none.
    /// </summary>
    [Get("/filters")]
    public Task<List<SourceQueryFilter>> GetFiltersAsync(CancellationToken cancellationToken = default);
}