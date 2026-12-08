import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { Booking } from '../../models/booking.model';
import { Room } from '../../models/room.model';
import { BookingService } from '../../services/booking.service';
import { apiErrorMessage } from '../../api-error';
import { RoomService } from '../../services/room.service';

@Component({
  selector: 'app-booking-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h2>Booking Management</h2>
        <div class="d-flex gap-2">
          <span class="badge bg-secondary align-self-center">{{ user?.username }} ({{ user?.role }})</span>
          <button class="btn btn-outline-secondary btn-sm" (click)="logout()">Logout</button>
        </div>
      </div>

      <div class="alert alert-danger" *ngIf="errorMessage">{{ errorMessage }}</div>

      <!-- Add/Edit Form (any logged-in user can book) -->
      <div class="card mb-4">
        <div class="card-header">
          <h5>{{ editingBooking ? 'Edit Booking' : 'Add Booking' }}</h5>
        </div>
        <div class="card-body">
          <form (ngSubmit)="onSubmit()" #bookingForm="ngForm">
            <div class="row">
              <div class="col-md-6 mb-3">
                <label class="form-label">Title</label>
                <input type="text" class="form-control" [(ngModel)]="booking.title" name="title" minlength="2" maxlength="100" required>
              </div>
              <div class="col-md-6 mb-3">
                <label class="form-label">Room</label>
                <select class="form-select" [(ngModel)]="booking.room" name="room" [compareWith]="compareRooms" required>
                  <option *ngFor="let r of rooms" [ngValue]="r">{{ r.name }} (capacity {{ r.capacity }})</option>
                </select>
              </div>
            </div>
            <div class="row">
              <div class="col-md-4 mb-3">
                <label class="form-label">Start Time</label>
                <input type="datetime-local" class="form-control" [(ngModel)]="booking.startTime" name="startTime" [min]="editingBooking ? null : minStart" required>
              </div>
              <div class="col-md-4 mb-3">
                <label class="form-label">End Time</label>
                <input type="datetime-local" class="form-control" [(ngModel)]="booking.endTime" name="endTime" [min]="booking.startTime || minStart">
                <div class="form-text">Leave empty for an open-ended booking.</div>
              </div>
              <div class="col-md-4 mb-3">
                <label class="form-label">Attendees</label>
                <input type="number" class="form-control" [(ngModel)]="booking.attendeeCount" name="attendeeCount" min="1" [max]="booking.room.capacity || null" required>
              </div>
            </div>
            <div class="d-flex gap-2">
              <button type="submit" class="btn btn-primary" [disabled]="bookingForm.invalid || saving">
                {{ editingBooking ? 'Update' : 'Create' }}
              </button>
              <button *ngIf="editingBooking" type="button" class="btn btn-secondary" (click)="cancelEdit()">
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Bookings Table -->
      <div class="card">
        <div class="card-header">
          <h5>Bookings</h5>
        </div>
        <div class="card-body">
          <div class="table-responsive">
            <table class="table table-striped table-hover">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Room</th>
                  <th>Booked By</th>
                  <th>Start</th>
                  <th>End</th>
                  <th>Attendees</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let p of bookings">
                  <td>{{ p.id }}</td>
                  <td>{{ p.title }}</td>
                  <td>{{ p.room.name }}</td>
                  <td>{{ p.bookedBy?.username }}</td>
                  <td>{{ p.startTime | date:'short' }}</td>
                  <td>{{ p.endTime ? (p.endTime | date:'short') : 'Open' }}</td>
                  <td>{{ p.attendeeCount }}</td>
                  <td>
                    <ng-container *ngIf="canModify(p)">
                      <button class="btn btn-sm btn-outline-primary me-1" (click)="editBooking(p)">Edit</button>
                      <button class="btn btn-sm btn-outline-danger" (click)="deleteBooking(p.id)">Delete</button>
                    </ng-container>
                  </td>
                </tr>
                <tr *ngIf="bookings.length === 0">
                  <td colspan="8" class="text-center">No bookings found</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .container { max-width: 1000px; margin: 0 auto; padding: 20px; }
    .card { margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .table th, .table td { vertical-align: middle; }
  `]
})
export class BookingListComponent implements OnInit {
  bookings: Booking[] = [];
  rooms: Room[] = [];
  errorMessage = '';
  saving = false;
  booking: Booking = this.resetBooking();
  editingBooking: Booking | null = null;
  user: { userId: number; username: string; role: string } | null = null;

  constructor(
    private bookingService: BookingService,
    private roomService: RoomService,
    private authService: AuthService,
    private router: Router
  ) {}

  get isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  /** Earliest value for the start-time picker: now, in local "YYYY-MM-DDTHH:mm". */
  get minStart(): string {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }

  /** Mirrors the API rule: owners can change their own bookings, admins can change any. */
  canModify(b: Booking): boolean {
    return this.isAdmin || (!!this.user && b.bookedBy?.id === this.user.userId);
  }

  ngOnInit() {
    this.user = this.authService.getUser();
    this.loadBookings();
    this.roomService.getRooms().subscribe({
      next: (data: Room[]) => this.rooms = data,
      error: (err: unknown) => this.errorMessage = apiErrorMessage(err, 'Error loading rooms')
    });
  }

  compareRooms(a: Room | null, b: Room | null): boolean {
    return !!a && !!b && a.id === b.id;
  }

  loadBookings() {
    this.bookingService.getBookings().subscribe({
      next: (data: Booking[]) => this.bookings = data,
      error: (err: unknown) => this.errorMessage = apiErrorMessage(err, 'Error loading bookings')
    });
  }

  onSubmit() {
    this.errorMessage = '';
    if (!this.booking.room?.id) {
      this.errorMessage = 'Please select a room';
      return;
    }
    if (this.booking.endTime && this.booking.endTime <= this.booking.startTime) {
      this.errorMessage = 'End time must be after start time';
      return;
    }
    if (this.booking.attendeeCount > this.booking.room.capacity) {
      this.errorMessage = `This room holds at most ${this.booking.room.capacity} people`;
      return;
    }

    this.saving = true;
    const request: Observable<unknown> = this.editingBooking
      ? this.bookingService.updateBooking(this.editingBooking.id, this.booking)
      : this.bookingService.createBooking(this.booking);
    const action = this.editingBooking ? 'updating' : 'creating';

    request.subscribe({
      next: () => {
        this.saving = false;
        this.loadBookings();
        this.cancelEdit();
      },
      error: (err: unknown) => {
        this.saving = false;
        this.errorMessage = apiErrorMessage(err, `Error ${action} booking`);
      }
    });
  }

  editBooking(p: Booking) {
    this.editingBooking = p;
    this.errorMessage = '';
    // datetime-local inputs expect "YYYY-MM-DDTHH:mm"
    this.booking = {
      ...p,
      startTime: p.startTime?.slice(0, 16) ?? '',
      endTime: p.endTime ? p.endTime.slice(0, 16) : null
    };
  }

  cancelEdit() {
    this.editingBooking = null;
    this.errorMessage = '';
    this.booking = this.resetBooking();
  }

  deleteBooking(id: number) {
    if (confirm('Are you sure you want to delete this booking?')) {
      this.bookingService.deleteBooking(id).subscribe({
        next: () => {
          if (this.editingBooking?.id === id) this.cancelEdit();
          this.loadBookings();
        },
        error: (err: unknown) => this.errorMessage = apiErrorMessage(err, 'Error deleting booking')
      });
    }
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  private resetBooking(): Booking {
    return { id: 0, room: { id: 0, name: '', capacity: 0 }, title: '', startTime: '', endTime: null, attendeeCount: 1 };
  }
}