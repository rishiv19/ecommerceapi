using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using System.Data;
using System.Security.Claims;

using ECommerceAPI.Data;
using ECommerceAPI.Models;
using ECommerceAPI.DTOs;

namespace ECommerceAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Customer")]
    public class CartController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public CartController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET USER ID FROM JWT

        private bool TryGetUserId(out int userId)
        {
            userId = 0;

            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            return int.TryParse(claim, out userId);
        }

        // GET: api/cart
        // Customer can view only their own cart.

        [HttpGet]
        public async Task<IActionResult> GetCart()
        {
            if (!TryGetUserId(out int userId))
                return Unauthorized();

            var cart = await _context.Carts
                .Include(c => c.CartItems)
                .ThenInclude(ci => ci.Product)
                .FirstOrDefaultAsync(c => c.UserId == userId);

            if (cart == null)
            {
                return Ok(new
                {
                    items = new object[0],
                    total = 0
                });
            }

            var items = cart.CartItems.Select(ci => new
            {
                ci.CartItemId,
                ci.ProductId,
                ProductName = ci.Product!.ProductName,
                Price = ci.Product.Price,
                ci.Quantity,
                SubTotal = ci.Product.Price * ci.Quantity
            }).ToList();

            return Ok(new
            {
                items,
                total = items.Sum(i => i.SubTotal)
            });
        }

        // POST: api/cart
        // Add product to customer's own cart.

        [HttpPost]
        public async Task<IActionResult> AddToCart(
            [FromBody] AddToCartDto dto)
        {
            if (!TryGetUserId(out int userId))
                return Unauthorized();

            await using var transaction =
                await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable);

            var product = await _context.Products
                .FindAsync(dto.ProductId);

            if (product == null)
                return NotFound(new
                {
                    message = "Product not found"
                });

            if (product.Stock <= 0)
                return BadRequest(new
                {
                    message = "Product is out of stock"
                });

            var cart = await _context.Carts
                .FirstOrDefaultAsync(c => c.UserId == userId);

            if (cart == null)
            {
                cart = new Cart
                {
                    UserId = userId,
                    CreatedAt = DateTime.UtcNow
                };

                _context.Carts.Add(cart);

                await _context.SaveChangesAsync();
            }

            var existingItems = await _context.CartItems
                .Where(ci =>
                    ci.CartId == cart.CartId &&
                    ci.ProductId == dto.ProductId)
                .ToListAsync();
            var existingItem = existingItems.FirstOrDefault();

            int newQuantity = dto.Quantity +
                existingItems.Sum(item => item.Quantity);

            if (newQuantity > 100)
                return BadRequest(new
                {
                    message = "A cart item cannot exceed 100 units"
                });

            if (newQuantity > product.Stock)
                return BadRequest(new
                {
                    message = "Insufficient stock"
                });

            if (existingItem != null)
            {
                existingItem.Quantity = newQuantity;
                _context.CartItems.RemoveRange(existingItems.Skip(1));
            }
            else
            {
                _context.CartItems.Add(new CartItem
                {
                    CartId = cart.CartId,
                    ProductId = dto.ProductId,
                    Quantity = dto.Quantity
                });
            }

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return Ok(new
            {
                message = "Product added to cart successfully"
            });
        }

        // PUT: api/cart/1
        // Update only customer's own cart item.

        [HttpPut("{cartItemId:int}")]
        public async Task<IActionResult> UpdateCartItem(
            int cartItemId,
            [FromBody] UpdateCartDto dto)
        {
            if (!TryGetUserId(out int userId))
                return Unauthorized();

            var item = await _context.CartItems
                .Include(ci => ci.Cart)
                .Include(ci => ci.Product)
                .FirstOrDefaultAsync(ci =>
                    ci.CartItemId == cartItemId &&
                    ci.Cart!.UserId == userId);

            if (item == null || item.Product == null)
                return NotFound(new
                {
                    message = "Cart item not found"
                });

            if (dto.Quantity > item.Product.Stock)
                return BadRequest(new
                {
                    message = "Insufficient stock"
                });

            item.Quantity = dto.Quantity;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cart updated successfully"
            });
        }

        // DELETE: api/cart/1
        // Delete only customer's own cart item.

        [HttpDelete("{cartItemId:int}")]
        public async Task<IActionResult> RemoveCartItem(
            int cartItemId)
        {
            if (!TryGetUserId(out int userId))
                return Unauthorized();

            var item = await _context.CartItems
                .Include(ci => ci.Cart)
                .FirstOrDefaultAsync(ci =>
                    ci.CartItemId == cartItemId &&
                    ci.Cart!.UserId == userId);

            if (item == null)
                return NotFound(new
                {
                    message = "Cart item not found"
                });

            _context.CartItems.Remove(item);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Product removed from cart successfully"
            });
        }
    }
}