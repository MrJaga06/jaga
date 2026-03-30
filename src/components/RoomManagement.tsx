import React from "react";
import { DoorOpen, Users, Settings, AlertCircle, CheckCircle2, Plus, X, Info, Coffee } from "lucide-react";
import { AppData, Room } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";

interface RoomManagementProps {
  data: AppData;
  updateData: (newData: AppData) => void;
}

export function RoomManagement({ data, updateData }: RoomManagementProps) {
  const [filter, setFilter] = React.useState<"all" | "occupied" | "vacant" | "maintenance">("all");
  const [editingRoom, setEditingRoom] = React.useState<Room | null>(null);
  const [isAddingRoom, setIsAddingRoom] = React.useState(false);

  const filteredRooms = (data.rooms || []).filter(r => filter === "all" || r.status === filter);

  const toggleStatus = (roomNumber: string) => {
    const newRooms = (data.rooms || []).map(r => {
      if (r.number === roomNumber) {
        const nextStatus: Record<string, Room["status"]> = {
          "vacant": "occupied",
          "occupied": "maintenance",
          "maintenance": "vacant"
        };
        return { ...r, status: nextStatus[r.status] };
      }
      return r;
    });
    updateData({ ...data, rooms: newRooms });
  };

  const handleEditSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newNumber = formData.get("number") as string;
    const oldNumber = editingRoom!.number;

    const updatedRoom: Room = {
      ...editingRoom!,
      number: newNumber,
      type: formData.get("type") as "AC" | "Non-AC",
      capacity: parseInt(formData.get("capacity") as string),
      amenities: (formData.get("amenities") as string).split(",").map(a => a.trim()).filter(Boolean),
      currentOccupants: (data.students || []).filter(s => s.roomNumber === oldNumber).length,
    };

    // Update rooms list
    let newRooms = (data.rooms || []).map(r => r.number === oldNumber ? updatedRoom : r);
    
    // Update students if room number changed
    let newStudents = data.students || [];
    if (newNumber !== oldNumber) {
      newStudents = newStudents.map(s => s.roomNumber === oldNumber ? { ...s, roomNumber: newNumber } : s);
      // Recalculate currentOccupants for the updated room if number changed
      updatedRoom.currentOccupants = newStudents.filter(s => s.roomNumber === newNumber).length;
    }

    updateData({ ...data, rooms: newRooms, students: newStudents });
    setEditingRoom(null);
  };

  const handleAddRoom = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const roomNumber = formData.get("number") as string;

    if ((data.rooms || []).some(r => r.number === roomNumber)) {
      alert("Room number already exists!");
      return;
    }

    const newRoom: Room = {
      number: roomNumber,
      type: formData.get("type") as "AC" | "Non-AC",
      capacity: parseInt(formData.get("capacity") as string),
      status: "vacant",
      amenities: (formData.get("amenities") as string).split(",").map(a => a.trim()).filter(Boolean),
      currentOccupants: 0,
    };

    updateData({ ...data, rooms: [...(data.rooms || []), newRoom] });
    setIsAddingRoom(false);
  };

  const deleteRoom = (roomNumber: string) => {
    const occupants = (data.students || []).filter(s => s.roomNumber === roomNumber);
    if (occupants.length > 0) {
      alert("Cannot delete room with active occupants. Please reassign students first.");
      return;
    }

    if (window.confirm(`Are you sure you want to delete Room ${roomNumber}?`)) {
      const newRooms = (data.rooms || []).filter(r => r.number !== roomNumber);
      updateData({ ...data, rooms: newRooms });
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Room Management</h2>
          <p className="text-gray-500">Monitor room availability, maintenance, and occupancy.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-white p-1 rounded-xl border border-gray-200 shadow-sm">
            {(["all", "occupied", "vacant", "maintenance"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize",
                  filter === f ? "bg-indigo-600 text-white shadow-sm" : "text-gray-500 hover:text-gray-900"
                )}
              >
                {f}
              </button>
            ))}
          </div>
          <button 
            onClick={() => setIsAddingRoom(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100"
          >
            <Plus size={18} />
            Add Room
          </button>
        </div>
      </header>

      <div className="flex flex-wrap gap-6 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 rounded-md bg-sky-500 shadow-sm shadow-sky-100" />
          <span className="text-xs font-bold text-gray-600 uppercase tracking-widest">AC Rooms</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 rounded-md bg-slate-400 shadow-sm shadow-slate-100" />
          <span className="text-xs font-bold text-gray-600 uppercase tracking-widest">Non-AC Rooms</span>
        </div>
        <div className="h-4 w-px bg-gray-200 mx-2 hidden sm:block" />
        <div className="flex items-center gap-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-indigo-500" />
            Occupied
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            Vacant
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-amber-500" />
            Maintenance
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredRooms.map((room) => {
          const occupants = (data.students || []).filter(s => s.roomNumber === room.number);
          
          return (
            <motion.div
              key={room.number}
              layout
              className={cn(
                "rounded-2xl shadow-sm border overflow-hidden flex flex-col transition-all hover:shadow-md border-t-4",
                room.type === "AC" 
                  ? "bg-sky-50/30 border-sky-100 border-t-sky-500" 
                  : "bg-white border-gray-100 border-t-slate-400"
              )}
            >
              <div className={cn(
                "p-4 flex justify-between items-center",
                room.status === "occupied" ? "bg-indigo-50/80" : 
                room.status === "vacant" ? "bg-emerald-50/80" : "bg-amber-50/80"
              )}>
                <div className="flex items-center gap-2">
                  <DoorOpen className={cn(
                    room.status === "occupied" ? "text-indigo-600" : 
                    room.status === "vacant" ? "text-emerald-600" : "text-amber-600"
                  )} size={20} />
                  <span className="font-bold text-gray-900">Room {room.number}</span>
                </div>
                <button 
                  onClick={() => setEditingRoom(room)}
                  className="p-1.5 hover:bg-white/50 rounded-lg transition-colors text-gray-500"
                >
                  <Settings size={16} />
                </button>
              </div>

              <div className="p-6 flex-1 space-y-4">
                <div className="flex justify-between items-center">
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider",
                        room.type === "AC" ? "bg-sky-100 text-sky-700" : "bg-slate-100 text-slate-700"
                      )}>
                        {room.type}
                      </span>
                      <span className={cn(
                        "text-[10px] font-bold px-1.5 py-0.5 rounded",
                        room.type === "AC" ? "text-sky-600 bg-sky-50" : "text-slate-600 bg-slate-50"
                      )}>
                        ₹{room.type === "AC" ? "7,000" : "5,200"}
                      </span>
                    </div>
                    <span className="text-[10px] text-gray-500 uppercase tracking-wider">{room.capacity}-bed capacity</span>
                  </div>
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                    room.status === "occupied" ? "bg-indigo-100 text-indigo-700" : 
                    room.status === "vacant" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                  )}>
                    {room.status}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Occupancy</span>
                    <span className="font-medium text-gray-900">{occupants.length} / {room.capacity}</span>
                  </div>
                  <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className={cn(
                        "h-full transition-all duration-500",
                        room.status === "occupied" ? "bg-indigo-500" : "bg-emerald-500"
                      )}
                      style={{ width: `${(occupants.length / room.capacity) * 100}%` }}
                    />
                  </div>
                </div>

                {room.amenities && room.amenities.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {room.amenities.map((amenity, idx) => (
                      <span key={idx} className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded flex items-center gap-1">
                        <Coffee size={10} />
                        {amenity}
                      </span>
                    ))}
                  </div>
                )}

                {occupants.length > 0 && (
                  <div className="pt-4 border-t border-gray-50">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Current Occupants</p>
                    <div className="space-y-2">
                      {occupants.map(s => (
                        <div key={s.id} className="flex items-center gap-2 text-sm text-gray-700">
                          <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-bold">
                            {s.name.charAt(0)}
                          </div>
                          {s.name}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 bg-gray-50 border-t border-gray-100 mt-auto flex gap-2">
                <button 
                  onClick={() => toggleStatus(room.number)}
                  className="flex-1 py-2 text-xs font-medium text-gray-600 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-gray-200"
                >
                  Change Status
                </button>
                <button 
                  onClick={() => deleteRoom(room.number)}
                  className="flex-1 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-100"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {editingRoom && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                <h3 className="text-xl font-bold text-gray-900">Edit Room {editingRoom.number}</h3>
                <button onClick={() => setEditingRoom(null)} className="text-gray-400 hover:text-gray-600">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Room Number / Name</label>
                  <input 
                    name="number" 
                    type="text"
                    defaultValue={editingRoom.number} 
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Room Type</label>
                  <select 
                    name="type" 
                    defaultValue={editingRoom.type} 
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="AC">AC (₹7,000)</option>
                    <option value="Non-AC">Non-AC (₹5,200)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Capacity (Beds)</label>
                  <input 
                    name="capacity" 
                    type="number"
                    defaultValue={editingRoom.capacity} 
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amenities (comma separated)</label>
                  <textarea 
                    name="amenities" 
                    defaultValue={editingRoom.amenities?.join(", ")} 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                    rows={3}
                    placeholder="e.g. AC, Attached Bathroom, TV"
                  />
                </div>
                <div className="pt-4 flex gap-3">
                  <button 
                    type="button" 
                    onClick={() => setEditingRoom(null)}
                    className="flex-1 px-4 py-2 rounded-xl border border-gray-200 font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 px-4 py-2 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      {/* Add Modal */}
      <AnimatePresence>
        {isAddingRoom && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                <h3 className="text-xl font-bold text-gray-900">Add New Room</h3>
                <button onClick={() => setIsAddingRoom(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleAddRoom} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Room Number / Name</label>
                  <input 
                    name="number" 
                    type="text"
                    placeholder="e.g. 101, A-1"
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Room Type</label>
                  <select 
                    name="type" 
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="AC">AC (₹7,000)</option>
                    <option value="Non-AC">Non-AC (₹5,200)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Capacity (Beds)</label>
                  <input 
                    name="capacity" 
                    type="number"
                    defaultValue={4} 
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amenities (comma separated)</label>
                  <textarea 
                    name="amenities" 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                    rows={3}
                    placeholder="e.g. AC, Attached Bathroom, TV"
                  />
                </div>
                <div className="pt-4 flex gap-3">
                  <button 
                    type="button" 
                    onClick={() => setIsAddingRoom(false)}
                    className="flex-1 px-4 py-2 rounded-xl border border-gray-200 font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 px-4 py-2 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors"
                  >
                    Create Room
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

