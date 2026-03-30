import React from "react";
import { Plus, Search, Edit2, Trash2, UserPlus, Phone, CreditCard, Calendar, DoorOpen, X, Filter, ChevronDown, Camera, FileText, Briefcase, GraduationCap, Users } from "lucide-react";
import { AppData, Student } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";

interface StudentManagementProps {
  data: AppData;
  updateData: (newData: AppData) => void;
}

export function StudentManagement({ data, updateData }: StudentManagementProps) {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [editingStudent, setEditingStudent] = React.useState<Student | null>(null);
  const [showFilters, setShowFilters] = React.useState(false);
  
  // Advanced Filters
  const [dateRange, setDateRange] = React.useState({ start: "", end: "" });
  const [paymentStatus, setPaymentStatus] = React.useState<"all" | "paid" | "pending">("all");

  const filteredStudents = (data.students || []).filter(s => {
    const matchesSearch = 
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.roomNumber.includes(searchTerm) ||
      s.phone.includes(searchTerm) ||
      s.idProof.toLowerCase().includes(searchTerm.toLowerCase());
    
    const studentFee = (data.fees || []).find(f => f.studentId === s.id);
    const matchesPayment = paymentStatus === "all" || studentFee?.status === paymentStatus;

    const joinDate = new Date(s.joinDate);
    const matchesStartDate = !dateRange.start || joinDate >= new Date(dateRange.start);
    const matchesEndDate = !dateRange.end || joinDate <= new Date(dateRange.end);

    return matchesSearch && matchesPayment && matchesStartDate && matchesEndDate;
  });

  const [photoBase64, setPhotoBase64] = React.useState<string | undefined>(undefined);
  const [docBase64, setDocBase64] = React.useState<string | undefined>(undefined);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setter(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const studentId = editingStudent?.id || Math.random().toString(36).substr(2, 9);
    const roomNumber = formData.get("roomNumber") as string;
    const studentData: Student = {
      id: studentId,
      name: formData.get("name") as string,
      roomNumber: roomNumber,
      phone: formData.get("phone") as string,
      idProof: formData.get("idProof") as string,
      joinDate: formData.get("joinDate") as string,
      parentPhone: formData.get("parentPhone") as string,
      workOrCollege: formData.get("workOrCollege") as string,
      photo: photoBase64 || editingStudent?.photo,
      documentProof: docBase64 || editingStudent?.documentProof,
    };

    let newStudents;
    let newFees = [...(data.fees || [])];
    let newRooms = [...(data.rooms || [])];

    if (editingStudent) {
      newStudents = (data.students || []).map(s => s.id === editingStudent.id ? studentData : s);
      // If room changed, update room statuses and counts
      if (editingStudent.roomNumber !== roomNumber) {
        newRooms = newRooms.map(r => {
          if (r.number === editingStudent.roomNumber || r.number === roomNumber) {
            const count = newStudents.filter(s => s.roomNumber === r.number).length;
            return { 
              ...r, 
              status: count === 0 ? "vacant" : (count >= r.capacity ? "occupied" : "occupied"), // Maintenance is manual
              currentOccupants: count 
            };
          }
          return r;
        });
      } else {
        // Even if room didn't change, update count just in case
        newRooms = newRooms.map(r => {
          if (r.number === roomNumber) {
            const count = newStudents.filter(s => s.roomNumber === r.number).length;
            return { ...r, currentOccupants: count };
          }
          return r;
        });
      }
    } else {
      newStudents = [...(data.students || []), studentData];
      // Update room status and count
      newRooms = newRooms.map(r => {
        if (r.number === roomNumber) {
          const count = newStudents.filter(s => s.roomNumber === r.number).length;
          return { 
            ...r, 
            status: "occupied" as const,
            currentOccupants: count
          };
        }
        return r;
      });

      // Create initial fee record
      const selectedRoom = (data.rooms || []).find(r => r.number === roomNumber);
      const totalAmount = selectedRoom?.type === "AC" ? 7000 : 5200;
      const initialPaid = parseFloat(formData.get("initialPayment") as string || "0");
      const paymentMode = formData.get("paymentMode") as any;

      newFees.push({
        id: Math.random().toString(36).substr(2, 9),
        studentId: studentId,
        totalAmount: totalAmount,
        paidAmount: initialPaid,
        balance: totalAmount - initialPaid,
        status: initialPaid >= totalAmount ? "paid" : (initialPaid > 0 ? "partial" : "pending"),
        paymentMode: paymentMode,
        dueDate: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0],
        month: new Date().toLocaleString('default', { month: 'long', year: 'numeric' })
      });
    }

    updateData({ ...data, students: newStudents, fees: newFees, rooms: newRooms });
    setIsModalOpen(false);
    setEditingStudent(null);
    setPhotoBase64(undefined);
    setDocBase64(undefined);
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this student?")) {
      const studentToDelete = (data.students || []).find(s => s.id === id);
      const newStudents = (data.students || []).filter(s => s.id !== id);
      
      let newRooms = [...(data.rooms || [])];
      if (studentToDelete) {
        newRooms = newRooms.map(r => {
          if (r.number === studentToDelete.roomNumber) {
            const count = newStudents.filter(s => s.roomNumber === r.number).length;
            return { 
              ...r, 
              status: count === 0 ? "vacant" : r.status,
              currentOccupants: count 
            };
          }
          return r;
        });
      }

      updateData({ ...data, students: newStudents, rooms: newRooms });
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Student Management</h2>
          <p className="text-gray-500">Manage student profiles, room assignments, and contact info.</p>
        </div>
        <button 
          onClick={() => {
            setEditingStudent(null);
            setIsModalOpen(true);
          }}
          className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 hover:bg-indigo-700 transition-colors shadow-sm"
        >
          <UserPlus size={20} />
          Add Student
        </button>
      </header>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-4">
        <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="text" 
              placeholder="Search by name, room, or ID proof..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              "p-2 rounded-xl border transition-all flex items-center gap-2 px-4",
              showFilters ? "bg-indigo-50 border-indigo-200 text-indigo-600" : "border-gray-200 text-gray-600 hover:bg-gray-50"
            )}
          >
            <Filter size={20} />
            <span className="text-sm font-medium">Filters</span>
            <ChevronDown size={16} className={cn("transition-transform", showFilters && "rotate-180")} />
          </button>
        </div>

        {showFilters && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-gray-50"
          >
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Payment Status</label>
              <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-200">
                {(["all", "paid", "pending"] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setPaymentStatus(s)}
                    className={cn(
                      "flex-1 py-1.5 rounded-lg text-xs font-bold transition-all capitalize",
                      paymentStatus === s ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-900"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Join Date From</label>
              <input 
                type="date"
                className="w-full px-4 py-2 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                value={dateRange.start}
                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Join Date To</label>
              <input 
                type="date"
                className="w-full px-4 py-2 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                value={dateRange.end}
                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              />
            </div>
          </motion.div>
        )}
      </div>

      {/* Student Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredStudents.map((student) => {
            const fee = data.fees.find(f => f.studentId === student.id);
            return (
              <motion.div
                key={student.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow group relative"
              >
                <div className="flex justify-between items-start mb-4">
                  {student.photo ? (
                    <img 
                      src={student.photo} 
                      alt={student.name} 
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-indigo-50 shadow-sm"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-xl shadow-sm">
                      {student.name.charAt(0)}
                    </div>
                  )}
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => {
                          setEditingStudent(student);
                          setIsModalOpen(true);
                        }}
                        className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        onClick={() => handleDelete(student.id)}
                        className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                    {fee && (
                      <span className={cn(
                        "text-[10px] font-bold uppercase px-2 py-0.5 rounded-full",
                        fee.status === "paid" ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                      )}>
                        {fee.status}
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="text-lg font-bold text-gray-900">{student.name}</h3>
                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <DoorOpen size={16} className="text-gray-400" />
                    <span className="font-medium">Room {student.roomNumber}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <Phone size={16} className="text-gray-400" />
                    <span>{student.phone}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <Users size={16} className="text-gray-400" />
                    <span>Parent: {student.parentPhone}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <Briefcase size={16} className="text-gray-400" />
                    <span className="truncate">{student.workOrCollege}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <CreditCard size={16} className="text-gray-400" />
                    <div className="flex items-center gap-2">
                      <span className="bg-gray-100 px-2 py-0.5 rounded text-xs font-medium">{student.idProof}</span>
                      {student.documentProof && (
                        <button 
                          onClick={() => {
                            const win = window.open();
                            win?.document.write(`<iframe src="${student.documentProof}" frameborder="0" style="border:0; top:0px; left:0px; bottom:0px; right:0px; width:100%; height:100%;" allowfullscreen></iframe>`);
                          }}
                          className="text-indigo-600 hover:text-indigo-700 font-medium text-xs flex items-center gap-1"
                        >
                          <FileText size={12} />
                          View Proof
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-900 font-semibold bg-gray-50 p-2 rounded-lg border border-gray-100">
                    <Calendar size={16} className="text-indigo-500" />
                    <span>Joined: {student.joinDate}</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-900">{editingStudent ? "Edit Student" : "Add New Student"}</h3>
              <button onClick={() => {
                setIsModalOpen(false);
                setPhotoBase64(undefined);
                setDocBase64(undefined);
              }} className="text-gray-400 hover:text-gray-600">
                <XIcon size={24} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="flex items-center gap-4 mb-4">
                <div className="relative group">
                  <div className="w-20 h-20 rounded-2xl bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden">
                    {(photoBase64 || editingStudent?.photo) ? (
                      <img src={photoBase64 || editingStudent?.photo} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <Camera className="text-gray-400" size={24} />
                    )}
                  </div>
                  <input 
                    type="file" 
                    accept="image/*" 
                    className="absolute inset-0 opacity-0 cursor-pointer" 
                    onChange={(e) => handleFileChange(e, setPhotoBase64)}
                  />
                  <div className="absolute -bottom-2 -right-2 bg-indigo-600 text-white p-1.5 rounded-lg shadow-lg group-hover:bg-indigo-700 transition-colors">
                    <Plus size={14} />
                  </div>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">Student Photo</h4>
                  <p className="text-xs text-gray-500">Click to upload portrait</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input 
                  name="name" 
                  defaultValue={editingStudent?.name} 
                  required 
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Room</label>
                  <select 
                    name="roomNumber" 
                    defaultValue={editingStudent?.roomNumber} 
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="">Select Room</option>
                    {(data.rooms || []).map(r => (
                      <option 
                        key={r.number} 
                        value={r.number}
                        disabled={r.status === "occupied" && r.number !== editingStudent?.roomNumber}
                      >
                        Room {r.number} ({r.type} - ₹{r.type === "AC" ? "7000" : "5200"}) {r.status === "occupied" ? "- Occupied" : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Student Phone</label>
                  <input 
                    name="phone" 
                    defaultValue={editingStudent?.phone} 
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>
              {!editingStudent && (
                <div className="grid grid-cols-2 gap-4 bg-indigo-50 p-4 rounded-xl">
                  <div>
                    <label className="block text-sm font-medium text-indigo-900 mb-1">Initial Payment</label>
                    <input 
                      name="initialPayment" 
                      type="number"
                      placeholder="₹0"
                      className="w-full px-4 py-2 rounded-xl border border-indigo-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-indigo-900 mb-1">Payment Mode</label>
                    <select 
                      name="paymentMode" 
                      className="w-full px-4 py-2 rounded-xl border border-indigo-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                    >
                      <option value="Cash">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                    </select>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Parent's Phone</label>
                  <input 
                    name="parentPhone" 
                    defaultValue={editingStudent?.parentPhone} 
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Join Date</label>
                  <input 
                    name="joinDate" 
                    type="date" 
                    defaultValue={editingStudent?.joinDate || new Date().toISOString().split('T')[0]} 
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Workplace / College Name</label>
                <div className="relative">
                  <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input 
                    name="workOrCollege" 
                    defaultValue={editingStudent?.workOrCollege} 
                    required 
                    placeholder="e.g. ABC University or XYZ Corp"
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ID Proof (e.g. Aadhar)</label>
                <input 
                  name="idProof" 
                  defaultValue={editingStudent?.idProof} 
                  required 
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Document Proof (Upload)</label>
                <div className="relative flex items-center gap-3 p-4 rounded-xl border-2 border-dashed border-gray-200 hover:border-indigo-300 transition-colors group">
                  <FileText className="text-gray-400 group-hover:text-indigo-500" size={24} />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{(docBase64 || editingStudent?.documentProof) ? "Document Uploaded" : "Upload ID Proof Document"}</p>
                    <p className="text-xs text-gray-500">PDF or Image</p>
                  </div>
                  <input 
                    type="file" 
                    accept="image/*,application/pdf" 
                    className="absolute inset-0 opacity-0 cursor-pointer" 
                    onChange={(e) => handleFileChange(e, setDocBase64)}
                  />
                </div>
              </div>
              <div className="pt-4 flex gap-3 sticky bottom-0 bg-white pb-2">
                <button 
                  type="button" 
                  onClick={() => {
                    setIsModalOpen(false);
                    setPhotoBase64(undefined);
                    setDocBase64(undefined);
                  }}
                  className="flex-1 px-4 py-2 rounded-xl border border-gray-200 font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors"
                >
                  {editingStudent ? "Update" : "Save"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function XIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
  );
}

