namespace MyMusic.Common.Sources;

public static class SourceRoutes
{
    /// <summary>
    ///     Restores the slashes of a route value. ASP.NET Core decodes route values except for <c>%2F</c>, which it
    ///     keeps so slashes can't split the path, so a query holding a link, such as a playlist URL, arrives with
    ///     its slashes still escaped.
    /// </summary>
    public static string UnescapeSlashes(string value) =>
        value.Replace("%2F", "/", StringComparison.OrdinalIgnoreCase);
}
