import React from "react";
import { MessageSquareWarning, CheckCircle2, Clock, AlertCircle, Plus, Search, Filter, X, Edit, Trash2 } from "lucide-react";
import { AppData, Complaint } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";

interface ComplaintsSystemProps {
  data: AppData;
  updateData: (newData: AppData) => void;
}

export function ComplaintsSystem({ data, updateData }: ComplaintsSystemProps) {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = React.useState(false);
  const [editingComplaint, setEditingComplaint] = React.useState<Complaint | null>(null);

  const filteredComplaints = (data.complaints || []).filter(c => {
    const student = (data.students || []).find(s => s.id === c.studentId);
    return c.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
           student?.name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newComplaint: Complaint = {
      id: Math.random().toString(36).substr(2, 9),
      studentId: formData.get("studentId") as string,
      title: formData.get("title") as string,
      description: formData.get("description") as string,
      status: "pending",
      date: new Date().toISOString().split('T')[0],
    };

    updateData({ ...data, complaints: [...(data.complaints || []), newComplaint] });
    setIsModalOpen(false);
  };

  const handleEditSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingComplaint) return;

    const formData = new FormData(e.currentTarget);
    const newComplaints = (data.complaints || []).map(c => {
      if (c.id === editingComplaint.id) {
        return {
          ...c,
          title: formData.get("title") as string,
          description: formData.get("description") as string,
          studentId: formData.get("studentId") as string,
        };
      }
      return c;
    });

    updateData({ ...data, complaints: newComplaints });
    setIsEditModalOpen(false);
    setEditingComplaint(null);
  };

  const handleDeleteComplaint = (id: string) => {
    if (window.confirm("Are you sure you want to delete this complaint?")) {
      const newComplaints = (data.complaints || []).filter(c => c.id !== id);
      updateData({ ...data, complaints: newComplaints });
    }
  };

  const updateStatus = (id: string, status: Complaint["status"]) => {
    const newComplaints = (data.complaints || []).map(c => c.id === id ? { ...c, status } : c);
    updateData({ ...data, complaints: newComplaints });
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Complaints System</h2>
          <p className="text-gray-500">Track and resolve student issues and maintenance requests.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 hover:bg-indigo-700 transition-colors shadow-sm"
        >
          <Plus size={20} />
          New Complaint
        </button>
      </header>

      {/* Search */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="Search by issue or student name..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Complaints List */}
      <div className="space-y-4">
        <AnimatePresence>
          {filteredComplaints.map((complaint) => {
            const student = (data.students || []).find(s => s.id === complaint.studentId);
            return (
              <motion.div
                key={complaint.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className={cn(
                        "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                        complaint.status === "pending" ? "bg-amber-50 text-amber-600" : 
                        complaint.status === "resolved" ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-blue-600"
                      )}>
                        {complaint.status}
                      </span>
                      <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">{complaint.date}</span>
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">{complaint.title}</h3>
                    <p className="text-gray-600 mt-2 text-sm leading-relaxed">{complaint.description}</p>
                    <div className="mt-4 flex items-center gap-2 text-xs text-gray-500 font-medium">
                      <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-[10px] font-bold">
                        {student?.name.charAt(0)}
                      </div>
                      Submitted by <span className="text-gray-900">{student?.name}</span> (Room {student?.roomNumber})
                    </div>
                  </div>
                  <div className="flex md:flex-col gap-2">
                    <div className="flex gap-2">
                      <button 
                        onClick={() => {
                          setEditingComplaint(complaint);
                          setIsEditModalOpen(true);
                        }}
                        className="p-2 rounded-xl bg-gray-50 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                        title="Edit"
                      >
                        <Edit size={16} />
                      </button>
                      <button 
                        onClick={() => handleDeleteComplaint(complaint.id)}
                        className="p-2 rounded-xl bg-gray-50 text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <button 
                      onClick={() => updateStatus(complaint.id, "resolved")}
                      className="flex-1 md:flex-none px-4 py-2 rounded-xl bg-emerald-50 text-emerald-600 text-sm font-bold hover:bg-emerald-100 transition-colors flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 size={16} />
                      Resolve
                    </button>
                    <button 
                      onClick={() => updateStatus(complaint.id, "in-progress")}
                      className="flex-1 md:flex-none px-4 py-2 rounded-xl bg-blue-50 text-blue-600 text-sm font-bold hover:bg-blue-100 transition-colors flex items-center justify-center gap-2"
                    >
                      <Clock size={16} />
                      In Progress
                    </button>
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
              <h3 className="text-xl font-bold text-gray-900">Submit New Complaint</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select Student</label>
                <select 
                  name="studentId" 
                  required 
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                >
                  <option value="">Choose a student...</option>
                  {(data.students || []).map(s => (
                    <option key={s.id} value={s.id}>{s.name} (Room {s.roomNumber})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Issue Title</label>
                <input 
                  name="title" 
                  placeholder="e.g. Broken Light"
                  required 
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Detailed Description</label>
                <textarea 
                  name="description" 
                  rows={4}
                  placeholder="Describe the issue in detail..."
                  required 
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                />
              </div>
              <div className="pt-4 flex gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2 rounded-xl border border-gray-200 font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors"
                >
                  Submit
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
      {/* Edit Modal */}
      {isEditModalOpen && editingComplaint && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-900">Edit Complaint</h3>
              <button onClick={() => setIsEditModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select Student</label>
                <select 
                  name="studentId" 
                  defaultValue={editingComplaint.studentId}
                  required 
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                >
                  {(data.students || []).map(s => (
                    <option key={s.id} value={s.id}>{s.name} (Room {s.roomNumber})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Issue Title</label>
                <input 
                  name="title" 
                  defaultValue={editingComplaint.title}
                  required 
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Detailed Description</label>
                <textarea 
                  name="description" 
                  defaultValue={editingComplaint.description}
                  rows={4}
                  required 
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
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
                  Update
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
