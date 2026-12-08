using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SampleProject2.Data;
using SampleProject2.DTOs;
using SampleProject2.Models;

namespace SampleProject2.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BookingController : ControllerBase
{
    private readonly AppDbContext _context;

    public BookingController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Booking>>> GetBooking()
    {
        return await _context.Booking
            .Include(b => b.Room)
            .Include(b => b.BookedBy)
            .OrderBy(b => b.StartTime)
            .ToListAsync();
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<Booking>> GetBooking(int id)
    {
        var booking = await _context.Booking
            .Include(b => b.Room)
            .Include(b => b.BookedBy)
            .FirstOrDefaultAsync(b => b.Id == id);
        if (booking == null) return NotFound();
        return booking;
    }

    /// <summary>Any logged-in user can book a room; the booking is owned by that user.</summary>
    [HttpPost]
    public async Task<ActionResult<Booking>> CreateBooking(BookingRequest request)
    {
        var room = await _context.Rooms.FindAsync(request.RoomId);
        if (room == null) return BadRequest("Room not found");

        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        var error = await ValidateAsync(request, room, excludeId: null);
        if (error != null) return BadRequest(error);

        if (request.StartTime < DateTime.Now) return BadRequest("StartTime should be in the future");

        var booking = new Booking
        {
            Room = room,
            BookedBy = user,
            Title = request.Title,
            StartTime = request.StartTime,
            EndTime = request.EndTime,
            AttendeeCount = request.AttendeeCount
        };

        _context.Booking.Add(booking);
        await _context.SaveChangesAsync();
        return CreatedAtAction(nameof(GetBooking), new { id = booking.Id }, booking);
    }

    /// <summary>The booking's owner or an Admin can update it.</summary>
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateBooking(int id, BookingRequest request)
    {
        var existing = await _context.Booking.Include(b => b.BookedBy).FirstOrDefaultAsync(b => b.Id == id);
        if (existing == null) return NotFound();
        if (!CanModify(existing)) return Forbid();

        if (request.StartTime != existing.StartTime && request.StartTime < DateTime.Now)
            return BadRequest("StartTime should be in the future");

        var room = await _context.Rooms.FindAsync(request.RoomId);
        if (room == null) return BadRequest("Room not found");

        var error = await ValidateAsync(request, room, excludeId: id);
        if (error != null) return BadRequest(error);

        existing.Title = request.Title;
        existing.Room = room;
        existing.StartTime = request.StartTime;
        existing.EndTime = request.EndTime;
        existing.AttendeeCount = request.AttendeeCount;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>The booking's owner or an Admin can delete it.</summary>
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteBooking(int id)
    {
        var booking = await _context.Booking.Include(b => b.BookedBy).FirstOrDefaultAsync(b => b.Id == id);
        if (booking == null) return NotFound();
        if (!CanModify(booking)) return Forbid();

        _context.Booking.Remove(booking);
        await _context.SaveChangesAsync();
        return NoContent();
    }

    private bool CanModify(Booking booking)
    {
        if (User.IsInRole("Admin")) return true;
        var claim = User.FindFirst(ClaimTypes.NameIdentifier);
        return claim != null && int.TryParse(claim.Value, out var userId) && booking.BookedBy.Id == userId;
    }

    private async Task<User?> GetCurrentUserAsync()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier);
        if (claim == null || !int.TryParse(claim.Value, out var userId)) return null;
        return await _context.Users.FindAsync(userId);
    }

    private async Task<string?> ValidateAsync(BookingRequest booking, Room room, int? excludeId)
    {
        // EndTime must be after StartTime (null = open-ended)
        if (booking.EndTime.HasValue && booking.EndTime <= booking.StartTime)
            return "EndTime should be after StartTime";

        if (booking.AttendeeCount < 1)
            return "AttendeeCount should be at least 1";

        if (booking.AttendeeCount > room.Capacity)
            return $"AttendeeCount exceeds room capacity ({room.Capacity})";

        // Two ranges overlap when each starts before the other ends; a null EndTime never ends.
        var newEnd = booking.EndTime ?? DateTime.MaxValue;
        var overlaps = await _context.Booking
            .Where(b => b.Room.Id == room.Id && (excludeId == null || b.Id != excludeId))
            .AnyAsync(b => b.StartTime < newEnd &&
                           (b.EndTime == null || b.EndTime > booking.StartTime));

        return overlaps ? "The room is already booked for the given time range" : null;
    }
}
