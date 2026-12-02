using Microsoft.Data.Sqlite;
using System.Text.Json;

namespace LumaStudio.Api;

public sealed record StoredOrder(OrderConfirmation? Confirmation, bool Replayed, bool Conflict);
public sealed record OrderHistoryEntry(string OrderId, DateTimeOffset CreatedAt, string Currency,
    decimal GrandTotal, IReadOnlyList<OrderLine> Items);

public sealed class OrderStore
{
    private readonly string connectionString;
    private readonly TimeProvider clock;

    public OrderStore(IConfiguration configuration, IHostEnvironment environment, TimeProvider clock)
    {
        this.clock = clock;
        var path = configuration["Orders:DatabasePath"] ?? Path.Combine(environment.ContentRootPath, "data", "orders.db");
        Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(path))!);
        connectionString = new SqliteConnectionStringBuilder { DataSource = path, Pooling = false }.ToString();
        using var connection = Open();
        using var transaction = connection.BeginTransaction(deferred: false);
        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = """
            CREATE TABLE IF NOT EXISTS DemoOrders (
                IdempotencyKey TEXT PRIMARY KEY,
                RequestHash TEXT NOT NULL,
                ResponseJson TEXT NOT NULL,
                ExpiresAt INTEGER NOT NULL,
                AccountId TEXT NULL
            );
            CREATE INDEX IF NOT EXISTS IX_DemoOrders_ExpiresAt ON DemoOrders(ExpiresAt);
            """;
        command.ExecuteNonQuery();
        // Existing databases keep their orders; legacy rows have no account owner.
        command.CommandText = "SELECT COUNT(*) FROM pragma_table_info('DemoOrders') WHERE name = 'AccountId'";
        if ((long)command.ExecuteScalar()! == 0)
        {
            command.CommandText = "ALTER TABLE DemoOrders ADD COLUMN AccountId TEXT NULL";
            command.ExecuteNonQuery();
        }
        transaction.Commit();
        PurgeExpired();
    }

    private SqliteConnection Open()
    {
        var connection = new SqliteConnection(connectionString);
        connection.Open();
        using var command = connection.CreateCommand();
        command.CommandText = "PRAGMA secure_delete=ON;";
        command.ExecuteNonQuery();
        return connection;
    }

    public StoredOrder Create(string key, OrderRequest request, string? accountId = null)
    {
        using var connection = Open();
        // Immediate transaction serializes the check+insert across concurrent requests/processes.
        using var transaction = connection.BeginTransaction(deferred: false);
        var now = clock.GetUtcNow();
        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = "DELETE FROM DemoOrders WHERE ExpiresAt <= $now";
        command.Parameters.AddWithValue("$now", now.ToUnixTimeMilliseconds());
        command.ExecuteNonQuery();
        command.Parameters.Clear();
        command.CommandText = "SELECT RequestHash, ResponseJson, AccountId FROM DemoOrders WHERE IdempotencyKey = $key";
        command.Parameters.AddWithValue("$key", key);
        var hash = Orders.Fingerprint(request);
        using (var reader = command.ExecuteReader())
        {
            if (reader.Read())
            {
                var existingAccountId = reader.IsDBNull(2) ? null : reader.GetString(2);
                if (existingAccountId != accountId || reader.GetString(0) != hash)
                    return new(null, false, true);
                var confirmation = JsonSerializer.Deserialize<OrderConfirmation>(reader.GetString(1), Orders.JsonOptions)!;
                reader.Close();
                transaction.Commit();
                return new(confirmation, true, false);
            }
        }
        var result = Orders.Price(request, now);
        command.Parameters.Clear();
        command.CommandText = """
            INSERT INTO DemoOrders (IdempotencyKey, RequestHash, ResponseJson, ExpiresAt, AccountId)
            VALUES ($key, $hash, $response, $expires, $accountId)
            """;
        command.Parameters.AddWithValue("$accountId", (object?)accountId ?? DBNull.Value);
        command.Parameters.AddWithValue("$key", key);
        command.Parameters.AddWithValue("$hash", hash);
        command.Parameters.AddWithValue("$response", JsonSerializer.Serialize(result, Orders.JsonOptions));
        command.Parameters.AddWithValue("$expires", result.ExpiresAt.ToUnixTimeMilliseconds());
        command.ExecuteNonQuery();
        transaction.Commit();
        return new(result, false, false);
    }

    public List<OrderHistoryEntry> History(string accountId)
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        // All orders have the same lifetime, so expiry follows creation order.
        command.CommandText = """
            SELECT ResponseJson FROM DemoOrders
            WHERE AccountId = $account AND ExpiresAt > $now
            ORDER BY ExpiresAt DESC, rowid DESC
            """;
        command.Parameters.AddWithValue("$account", accountId);
        command.Parameters.AddWithValue("$now", clock.GetUtcNow().ToUnixTimeMilliseconds());
        using var reader = command.ExecuteReader();
        var history = new List<OrderHistoryEntry>();
        while (reader.Read())
        {
            var order = JsonSerializer.Deserialize<OrderConfirmation>(reader.GetString(0), Orders.JsonOptions)!;
            history.Add(new(order.OrderId, order.CreatedAt, order.Currency, order.GrandTotal, order.Items));
        }
        return history;
    }

    public void PurgeExpired()
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = "DELETE FROM DemoOrders WHERE ExpiresAt <= $now";
        command.Parameters.AddWithValue("$now", clock.GetUtcNow().ToUnixTimeMilliseconds());
        command.ExecuteNonQuery();
    }
}

public sealed class OrderRetentionService(OrderStore store, ILogger<OrderRetentionService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(1));
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            try { store.PurgeExpired(); }
            catch (Exception) { logger.LogError("Demo order retention cleanup failed; will retry."); }
        }
    }
}
