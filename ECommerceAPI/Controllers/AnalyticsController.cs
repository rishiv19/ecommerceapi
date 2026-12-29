using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

using ECommerceAPI.Data;

namespace ECommerceAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class AnalyticsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public AnalyticsController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetAnalytics()
        {
            var totalOrders = await _context.Orders.CountAsync();

            var totalRevenue = await _context.Orders
                .Where(o => o.OrderStatus != "Cancelled")
                .SumAsync(o => (decimal?)o.TotalAmount) ?? 0;

            var pendingOrders = await _context.Orders
                .CountAsync(o => o.OrderStatus == "Pending");

            var deliveredOrders = await _context.Orders
                .CountAsync(o => o.OrderStatus == "Delivered");

            var totalProducts = await _context.Products.CountAsync();

            var lowStockProducts = await _context.Products
                .CountAsync(p => p.Stock <= 5);

            var bestSellingProducts = await _context.OrderItems
                .Where(oi => oi.Order != null && oi.Order.OrderStatus != "Cancelled")
                .GroupBy(oi => new
                {
                    oi.ProductId,
                    oi.Product!.ProductName
                })
                .Select(g => new
                {
                    ProductId = g.Key.ProductId,
                    ProductName = g.Key.ProductName,
                    TotalSold = g.Sum(x => x.Quantity),
                    Revenue = g.Sum(x => x.Quantity * x.UnitPrice)
                })
                .OrderByDescending(x => x.TotalSold)
                .Take(5)
                .ToListAsync();

            var recentOrders = await _context.Orders
                .OrderByDescending(o => o.OrderDate)
                .Take(5)
                .Select(o => new
                {
                    o.OrderId,
                    o.OrderDate,
                    o.TotalAmount,
                    o.OrderStatus
                })
                .ToListAsync();

            return Ok(new
            {
                totalOrders,
                totalRevenue,
                pendingOrders,
                deliveredOrders,
                totalProducts,
                lowStockProducts,
                bestSellingProducts,
                recentOrders
            });
        }
    }
}