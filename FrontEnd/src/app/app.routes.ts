import { Routes } from '@angular/router';
import { BookingListComponent } from './components/booking-list/booking-list.component';
import { LoginComponent } from './components/login/login.component';
import { AuthGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/bookings', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'bookings', component: BookingListComponent, canActivate: [AuthGuard] },
  { path: '**', redirectTo: '/bookings' }
];