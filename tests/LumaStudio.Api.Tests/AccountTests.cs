using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Data.Sqlite;
using Xunit;

public sealed class AccountTests
{
    private const string Password = "only-a-demo-password";
    private const string Email = "demo@example.test";

    private static WebApplicationFactory<Program> CreateHost(DemoApiFactory factory, bool enabled = true) =>
        factory.WithWebHostBuilder(builder => builder.UseEnvironment("Production").ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Accounts:Enabled"] = enabled.ToString(),
                ["Accounts:DatabasePath"] = Path.ChangeExtension(factory.DatabasePath, ".accounts.db"),
            })));

    private static HttpClient Client(WebApplicationFactory<Program> host) =>
        host.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost"), HandleCookies = false });

    private static string ReadCookie(HttpResponseMessage response) =>
        response.Headers.GetValues("Set-Cookie").Single().Split(';')[0];

    [Fact]
    public async Task Address_is_saved_and_replaced_only_for_the_signed_in_account()
    {
        const string url = "/api/account/address";
        using var factory = new DemoApiFactory();
        using var host = CreateHost(factory);
        using var first = Client(host);
        using var second = Client(host);
        var address = new { streetAddress = "Demo Street 12", postalCode = "01-234", city = "Demo City" };
        Assert.Equal(HttpStatusCode.Unauthorized, (await first.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await first.PutAsJsonAsync(url, address)).StatusCode);
        foreach (var (client, email) in new[] { (first, Email), (second, "other@example.test") })
        {
            using var registration = await client.PostAsJsonAsync("/api/auth/register", new { email, password = Password });
            client.DefaultRequestHeaders.Add("Cookie", ReadCookie(registration));
            Assert.Equal(HttpStatusCode.NoContent, (await client.GetAsync(url)).StatusCode);
        }
        using var saved = await first.PutAsJsonAsync(url, address);
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        var stored = await first.GetFromJsonAsync<JsonElement>(url);
        Assert.Equal("01-234", stored.GetProperty("postalCode").GetString());
        Assert.Equal(address.city, stored.GetProperty("city").GetString());
        Assert.Equal(HttpStatusCode.NoContent, (await second.GetAsync(url)).StatusCode);
        var updated = address with { city = "Other City" };
        Assert.Equal(HttpStatusCode.OK, (await first.PutAsJsonAsync(url, updated)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await first.PutAsJsonAsync(url, address with { city = " " })).StatusCode);
        Assert.Equal(updated.city, (await first.GetFromJsonAsync<JsonElement>(url)).GetProperty("city").GetString());
    }

    [Fact]
    public async Task Order_ownership_comes_from_session_and_prevents_cross_owner_replay()
    {
        using var factory = new DemoApiFactory();
        using var host = CreateHost(factory);
        using var client = Client(host);
        using var registration = await client.PostAsJsonAsync("/api/auth/register", new { email = Email, password = Password });
        Assert.Equal(HttpStatusCode.Created, registration.StatusCode);
        var accountId = (await registration.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetString();
        var cookie = ReadCookie(registration);
        using var otherRegistration = await client.PostAsJsonAsync("/api/auth/register", new { email = "other@example.test", password = Password });
        Assert.Equal(HttpStatusCode.Created, otherRegistration.StatusCode);

        async Task<HttpResponseMessage> Place(string key, string? session)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, "/api/orders")
            {
                Content = JsonContent.Create(new {
                    customerName = "Demo", email = "contact@example.test", deliveryMethodId = "courier",
                    items = new[] { new { variantId = 202, quantity = 1 } },
                    accountId = "not-a-trusted-owner"
                })
            };
            request.Headers.Add("Idempotency-Key", key);
            if (session is not null) request.Headers.Add("Cookie", session);
            return await client.SendAsync(request);
        }

        var key = Guid.NewGuid().ToString("D");
        var guestKey = Guid.NewGuid().ToString("D");
        using var created = await Place(key, cookie);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var confirmation = await created.Content.ReadFromJsonAsync<JsonElement>();
        Assert.False(confirmation.TryGetProperty("accountId", out _));
        using var replayed = await Place(key, cookie);
        Assert.Equal(HttpStatusCode.OK, replayed.StatusCode);
        using var other = await Place(key, ReadCookie(otherRegistration));
        Assert.Equal(HttpStatusCode.Conflict, other.StatusCode);
        using var anonymous = await Place(key, null);
        Assert.Equal(HttpStatusCode.Conflict, anonymous.StatusCode);
        using var guest = await Place(guestKey, null);
        Assert.Equal(HttpStatusCode.Created, guest.StatusCode);

        using var anonymousHistory = await client.GetAsync("/api/account/orders");
        Assert.Equal(HttpStatusCode.Unauthorized, anonymousHistory.StatusCode);
        client.DefaultRequestHeaders.Add("Cookie", cookie);
        using var history = await client.GetAsync("/api/account/orders");
        history.EnsureSuccessStatusCode();
        Assert.True(history.Headers.CacheControl?.NoStore);
        var entry = Assert.Single((await history.Content.ReadFromJsonAsync<JsonElement>()).EnumerateArray());
        Assert.Equal(confirmation.GetProperty("orderId").GetString(), entry.GetProperty("orderId").GetString());
        Assert.Equal(202, Assert.Single(entry.GetProperty("items").EnumerateArray()).GetProperty("variantId").GetInt32());
        client.DefaultRequestHeaders.Remove("Cookie");
        client.DefaultRequestHeaders.Add("Cookie", ReadCookie(otherRegistration));
        Assert.Empty((await client.GetFromJsonAsync<JsonElement>("/api/account/orders")).EnumerateArray());

        using var db = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = factory.DatabasePath }.ToString());
        db.Open();
        using var query = db.CreateCommand();
        query.CommandText = "SELECT AccountId FROM DemoOrders WHERE IdempotencyKey = $key";
        var keyParameter = query.Parameters.AddWithValue("$key", key);
        Assert.Equal(accountId, Assert.IsType<string>(query.ExecuteScalar()));
        keyParameter.Value = guestKey;
        Assert.Equal(DBNull.Value, query.ExecuteScalar());
    }

    [Fact]
    public async Task Production_auth_is_disabled_without_opt_in()
    {
        using var factory = new DemoApiFactory();
        using var host = CreateHost(factory, enabled: false);
        using var client = Client(host);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/api/auth/me")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/api/account/orders")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/products")).StatusCode);
    }

    private static Task<HttpResponseMessage> WithSession(HttpClient client, string cookie, bool logout = false)
    {
        var request = new HttpRequestMessage(logout ? HttpMethod.Post : HttpMethod.Get,
            logout ? "/api/auth/logout" : "/api/auth/me");
        request.Headers.Add("Cookie", cookie);
        if (logout) request.Headers.Add("X-Luma-Action", "logout");
        return client.SendAsync(request);
    }

    [Fact]
    public async Task Registration_signs_in_and_logout_revokes_the_session()
    {
        using var factory = new DemoApiFactory();
        using var host = CreateHost(factory);
        using var client = Client(host);
        var registration = await client.PostAsJsonAsync("/api/auth/register", new { email = " DEMO@example.test ", password = Password });
        Assert.Equal(HttpStatusCode.Created, registration.StatusCode);
        var account = await registration.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(Email, account.GetProperty("email").GetString());
        Assert.Equal(2, account.EnumerateObject().Count());
        Assert.Equal("no-store", registration.Headers.CacheControl?.ToString());
        var header = registration.Headers.GetValues("Set-Cookie").Single();
        Assert.Contains("httponly", header, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("secure", header, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("samesite=strict", header, StringComparison.OrdinalIgnoreCase);
        var cookie = ReadCookie(registration);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/me")).StatusCode);
        var current = await WithSession(client, cookie);
        Assert.Equal(HttpStatusCode.OK, current.StatusCode);
        Assert.Equal(account.GetRawText(), await current.Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsync("/api/auth/logout", null)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await WithSession(client, cookie, logout: true)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await WithSession(client, cookie)).StatusCode);
    }

    [Fact]
    public async Task Login_checks_credentials_and_sessions_expire()
    {
        using var factory = new DemoApiFactory();
        using var host = CreateHost(factory);
        using var client = Client(host);
        Assert.Equal(HttpStatusCode.Created, (await client.PostAsJsonAsync("/api/auth/register",
            new { email = Email, password = Password })).StatusCode);
        var wrong = await client.PostAsJsonAsync("/api/auth/login", new { email = Email, password = "incorrect-password" });
        var absent = await client.PostAsJsonAsync("/api/auth/login", new { email = "absent@example.test", password = "incorrect-password" });
        Assert.Equal(HttpStatusCode.Unauthorized, wrong.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, absent.StatusCode);
        Assert.False(wrong.Headers.Contains("Set-Cookie"));
        Assert.False(absent.Headers.Contains("Set-Cookie"));
        var login = await client.PostAsJsonAsync("/api/auth/login", new { email = Email, password = Password });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        var cookie = ReadCookie(login);
        Assert.Equal(HttpStatusCode.OK, (await WithSession(client, cookie)).StatusCode);
        factory.Clock.Now = factory.Clock.Now.AddHours(8);
        Assert.Equal(HttpStatusCode.Unauthorized, (await WithSession(client, cookie)).StatusCode);
    }

    [Fact]
    public async Task Registration_validates_input_and_rejects_duplicate_emails()
    {
        using var factory = new DemoApiFactory();
        using var host = CreateHost(factory);
        using var client = Client(host);
        var invalid = await client.PostAsJsonAsync("/api/auth/register", new { email = "demo@example.com", password = "short" });
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        var problem = await invalid.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("validation_failed", problem.GetProperty("code").GetString());
        Assert.True(problem.GetProperty("errors").TryGetProperty("email", out _));
        Assert.True(problem.GetProperty("errors").TryGetProperty("password", out _));
        var credentials = new { email = Email, password = Password };
        Assert.Equal(HttpStatusCode.Created, (await client.PostAsJsonAsync("/api/auth/register", credentials)).StatusCode);
        var duplicate = await client.PostAsJsonAsync("/api/auth/register", credentials);
        Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);
        Assert.False(duplicate.Headers.Contains("Set-Cookie"));
    }

    [Fact]
    public async Task Authentication_attempts_are_rate_limited()
    {
        using var factory = new DemoApiFactory();
        using var host = CreateHost(factory);
        using var client = Client(host);
        for (var i = 0; i < 5; i++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync("/api/auth/login",
                new { email = Email, password = Password })).StatusCode);
        var limited = await client.PostAsJsonAsync("/api/auth/register", new { email = Email, password = Password });
        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
        Assert.NotNull(limited.Headers.RetryAfter);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/products")).StatusCode);
    }
}
