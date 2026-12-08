using Microsoft.EntityFrameworkCore;
using SampleProject2.Models;

namespace SampleProject2.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }
        
        public DbSet<User> Users => Set<User>();
        public DbSet<Room> Rooms => Set<Room>();
        public DbSet<Booking> Booking => Set<Booking>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            

            // Seed data must be static: hashing or DateTime.UtcNow here changes the model on
            // every build and breaks migrations (PendingModelChangesWarning).
            // Pre-computed BCrypt hashes: admin = "Admin123!", user = "User123!"
            const string adminPasswordHash = "$2a$11$lZY6D8OiaR/hQTjsac1lse4a43QtZHVp029fNhEyqMmC9kW60FpWC";
            const string userPasswordHash = "$2a$11$Bmik2Dj6r8X.tzK5pF5Ei.lmC4kmDfWjZSies7uG//63RQaYNWjea";
            var seedDate = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);

            modelBuilder.Entity<User>().HasData(
                new User { Id = 1, Username = "admin", PasswordHash = adminPasswordHash, Role = "Admin", CreatedAt = seedDate, IsActive = true },
                new User { Id = 2, Username = "user", PasswordHash = userPasswordHash, Role = "User", CreatedAt = seedDate, IsActive = true }
            );

            modelBuilder.Entity<Room>().HasData(
                new Room { Id = 1, Name = "Conference Room A", Capacity = 10 },
                new Room { Id = 2, Name = "Conference Room B", Capacity = 20 },
                new Room { Id = 3, Name = "Conference Room C", Capacity = 15 }
            );
        }
    }
}
