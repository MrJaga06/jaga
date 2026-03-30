import React from "react";
import { ClipboardList, LogIn, LogOut, Search, Filter, Calendar, Clock, User, Edit, Trash2, X } from "lucide-react";
import { AppData, Attendance } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";
import { format } from "date-fns";

interface AttendanceLogProps {
  data: AppData;
  updateData: (newData: AppData) => void;
}

export function AttendanceLog({ data, updateData }: AttendanceLogProps) {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [isEditModalOpen, setIsEditModalOpen] = React.useState(false);
  const [editingLog, setEditingLog] = React.useState<Attendance | null>(null);

  const filteredLogs = (data.attendance || [])
    .filter(log => {
      const student = (data.students || []).find(s => s.id === log.studentId);
      return student?.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
             student?.roomNumber.includes(searchTerm);
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const addLog = (type: "entry" | "exit") => {
    const studentId = prompt("Enter Student ID:");
    if (!studentId) return;

    const student = (data.students || []).find(s => s.id === studentId);
    if (!student) {
      alert("Student not found!");
      return;
    }

    const newLog: Attendance = {
      id: Math.random().toString(36).substr(2, 9),
      studentId,
      type,
      timestamp: new Date().toISOString(),
    };

    updateData({ ...data, attendance: [...(data.attendance || []), newLog] });
  };

  const handleEditSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingLog) return;

    const formData = new FormData(e.currentTarget);
    const type = formData.get("type") as Attendance["type"];
    const timestamp = formData.get("timestamp") as string;

    const newAttendance = (data.attendance || []).map(log => {
      if (log.id === editingLog.id) {
        return {
          ...log,
          type,
          timestamp: new Date(timestamp).toISOString(),
        };
      }
      return log;
    });

    updateData({ ...data, attendance: newAttendance });
    setIsEditModalOpen(false);
    setEditingLog(null);
  };

  const handleDeleteLog = (id: string) => {
    if (window.confirm("Are you sure you want to delete this log?")) {
      const newAttendance = (data.attendance || []).filter(log => log.id !== id);
      updateData({ ...data, attendance: newAttendance });
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Attendance & Entry Log</h2>
          <p className="text-gray-500">Record and monitor daily student entry and exit movements.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => addLog("entry")}
            className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 hover:bg-emerald-700 transition-colors shadow-sm"
          >
            <LogIn size={20} />
            Record Entry
          </button>
          <button 
            onClick={() => addLog("exit")}
            className="bg-rose-600 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 hover:bg-rose-700 transition-colors shadow-sm"
          >
            <LogOut size={20} />
            Record Exit
          </button>
        </div>
      </header>

      {/* Search */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="Search by student or room..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-400 text-xs uppercase tracking-wider border-b border-gray-100">
                <th className="px-6 py-4 font-medium">Student</th>
                <th className="px-6 py-4 font-medium">Movement</th>
                <th className="px-6 py-4 font-medium w-48">Date</th>
                <th className="px-6 py-4 font-medium">Time</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredLogs.map((log) => {
                const student = (data.students || []).find(s => s.id === log.studentId);
                const date = new Date(log.timestamp);
                return (
                  <tr key={log.id} className="text-sm hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
                          <User size={16} />
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">{student?.name || "Unknown"}</div>
                          <div className="text-xs text-gray-500">Room {student?.roomNumber}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider",
                        log.type === "entry" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                      )}>
                        {log.type === "entry" ? <LogIn size={14} /> : <LogOut size={14} />}
                        {log.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-gray-400" />
                        {format(date, "MMM dd, yyyy")}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-gray-400" />
                        {format(date, "hh:mm a")}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => {
                            setEditingLog(log);
                            setIsEditModalOpen(true);
                          }}
                          className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        >
                          <Edit size={16} />
                        </button>
                        <button 
                          onClick={() => handleDeleteLog(log.id)}
                          className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {/* Edit Modal */}
      <AnimatePresence>
        {isEditModalOpen && editingLog && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                <h3 className="text-xl font-bold text-gray-900">Edit Attendance Log</h3>
                <button onClick={() => setIsEditModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Student</label>
                  <div className="px-4 py-2 rounded-xl bg-gray-50 border border-gray-200 text-gray-600 text-sm">
                    {(data.students || []).find(s => s.id === editingLog.studentId)?.name}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Movement Type</label>
                  <select 
                    name="type" 
                    defaultValue={editingLog.type}
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="entry">Entry</option>
                    <option value="exit">Exit</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date & Time</label>
                  <input 
                    name="timestamp" 
                    type="datetime-local"
                    defaultValue={format(new Date(editingLog.timestamp), "yyyy-MM-dd'T'HH:mm")}
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div className="pt-4 flex gap-3">
                  <button 
                    type="button" 
                    onClick={() => setIsEditModalOpen(false)}
                    className="flex-1 px-4 py-2 rounded-xl border border-gray-200 font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 px-4 py-2 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors"
                  >
                    Update Log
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
