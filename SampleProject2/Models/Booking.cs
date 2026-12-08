using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;

namespace SampleProject2.Models
{
    public class Booking
    {
        public int Id { get; set; }    
        public required Room Room{ get; set; }

        [Required(ErrorMessage = "Title is required")]
        [StringLength(100, MinimumLength = 2, ErrorMessage = "Title must be between 2 and 100 characters")]
        public string Title { get; set; } = string.Empty;
        // Set by the server from the logged-in user; clients don't need to send it.
        [ValidateNever]
        public User BookedBy { get; set; } = null!;
        public DateTime StartTime { get; set; }
        //EndTime is After StartTime, but can be null if the booking is ongoing
        public DateTime? EndTime { get; set; }

        public int AttendeeCount { get; set; }

    }
}
