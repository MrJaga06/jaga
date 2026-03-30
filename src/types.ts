export interface Student {
  id: string;
  name: string;
  roomNumber: string;
  phone: string;
  idProof: string;
  joinDate: string;
  photo?: string;
  documentProof?: string;
  parentPhone: string;
  workOrCollege: string;
}

export interface Room {
  number: string;
  status: "occupied" | "vacant" | "maintenance";
  capacity: number;
  currentOccupants: number;
  type: "AC" | "Non-AC";
  amenities: string[];
}

export interface Fee {
  id: string;
  studentId: string;
  totalAmount: number;
  paidAmount: number;
  balance: number;
  status: "paid" | "pending" | "partial";
  paymentMode?: "Cash" | "UPI" | "Bank Transfer";
  dueDate: string;
  month: string; // e.g. "March 2026"
}

export interface Complaint {
  id: string;
  studentId: string;
  title: string;
  description: string;
  status: "pending" | "resolved" | "in-progress";
  date: string;
}

export interface Attendance {
  id: string;
  studentId: string;
  type: "entry" | "exit";
  timestamp: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: "Groceries" | "Utilities" | "Rent" | "Staff Salary" | "Supplies" | "Other";
  date: string;
  description?: string;
}

export interface Drawing {
  id: string;
  title: string;
  amount: number;
  date: string;
  description?: string;
}

export interface UPITransaction {
  id: string;
  utr: string; // Unique Transaction Reference
  amount: number;
  date: string;
  senderName: string;
  senderPhone?: string;
  status: "matched" | "unmatched" | "ignored";
  matchedStudentId?: string;
}

export interface AppData {
  students: Student[];
  rooms: Room[];
  fees: Fee[];
  complaints: Complaint[];
  attendance: Attendance[];
  announcements: Announcement[];
  expenses: Expense[];
  drawings: Drawing[];
  upiTransactions?: UPITransaction[];
  upiId?: string;
  hostelName?: string;
  signature?: string; // base64 string of the signature image
}
