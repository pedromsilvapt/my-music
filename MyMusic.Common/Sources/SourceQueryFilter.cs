namespace MyMusic.Common.Sources;

/// <summary>
///     A filter a source accepts in its search queries, written as <c>name:value</c>
/// </summary>
public class SourceQueryFilter
{
    /// <summary>The filter's name, without the colon</summary>
    public required string Name { get; set; }

    public string? Description { get; set; }
}
