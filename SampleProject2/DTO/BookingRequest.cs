using System.ComponentModel.DataAnnotations;

namespace SampleProject2.DTOs;

/// <summary>Body for creating or updating a booking. The booker is taken from the logged-in user.</summary>
public class BookingRequest
{
    /// <example>1</example>
    [Range(1, int.MaxValue, ErrorMessage = "RoomId is required")]
    public int RoomId { get; set; }

    /// <example>Team standup</example>
    [Required(ErrorMessage = "Title is required")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "Title must be between 2 and 100 characters")]
    public string Title { get; set; } = string.Empty;

    /// <example>2027-01-10T09:00:00</example>
    public DateTime StartTime { get; set; }

    /// <summary>Optional; leave null for an open-ended booking.</summary>
    /// <example>2027-01-10T10:00:00</example>
    public DateTime? EndTime { get; set; }

    /// <example>5</example>
    public int AttendeeCount { get; set; }
}
