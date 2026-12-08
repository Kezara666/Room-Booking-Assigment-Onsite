using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SampleProject2.Data;
using SampleProject2.Models;

namespace SampleProject2.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class RoomController : ControllerBase
{
    private readonly AppDbContext _context;

    public RoomController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Room>>> GetRooms()
    {
        return await _context.Rooms.OrderBy(r => r.Name).ToListAsync();
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<Room>> GetRoom(int id)
    {
        var room = await _context.Rooms.FindAsync(id);
        if (room == null) return NotFound();
        return room;
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<Room>> CreateRoom(Room Room)
    {
        Room.Id = 0;
        Room.Name = Room.Name.Trim();
        if (await _context.Rooms.AnyAsync(r => r.Name == Room.Name))
            return BadRequest("A room with this name already exists");

        _context.Rooms.Add(Room);
        await _context.SaveChangesAsync();
        return CreatedAtAction(nameof(GetRoom), new { id = Room.Id }, Room);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateRoom(int id, Room Room)
    {
        if (id != Room.Id) return BadRequest();

        var existing = await _context.Rooms.FindAsync(id);
        if (existing == null) return NotFound();

        var name = Room.Name.Trim();
        if (await _context.Rooms.AnyAsync(r => r.Id != id && r.Name == name))
            return BadRequest("A room with this name already exists");

        // Don't shrink a room below the size of bookings that haven't finished yet.
        var largestUpcoming = await _context.Booking
            .Where(b => b.Room.Id == id && (b.EndTime == null || b.EndTime > DateTime.Now))
            .MaxAsync(b => (int?)b.AttendeeCount) ?? 0;
        if (Room.Capacity < largestUpcoming)
            return BadRequest($"Capacity cannot be lower than an upcoming booking's attendee count ({largestUpcoming})");

        existing.Name = name;
        existing.Capacity = Room.Capacity;

        await _context.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteRoom(int id)
    {
        var Room = await _context.Rooms.FindAsync(id);
        if (Room == null) return NotFound();

        // Deleting a room would cascade-delete its bookings; block it instead.
        if (await _context.Booking.AnyAsync(b => b.Room.Id == id))
            return BadRequest("Cannot delete a room that has bookings");

        _context.Rooms.Remove(Room);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
