namespace MyMusic.Common.Sources;

/// <summary>
///     A ready-made list of songs a source offers, such as liked songs or a playlist. Its songs are those returned by
///     searching for <see cref="Query" />, so my-music needs no knowledge of what the list is.
/// </summary>
public class SourceList
{
    public required string Name { get; set; }

    /// <summary>The query to pass to <see cref="ISource.SearchSongsAsync" /> to get the list's songs</summary>
    public required string Query { get; set; }

    public string? Description { get; set; }

    public SourceArtwork? Cover { get; set; }
}
