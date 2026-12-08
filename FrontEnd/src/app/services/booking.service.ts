import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../api.config';
import { Observable } from 'rxjs';
import { Booking } from '../models/booking.model';

/** Body the API expects for create/update (the booker is taken from the logged-in user). */
export interface BookingRequest {
  roomId: number;
  title: string;
  startTime: string;
  endTime: string | null;
  attendeeCount: number;
}

function toRequest(b: Booking): BookingRequest {
  return {
    roomId: b.room.id,
    title: b.title,
    startTime: b.startTime,
    endTime: b.endTime || null,
    attendeeCount: b.attendeeCount
  };
}

@Injectable({
  providedIn: 'root'
})
export class BookingService {
  private apiUrl = `${API_BASE_URL}/booking`;

  constructor(private http: HttpClient) {}

  getBookings(): Observable<Booking[]> {
    return this.http.get<Booking[]>(this.apiUrl);
  }

  getBooking(id: number): Observable<Booking> {
    return this.http.get<Booking>(`${this.apiUrl}/${id}`);
  }

  // Create a new booking when create new booking form is submitted Endtime is after start time and attendee count is less than or equal to room capacity
  createBooking(booking: Booking): Observable<Booking> {
    return this.http.post<Booking>(this.apiUrl, toRequest(booking));
  }

  updateBooking(id: number, booking: Booking): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, toRequest(booking));
  }

  deleteBooking(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}