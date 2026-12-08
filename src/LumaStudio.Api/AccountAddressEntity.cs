namespace LumaStudio.Api;

internal class AccountAddressEntity
{
    public required string AccountId { get; set; }
    public required string PostalCode { get; set; }
    public required string City { get; set; }
    public required string StreetAddress { get; set; }
}