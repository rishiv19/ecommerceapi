using Microsoft.EntityFrameworkCore;
using ECommerceAPI.Models;

namespace ECommerceAPI.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        public DbSet<Product> Products { get; set; }
        public DbSet<Category> Categories { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<Cart> Carts { get; set; }
        public DbSet<CartItem> CartItems { get; set; }
        public DbSet<Order> Orders { get; set; }
        public DbSet<OrderItem> OrderItems { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<User>(entity =>
            {
                entity.Property(user => user.Email).HasMaxLength(256).IsRequired();
                entity.Property(user => user.FullName).HasMaxLength(100).IsRequired();
                entity.Property(user => user.PasswordHash).IsRequired();
                entity.Property(user => user.Role).HasMaxLength(50).IsRequired();
                entity.HasIndex(user => user.Email).IsUnique();
            });

            modelBuilder.Entity<Category>(entity =>
            {
                entity.Property(category => category.CategoryName)
                    .HasMaxLength(100)
                    .IsRequired();
            });

            modelBuilder.Entity<Product>(entity =>
            {
                entity.Property(product => product.ProductName)
                    .HasMaxLength(200)
                    .IsRequired();
                entity.Property(product => product.Description).HasMaxLength(2000);
                entity.Property(product => product.ImageUrl).HasMaxLength(2048);
                entity.Property(product => product.Price).HasPrecision(18, 2);
                entity.HasOne(product => product.Category)
                    .WithMany(category => category.Products)
                    .HasForeignKey(product => product.CategoryId)
                    .OnDelete(DeleteBehavior.Restrict);
                entity.ToTable("Products", table =>
                {
                    table.HasCheckConstraint("CK_Products_Price_NonNegative", "[Price] >= 0");
                    table.HasCheckConstraint("CK_Products_Stock_NonNegative", "[Stock] >= 0");
                });
            });

            modelBuilder.Entity<Cart>(entity =>
            {
                entity.HasIndex(cart => cart.UserId).IsUnique();
                entity.HasOne<User>()
                    .WithMany()
                    .HasForeignKey(cart => cart.UserId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<CartItem>(entity =>
            {
                entity.HasIndex(item => new { item.CartId, item.ProductId }).IsUnique();
                entity.HasOne(item => item.Cart)
                    .WithMany(cart => cart.CartItems)
                    .HasForeignKey(item => item.CartId)
                    .OnDelete(DeleteBehavior.Cascade);
                entity.HasOne(item => item.Product)
                    .WithMany()
                    .HasForeignKey(item => item.ProductId)
                    .OnDelete(DeleteBehavior.Restrict);
                entity.ToTable("CartItems", table =>
                    table.HasCheckConstraint("CK_CartItems_Quantity_Positive", "[Quantity] > 0"));
            });

            modelBuilder.Entity<Order>(entity =>
            {
                entity.Property(order => order.TotalAmount).HasPrecision(18, 2);
                entity.Property(order => order.OrderStatus).HasMaxLength(20).IsRequired();
                entity.HasOne<User>()
                    .WithMany()
                    .HasForeignKey(order => order.UserId)
                    .OnDelete(DeleteBehavior.Restrict);
                entity.ToTable("Orders", table =>
                {
                    table.HasCheckConstraint("CK_Orders_TotalAmount_NonNegative", "[TotalAmount] >= 0");
                    table.HasCheckConstraint("CK_Orders_Status_Allowed", "[OrderStatus] IN ('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled')");
                });
            });

            modelBuilder.Entity<OrderItem>(entity =>
            {
                entity.Property(item => item.UnitPrice).HasPrecision(18, 2);
                entity.HasOne(item => item.Order)
                    .WithMany(order => order.OrderItems)
                    .HasForeignKey(item => item.OrderId)
                    .OnDelete(DeleteBehavior.Cascade);
                entity.HasOne(item => item.Product)
                    .WithMany()
                    .HasForeignKey(item => item.ProductId)
                    .OnDelete(DeleteBehavior.Restrict);
                entity.ToTable("OrderItems", table =>
                {
                    table.HasCheckConstraint("CK_OrderItems_Quantity_Positive", "[Quantity] > 0");
                    table.HasCheckConstraint("CK_OrderItems_UnitPrice_NonNegative", "[UnitPrice] >= 0");
                });
            });
        }
    }
}
