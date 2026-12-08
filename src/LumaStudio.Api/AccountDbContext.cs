using Microsoft.EntityFrameworkCore;
namespace LumaStudio.Api;

internal class AccountDbContext(DbContextOptions<AccountDbContext> options): DbContext(options)
{
    public DbSet<AccountAddressEntity> DemoAddresses => Set<AccountAddressEntity>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<AccountAddressEntity>()
            .HasKey(address => address.AccountId);
    }
}