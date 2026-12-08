import { Room } from "./room.model";
import { User } from "./user.model";

export interface Booking {
  id: number;
  room: Room;
  title: string;
  bookedBy?: User; // set by the server
  startTime: string;
  endTime?: string | null;
  attendeeCount: number;
}
