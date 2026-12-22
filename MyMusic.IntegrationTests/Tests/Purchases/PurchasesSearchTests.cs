using System.Text.RegularExpressions;
using Microsoft.Playwright;
using MyMusic.IntegrationTests.Base;
using MyMusic.IntegrationTests.Fixtures;
using MyMusic.IntegrationTests.Pages;

namespace MyMusic.IntegrationTests.Tests.Purchases;

/// <summary>
/// Integration tests for the search box of the purchases page.
/// </summary>
public class PurchasesSearchTests(ITestOutputHelper output) : IntegrationTestBase(output)
{
    private readonly SourcesFixture _sources = new();

    public override async ValueTask DisposeAsync()
    {
        try
        {
            await _sources.CleanupAsync(RequestContext);
        }
        finally
        {
            await base.DisposeAsync();
        }
    }

    // Scenario: The search of the purchases page is kept in the page's address
    //   Given a source to purchase songs from
    //   When the user searches for a text with special characters
    //   Then the page's address has the text, URL encoded
    //   When the user reloads the page
    //   Then the text is still in the search box
    //   When the user clears the search box
    //   Then the page's address no longer has a search
    //   When the user searches again
    //   And opens the purchases page from the navigation bar
    //   Then the search box is empty
    [Fact]
    public async Task Search_ShouldBeKeptInTheUrl()
    {
        // Setup: the search box is only shown when there is a source to search
        await _sources.SeedUnreachableAsync(RequestContext);
        var purchasesPage = await new HomePage(Page).Navbar.GoToPurchasesAsync();
        var collection = purchasesPage.Collection;

        // Action: search for a text whose characters have a meaning in URLs
        await collection.SearchAsync("AC/DC & friends 100%");

        // Assert: the address should have the text, encoded
        await Assertions.Expect(Page).ToHaveURLAsync(
            new Regex(Regex.Escape("/purchases?search=AC%2FDC+%26+friends+100%25") + "$"));

        // Action + Assert: reloading the page should restore the exact same text
        await Page.ReloadAsync();
        await Assertions.Expect(collection.SearchInput).ToHaveValueAsync("AC/DC & friends 100%");

        // Action + Assert: an empty search should leave nothing behind in the address
        await collection.SearchAsync("");
        await Assertions.Expect(Page).ToHaveURLAsync(new Regex("/purchases$"));

        // Action: search for a number, which should be written as is, and open the page anew
        await collection.SearchAsync("1999");
        await Assertions.Expect(Page).ToHaveURLAsync(new Regex(Regex.Escape("/purchases?search=1999") + "$"));
        await purchasesPage.Navbar.GoToPurchasesAsync();

        // Assert: the search box should follow the address, which has no search
        await Assertions.Expect(collection.SearchInput).ToHaveValueAsync("");
        await Assertions.Expect(Page).ToHaveURLAsync(new Regex("/purchases$"));
    }
}
