import React from "react";
import { CreditCard, CheckCircle2, Clock, AlertCircle, Search, Filter, Plus, Download, Edit, Trash2, ChevronDown, RefreshCw, QrCode, Smartphone, Settings, X, Share2, FileText, Eraser } from "lucide-react";
import { AppData, Fee, UPITransaction } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";
import SignatureCanvas from "react-signature-canvas";

interface FeesManagementProps {
  data: AppData;
  updateData: (newData: AppData) => void;
}

export function FeesManagement({ data, updateData }: FeesManagementProps) {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [filter, setFilter] = React.useState<"all" | "paid" | "pending" | "upi">("all");
  const [showFilters, setShowFilters] = React.useState(false);
  const [dateRange, setDateRange] = React.useState({ start: "", end: "" });

  const [isPaymentModalOpen, setIsPaymentModalOpen] = React.useState(false);
  const [isUPISyncModalOpen, setIsUPISyncModalOpen] = React.useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = React.useState(false);
  const [isUPISettingsModalOpen, setIsUPISettingsModalOpen] = React.useState(false);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = React.useState(false);
  const sigCanvas = React.useRef<SignatureCanvas>(null);
  const [isAddRecordModalOpen, setIsAddRecordModalOpen] = React.useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = React.useState(false);
  const [selectedFee, setSelectedFee] = React.useState<Fee | null>(null);
  const [upiPastedText, setUpiPastedText] = React.useState("");
  const [syncResults, setSyncResults] = React.useState<{ matched: number; unmatched: number; total: number } | null>(null);

  const handleUPISync = (e: React.FormEvent) => {
    e.preventDefault();
    if (!upiPastedText.trim()) return;

    // Basic PhonePe/UPI Transaction Parser
    // Matches: Amount (₹), UTR (12 digits), and attempts to find a name
    const transactions: Partial<UPITransaction>[] = [];
    const lines = upiPastedText.split('\n');
    
    let currentTx: Partial<UPITransaction> = {};
    
    lines.forEach((line, index) => {
      const amountMatch = line.match(/₹\s*([\d,]+(?:\.\d+)?)/);
      const utrMatch = line.match(/UTR:?\s*(\d{12})/i) || line.match(/\b\d{12}\b/);
      
      if (amountMatch) {
        // If we already have an amount and UTR, it means a new transaction block started
        if (currentTx.amount && currentTx.utr) {
          transactions.push({ ...currentTx, id: Math.random().toString(36).substr(2, 9), date: new Date().toISOString(), status: "unmatched" });
          currentTx = {};
        }
        currentTx.amount = parseFloat(amountMatch[1].replace(/,/g, ''));
      }
      
      if (utrMatch) {
        currentTx.utr = utrMatch[1] || utrMatch[0];
      }
      
      // Attempt to find name - usually on a line by itself or after "From"
      if (line.includes("From")) {
        currentTx.senderName = line.replace("From", "").replace(":", "").trim();
      } else if (line.length > 3 && !amountMatch && !utrMatch && !line.includes("Paid to") && !line.includes("Successful") && !line.includes("Transaction")) {
        // If we have an amount but no name yet, this line might be the name
        if (currentTx.amount && !currentTx.senderName) {
          currentTx.senderName = line.trim();
        }
      }

      // If it's the last line and we have a transaction, push it
      if (index === lines.length - 1 && currentTx.amount && currentTx.utr) {
        transactions.push({ ...currentTx, id: Math.random().toString(36).substr(2, 9), date: new Date().toISOString(), status: "unmatched" });
      }
    });

    if (transactions.length === 0) {
      alert("No valid transactions found. Please ensure the text contains amounts (₹) and UTR numbers.");
      return;
    }

    let matchedCount = 0;
    const newFees = [...(data.fees || [])];
    const newUpiTransactions = [...(data.upiTransactions || [])];

    transactions.forEach(tx => {
      // Avoid duplicates
      if (newUpiTransactions.find(t => t.utr === tx.utr)) return;

      // Try to match student
      const student = data.students.find(s => 
        tx.senderName?.toLowerCase().includes(s.name.toLowerCase()) || 
        s.name.toLowerCase().includes(tx.senderName?.toLowerCase() || "") ||
        (tx.senderPhone && s.phone.includes(tx.senderPhone))
      );

      if (student) {
        // Find current month's fee for this student
        const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
        const feeIndex = newFees.findIndex(f => f.studentId === student.id && f.month === currentMonth);
        
        if (feeIndex !== -1) {
          const fee = newFees[feeIndex];
          const newPaid = fee.paidAmount + (tx.amount || 0);
          const newBalance = fee.totalAmount - newPaid;
          
          newFees[feeIndex] = {
            ...fee,
            paidAmount: newPaid,
            balance: newBalance,
            status: newBalance <= 0 ? "paid" : "partial",
            paymentMode: "UPI"
          };
          
          tx.status = "matched";
          tx.matchedStudentId = student.id;
          matchedCount++;
        }
      }
      
      newUpiTransactions.push(tx as UPITransaction);
    });

    updateData({ ...data, fees: newFees, upiTransactions: newUpiTransactions });
    setSyncResults({ matched: matchedCount, unmatched: transactions.length - matchedCount, total: transactions.length });
    setUpiPastedText("");
  };

  const filteredFees = (data.fees || []).filter(f => {
    const student = (data.students || []).find(s => s.id === f.studentId);
    const matchesSearch = student?.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         student?.roomNumber.includes(searchTerm);
    const matchesFilter = filter === "all" || f.status === filter;
    
    const dueDate = new Date(f.dueDate);
    const matchesStartDate = !dateRange.start || dueDate >= new Date(dateRange.start);
    const matchesEndDate = !dateRange.end || dueDate <= new Date(dateRange.end);

    return matchesSearch && matchesFilter && matchesStartDate && matchesEndDate;
  });

  const handlePaymentSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedFee) return;

    const formData = new FormData(e.currentTarget);
    const paidAmount = parseFloat(formData.get("paidAmount") as string);
    const paymentMode = formData.get("paymentMode") as Fee["paymentMode"];

    const newPaidAmount = selectedFee.paidAmount + paidAmount;
    const newBalance = selectedFee.totalAmount - newPaidAmount;
    const newStatus: Fee["status"] = newBalance <= 0 ? "paid" : "partial";

    const newFees = (data.fees || []).map(f => {
      if (f.id === selectedFee.id) {
        return {
          ...f,
          paidAmount: newPaidAmount,
          balance: newBalance,
          status: newStatus,
          paymentMode
        };
      }
      return f;
    });

    updateData({ ...data, fees: newFees });
    setIsPaymentModalOpen(false);
    setSelectedFee(null);
  };

  const handleAddRecordSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const studentId = formData.get("studentId") as string;
    const student = (data.students || []).find(s => s.id === studentId);
    const room = (data.rooms || []).find(r => r.number === student?.roomNumber);
    const totalAmount = room?.type === "AC" ? 7000 : 5200;
    const paidAmount = parseFloat(formData.get("paidAmount") as string || "0");
    const paymentMode = formData.get("paymentMode") as any;
    const month = formData.get("month") as string;
    const dueDate = formData.get("dueDate") as string;

    const newFee: Fee = {
      id: Math.random().toString(36).substr(2, 9),
      studentId,
      totalAmount,
      paidAmount,
      balance: totalAmount - paidAmount,
      status: paidAmount >= totalAmount ? "paid" : (paidAmount > 0 ? "partial" : "pending"),
      paymentMode,
      month,
      dueDate
    };

    updateData({ ...data, fees: [...(data.fees || []), newFee] });
    setIsAddRecordModalOpen(false);
  };

  const handleEditSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedFee) return;

    const formData = new FormData(e.currentTarget);
    const totalAmount = parseFloat(formData.get("totalAmount") as string);
    const paidAmount = parseFloat(formData.get("paidAmount") as string);
    const paymentMode = formData.get("paymentMode") as Fee["paymentMode"];
    const month = formData.get("month") as string;
    const dueDate = formData.get("dueDate") as string;

    const balance = totalAmount - paidAmount;
    const status: Fee["status"] = balance <= 0 ? "paid" : (paidAmount > 0 ? "partial" : "pending");

    const newFees = (data.fees || []).map(f => {
      if (f.id === selectedFee.id) {
        return {
          ...f,
          totalAmount,
          paidAmount,
          balance,
          status,
          paymentMode,
          month,
          dueDate
        };
      }
      return f;
    });

    updateData({ ...data, fees: newFees });
    setIsEditModalOpen(false);
    setSelectedFee(null);
  };

  const handleDeleteFee = (id: string) => {
    if (window.confirm("Are you sure you want to delete this fee record?")) {
      const newFees = (data.fees || []).filter(f => f.id !== id);
      updateData({ ...data, fees: newFees });
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Fees Management</h2>
          <p className="text-gray-500">Track student payments, due dates, and pending balances.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setIsUPISyncModalOpen(true)}
            className="bg-emerald-50 text-emerald-700 px-4 py-2 rounded-xl font-medium flex items-center gap-2 border border-emerald-100 hover:bg-emerald-100 transition-colors shadow-sm"
          >
            <RefreshCw size={20} className="animate-spin-slow" />
            Sync PhonePe
          </button>
          <button className="bg-white text-gray-700 px-4 py-2 rounded-xl font-medium flex items-center gap-2 border border-gray-200 hover:bg-gray-50 transition-colors shadow-sm">
            <Download size={20} />
            Export Report
          </button>
          <button 
            onClick={() => setIsAddRecordModalOpen(true)}
            className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <Plus size={20} />
            Add Record
          </button>
        </div>
      </header>

      {/* Filters and Search */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-4">
        <div className="flex flex-col md:flex-row items-center gap-4">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="text" 
              placeholder="Search student or room..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-200 w-full md:w-auto">
            {(["all", "paid", "pending", "upi"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "flex-1 md:flex-none px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize",
                  filter === f ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-900"
                )}
              >
                {f === "upi" ? "UPI Sync" : f}
              </button>
            ))}
          </div>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              "p-2 rounded-xl border transition-all flex items-center gap-2 px-4 w-full md:w-auto justify-center",
              showFilters ? "bg-indigo-50 border-indigo-200 text-indigo-600" : "border-gray-200 text-gray-600 hover:bg-gray-50"
            )}
          >
            <Filter size={20} />
            <span className="text-sm font-medium">More Filters</span>
            <ChevronDown size={16} className={cn("transition-transform", showFilters && "rotate-180")} />
          </button>
        </div>

        {showFilters && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-50"
          >
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Due Date From</label>
              <input 
                type="date"
                className="w-full px-4 py-2 rounded-xl border border-gray-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                value={dateRange.start}
                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Due Date To</label>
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

      {/* Fees Table or UPI History */}
      {filter === "upi" ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center">
            <h3 className="font-bold text-gray-900">Recent UPI Transactions</h3>
            <p className="text-xs text-gray-500">History of synced PhonePe payments</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 text-gray-400 text-xs uppercase tracking-wider border-b border-gray-100">
                  <th className="px-6 py-4 font-medium">Sender / UTR</th>
                  <th className="px-6 py-4 font-medium">Amount</th>
                  <th className="px-6 py-4 font-medium">Date</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(data.upiTransactions || []).slice().reverse().map((tx) => {
                  const student = data.students.find(s => s.id === tx.matchedStudentId);
                  return (
                    <tr key={tx.id} className="text-sm hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{tx.senderName}</div>
                        <div className="text-[10px] text-gray-500 font-mono">UTR: {tx.utr}</div>
                      </td>
                      <td className="px-6 py-4 font-bold text-emerald-600">₹{tx.amount}</td>
                      <td className="px-6 py-4 text-gray-500">{new Date(tx.date).toLocaleDateString()}</td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                          tx.status === "matched" ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                        )}>
                          {tx.status === "matched" ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                          {tx.status}
                          {student && <span className="ml-1 text-gray-400">({student.name})</span>}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {tx.status === "unmatched" && (
                          <button 
                            onClick={() => {
                              const studentId = prompt("Enter Student ID or Name to match manually:");
                              if (!studentId) return;
                              
                              const matchedStudent = data.students.find(s => 
                                s.id === studentId || s.name.toLowerCase().includes(studentId.toLowerCase())
                              );
                              
                              if (matchedStudent) {
                                // Update transaction
                                const newUpi = (data.upiTransactions || []).map(t => 
                                  t.id === tx.id ? { ...t, status: "matched" as const, matchedStudentId: matchedStudent.id } : t
                                );
                                
                                // Update fee
                                const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
                                const newFees = (data.fees || []).map(f => {
                                  if (f.studentId === matchedStudent.id && f.month === currentMonth) {
                                    const newPaid = f.paidAmount + tx.amount;
                                    const newBalance = f.totalAmount - newPaid;
                                    return {
                                      ...f,
                                      paidAmount: newPaid,
                                      balance: newBalance,
                                      status: newBalance <= 0 ? "paid" as const : "partial" as const,
                                      paymentMode: "UPI" as const
                                    };
                                  }
                                  return f;
                                });
                                
                                updateData({ ...data, upiTransactions: newUpi, fees: newFees });
                              } else {
                                alert("Student not found!");
                              }
                            }}
                            className="text-indigo-600 hover:text-indigo-700 font-bold text-xs bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            Match Manually
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-gray-400 text-xs uppercase tracking-wider border-b border-gray-100">
                <th className="px-6 py-4 font-medium">Student</th>
                <th className="px-6 py-4 font-medium w-56">Month & Due Date</th>
                <th className="px-6 py-4 font-medium">Room Type</th>
                <th className="px-6 py-4 font-medium">Total</th>
                <th className="px-6 py-4 font-medium">Paid</th>
                <th className="px-6 py-4 font-medium">Balance</th>
                <th className="px-6 py-4 font-medium">Mode</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredFees.map((fee) => {
                const student = data.students.find(s => s.id === fee.studentId);
                return (
                  <motion.tr 
                    key={fee.id} 
                    layout
                    className="text-sm hover:bg-gray-50/50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{student?.name || "Unknown"}</div>
                      <div className="text-xs text-gray-500">Room: {student?.roomNumber}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{fee.month}</div>
                      <div className="flex flex-col gap-1">
                        <div className="text-[10px] text-gray-500">Due: {fee.dueDate}</div>
                        {fee.status !== "paid" && (() => {
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          const tomorrow = new Date(today);
                          tomorrow.setDate(tomorrow.getDate() + 1);
                          const due = new Date(fee.dueDate);
                          due.setHours(0, 0, 0, 0);

                          if (due.getTime() === today.getTime()) {
                            return (
                              <span className="inline-flex items-center gap-1 text-[11px] font-black text-amber-700 bg-amber-100 px-2 py-1 rounded-lg border border-amber-200 animate-pulse shadow-sm">
                                <AlertCircle size={12} />
                                PAY TODAY
                              </span>
                            );
                          } else if (due.getTime() === tomorrow.getTime()) {
                            return (
                              <span className="inline-flex items-center gap-1 text-[11px] font-black text-blue-700 bg-blue-100 px-2 py-1 rounded-lg border border-blue-200 shadow-sm">
                                <Clock size={12} />
                                PAY TOMORROW
                              </span>
                            );
                          }
                          return null;
                        })()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                        {data.rooms.find(r => r.number === student?.roomNumber)?.type || "N/A"}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-900">₹{(fee.totalAmount || 0).toLocaleString()}</td>
                    <td className="px-6 py-4 text-emerald-600 font-bold">₹{(fee.paidAmount || 0).toLocaleString()}</td>
                    <td className="px-6 py-4 text-rose-600 font-bold">₹{(fee.balance || 0).toLocaleString()}</td>
                    <td className="px-6 py-4 text-gray-500">{fee.paymentMode || "-"}</td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider",
                        fee.status === "paid" ? "bg-emerald-50 text-emerald-600" : 
                        fee.status === "partial" ? "bg-blue-50 text-blue-600" : "bg-amber-50 text-amber-600"
                      )}>
                        {fee.status === "paid" ? <CheckCircle2 size={14} /> : <Clock size={14} />}
                        {fee.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => {
                            setSelectedFee(fee);
                            setIsQRModalOpen(true);
                          }}
                          className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          title="Generate UPI QR"
                        >
                          <QrCode size={16} />
                        </button>
                        <button 
                          onClick={() => {
                            setSelectedFee(fee);
                            setIsReceiptModalOpen(true);
                          }}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Generate Receipt"
                        >
                          <FileText size={16} />
                        </button>
                        <button 
                          onClick={() => {
                            setSelectedFee(fee);
                            setIsPaymentModalOpen(true);
                          }}
                          className="text-indigo-600 hover:text-indigo-700 font-bold text-xs bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          Record Payment
                        </button>
                        <button 
                          onClick={() => {
                            setSelectedFee(fee);
                            setIsEditModalOpen(true);
                          }}
                          className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="Edit Record"
                        >
                          <Edit size={16} />
                        </button>
                        <button 
                          onClick={() => handleDeleteFee(fee.id)}
                          className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete Record"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}
      {/* UPI Sync Modal */}
      {isUPISyncModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden"
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-emerald-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
                  <Smartphone size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">PhonePe Automation</h3>
                  <p className="text-xs text-emerald-700">Paste transaction history to auto-update fees</p>
                </div>
              </div>
              <button onClick={() => { setIsUPISyncModalOpen(false); setSyncResults(null); }} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {!syncResults ? (
                <form onSubmit={handleUPISync} className="space-y-4">
                  <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl text-sm text-amber-800 flex gap-3">
                    <AlertCircle size={20} className="shrink-0" />
                    <div>
                      <p className="font-bold">How to use:</p>
                      <ol className="list-decimal ml-4 mt-1 space-y-1">
                        <li>Open PhonePe History on your phone or web.</li>
                        <li>Copy the transaction details (Select all text).</li>
                        <li>Paste it here. The app will match students by name and UTR.</li>
                      </ol>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Paste Transaction History Here</label>
                    <textarea 
                      className="w-full h-48 px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-emerald-500 outline-none font-mono text-xs"
                      placeholder="Example:&#10;Paid to: Sri Amman Sai Ladies Hostel&#10;₹5,200&#10;From: John Doe&#10;UTR: 123456789012&#10;..."
                      value={upiPastedText}
                      onChange={(e) => setUpiPastedText(e.target.value)}
                    />
                  </div>
                  
                  <button 
                    type="submit"
                    className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-lg flex items-center justify-center gap-2"
                  >
                    <RefreshCw size={20} />
                    Process & Match Payments
                  </button>
                </form>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-emerald-50 p-4 rounded-2xl text-center border border-emerald-100">
                      <div className="text-2xl font-black text-emerald-600">{syncResults.matched}</div>
                      <div className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Matched</div>
                    </div>
                    <div className="bg-rose-50 p-4 rounded-2xl text-center border border-rose-100">
                      <div className="text-2xl font-black text-rose-600">{syncResults.unmatched}</div>
                      <div className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">Unmatched</div>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-2xl text-center border border-gray-100">
                      <div className="text-2xl font-black text-gray-600">{syncResults.total}</div>
                      <div className="text-[10px] font-bold text-gray-700 uppercase tracking-wider">Total Found</div>
                    </div>
                  </div>
                  
                  <div className="bg-gray-50 rounded-xl p-4 max-h-60 overflow-y-auto border border-gray-100">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Recent Sync Log</h4>
                    <div className="space-y-2">
                      {data.upiTransactions?.slice(-5).reverse().map(tx => (
                        <div key={tx.id} className="flex items-center justify-between bg-white p-3 rounded-lg border border-gray-100 shadow-sm">
                          <div>
                            <div className="font-bold text-gray-900">₹{tx.amount} - {tx.senderName}</div>
                            <div className="text-[10px] text-gray-500">UTR: {tx.utr}</div>
                          </div>
                          <span className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                            tx.status === "matched" ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                          )}>
                            {tx.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button 
                    onClick={() => { setIsUPISyncModalOpen(false); setSyncResults(null); }}
                    className="w-full bg-gray-900 text-white py-3 rounded-xl font-bold hover:bg-black transition-colors"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* QR Code Modal */}
      {isQRModalOpen && selectedFee && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden"
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-indigo-50">
              <div className="flex items-center gap-2">
                <QrCode size={20} className="text-indigo-600" />
                <h3 className="text-xl font-bold text-gray-900">Student UPI QR</h3>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setIsUPISettingsModalOpen(true)}
                  className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-colors"
                  title="UPI Settings"
                >
                  <Settings size={20} />
                </button>
                <button onClick={() => setIsQRModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={24} />
                </button>
              </div>
            </div>
            <div className="p-8 flex flex-col items-center text-center space-y-6">
              <div className="bg-white p-4 rounded-3xl shadow-lg border border-gray-100 relative group">
                {/* Generate UPI QR URL: upi://pay?pa=VPA&pn=NAME&am=AMOUNT&tn=NOTE */}
                {(() => {
                  const student = data.students.find(s => s.id === selectedFee.studentId);
                  const upiId = data.upiId || "hostelhub@upi";
                  const hostelName = data.hostelName || "Sri Amman Sai Ladies Hostel";
                  const upiUrl = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(hostelName)}&am=${selectedFee.balance}&tn=Fee_${student?.name}_${selectedFee.month.replace(' ', '_')}`;
                  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiUrl)}`;
                  
                  return (
                    <>
                      <img src={qrUrl} alt="UPI QR" className="w-48 h-48" id="upi-qr-image" />
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 rounded-3xl">
                        <p className="text-xs font-bold text-indigo-600">Scan to Pay</p>
                      </div>
                    </>
                  );
                })()}
              </div>
              <div>
                <h4 className="text-lg font-bold text-gray-900">
                  {data.students.find(s => s.id === selectedFee.studentId)?.name}
                </h4>
                <p className="text-sm text-gray-500">Amount Due: <span className="font-bold text-rose-600">₹{selectedFee.balance}</span></p>
                <p className="text-[10px] text-gray-400 mt-2 max-w-[200px] mx-auto">
                  Scan this QR to pay directly. The note includes student name for auto-sync.
                </p>
              </div>
              
              <div className="w-full grid grid-cols-2 gap-3">
                <button 
                  onClick={() => {
                    const student = data.students.find(s => s.id === selectedFee.studentId);
                    const upiId = data.upiId || "hostelhub@upi";
                    const hostelName = data.hostelName || "Sri Amman Sai Ladies Hostel";
                    const upiUrl = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(hostelName)}&am=${selectedFee.balance}&tn=Fee_${student?.name}_${selectedFee.month.replace(' ', '_')}`;
                    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=1000x1000&data=${encodeURIComponent(upiUrl)}`;
                    
                    const link = document.createElement('a');
                    link.href = qrUrl;
                    link.download = `QR_${student?.name}_${selectedFee.month}.png`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="bg-gray-100 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-200 transition-colors flex items-center justify-center gap-2 text-sm"
                >
                  <Download size={18} />
                  Save
                </button>
                <button 
                  onClick={() => {
                    const student = data.students.find(s => s.id === selectedFee.studentId);
                    const upiId = data.upiId || "hostelhub@upi";
                    const hostelName = data.hostelName || "Sri Amman Sai Ladies Hostel";
                    const upiUrl = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(hostelName)}&am=${selectedFee.balance}&tn=Fee_${student?.name}_${selectedFee.month.replace(' ', '_')}`;
                    
                    if (navigator.share) {
                      navigator.share({
                        title: `Payment for ${student?.name}`,
                        text: `Please pay ₹${selectedFee.balance} for ${selectedFee.month} fees.`,
                        url: upiUrl
                      }).catch(console.error);
                    } else {
                      navigator.clipboard.writeText(upiUrl);
                      alert("UPI Link copied to clipboard!");
                    }
                  }}
                  className="bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 text-sm"
                >
                  <Share2 size={18} />
                  Share
                </button>
              </div>
              
              <button 
                onClick={() => window.print()}
                className="w-full border border-gray-200 text-gray-600 py-2 rounded-lg text-xs font-medium hover:bg-gray-50 transition-colors"
              >
                Print Receipt with QR
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* UPI Settings Modal */}
      {isUPISettingsModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden"
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-900">UPI Settings</h3>
              <button onClick={() => setIsUPISettingsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                
                // Capture signature if drawn
                let signatureData = data.signature;
                if (sigCanvas.current && !sigCanvas.current.isEmpty()) {
                  signatureData = sigCanvas.current.toDataURL("image/png");
                } else if (sigCanvas.current && sigCanvas.current.isEmpty() && !data.signature) {
                  signatureData = "";
                }

                updateData({
                  ...data,
                  upiId: formData.get("upiId") as string,
                  hostelName: formData.get("hostelName") as string,
                  signature: signatureData
                });
                setIsUPISettingsModalOpen(false);
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hostel UPI ID (VPA)</label>
                <input 
                  name="upiId" 
                  defaultValue={data.upiId || ""}
                  placeholder="e.g. hostel@upi"
                  required 
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
                <p className="text-[10px] text-gray-400 mt-1">This is where you will receive payments.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Display Name</label>
                <input 
                  name="hostelName" 
                  defaultValue={data.hostelName || ""}
                  placeholder="e.g. Sri Amman Sai Ladies Hostel"
                  required 
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex justify-between">
                  E-Signature
                  <button 
                    type="button" 
                    onClick={() => sigCanvas.current?.clear()}
                    className="text-rose-500 hover:text-rose-600 flex items-center gap-1 text-[10px]"
                  >
                    <Eraser size={12} /> Clear
                  </button>
                </label>
                <div className="border border-gray-200 rounded-xl overflow-hidden bg-gray-50">
                  <SignatureCanvas 
                    ref={sigCanvas}
                    penColor="black"
                    canvasProps={{
                      className: "w-full h-32 cursor-crosshair"
                    }}
                  />
                </div>
                {data.signature && (
                  <div className="mt-2">
                    <p className="text-[10px] text-gray-400 mb-1">Current Signature:</p>
                    <img src={data.signature} alt="Current Signature" className="h-10 object-contain border border-gray-100 rounded bg-white p-1" />
                  </div>
                )}
              </div>

              <button 
                type="submit"
                onClick={() => {
                  // The form submit will handle the rest, but we need to ensure the signature is captured if drawn
                }}
                className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors"
              >
                Save Settings
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* Receipt Modal */}
      {isReceiptModalOpen && selectedFee && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 print:p-0 print:bg-white">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden print:shadow-none print:rounded-none print:max-w-none"
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-indigo-50 print:hidden">
              <h3 className="text-xl font-bold text-gray-900">Payment Receipt</h3>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => window.print()}
                  className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-indigo-700 transition-colors flex items-center gap-2 text-sm"
                >
                  <Download size={18} /> Print
                </button>
                <button onClick={() => setIsReceiptModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={24} />
                </button>
              </div>
            </div>
            
            <div className="p-10 space-y-8 print:p-8">
              {/* Receipt Header */}
              <div className="flex justify-between items-start border-b-2 border-indigo-600 pb-6">
                <div>
                  <h1 className="text-3xl font-black text-indigo-600 uppercase tracking-tighter">{data.hostelName || "Sri Amman Sai Ladies Hostel"}</h1>
                  <p className="text-sm text-gray-500 mt-1">Official Payment Receipt</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400 uppercase font-bold">Receipt No.</p>
                  <p className="text-lg font-mono font-bold text-gray-900">#{selectedFee.id.slice(0, 8).toUpperCase()}</p>
                </div>
              </div>

              {/* Receipt Body */}
              <div className="grid grid-cols-2 gap-12">
                <div className="space-y-4">
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase font-bold">Received From</p>
                    <p className="text-lg font-bold text-gray-900">{data.students.find(s => s.id === selectedFee.studentId)?.name}</p>
                    <p className="text-sm text-gray-500">Room: {data.students.find(s => s.id === selectedFee.studentId)?.roomNumber}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase font-bold">Payment For</p>
                    <p className="text-sm font-medium text-gray-700">{selectedFee.month} Hostel Fees</p>
                  </div>
                </div>
                <div className="space-y-4 text-right">
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase font-bold">Date</p>
                    <p className="text-sm font-medium text-gray-900">{new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase font-bold">Payment Mode</p>
                    <p className="text-sm font-medium text-gray-900">{selectedFee.paymentMode || "N/A"}</p>
                  </div>
                </div>
              </div>

              {/* Amount Table */}
              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-[10px] font-bold text-gray-500 uppercase">Description</th>
                      <th className="px-6 py-3 text-[10px] font-bold text-gray-500 uppercase text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    <tr>
                      <td className="px-6 py-4 text-sm text-gray-700">Hostel Fee for {selectedFee.month}</td>
                      <td className="px-6 py-4 text-sm font-bold text-gray-900 text-right">₹{selectedFee.totalAmount.toLocaleString()}</td>
                    </tr>
                    <tr className="bg-indigo-50/30">
                      <td className="px-6 py-4 text-sm font-bold text-indigo-600">Total Paid</td>
                      <td className="px-6 py-4 text-lg font-black text-indigo-600 text-right">₹{selectedFee.paidAmount.toLocaleString()}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Footer & Signature */}
              <div className="flex justify-between items-end pt-8">
                <div className="max-w-[300px]">
                  <p className="text-[10px] text-gray-400 italic">This is a computer-generated receipt and does not require a physical stamp if e-signed.</p>
                </div>
                <div className="text-center">
                  {data.signature ? (
                    <div className="mb-2">
                      <img src={data.signature} alt="E-Signature" className="h-16 mx-auto object-contain" />
                    </div>
                  ) : (
                    <div className="h-16 mb-2 flex items-center justify-center text-gray-300 italic text-xs border-b border-dashed border-gray-300 w-40">
                      Signature Required
                    </div>
                  )}
                  <p className="text-xs font-bold text-gray-900 uppercase border-t border-gray-900 pt-1 w-40 mx-auto">Authorized Signatory</p>
                  <p className="text-[10px] text-gray-500 mt-1">{data.hostelName}</p>
                </div>
              </div>
            </div>
            
            <div className="p-6 bg-gray-50 text-center text-[10px] text-gray-400 print:hidden">
              Tip: You can set your e-signature in the UPI Settings modal.
            </div>
          </motion.div>
        </div>
      )}
      {isAddRecordModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-900">Add Fee Record</h3>
              <button onClick={() => setIsAddRecordModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleAddRecordSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Student</label>
                <select 
                  name="studentId" 
                  required 
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="">Select Student</option>
                  {(data.students || []).map(s => (
                    <option key={s.id} value={s.id}>{s.name} (Room {s.roomNumber})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Month</label>
                  <input 
                    name="month" 
                    placeholder="e.g. April 2026"
                    defaultValue={new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                  <input 
                    name="dueDate" 
                    type="date"
                    defaultValue={new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0]}
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Paid Amount</label>
                  <input 
                    name="paidAmount" 
                    type="number"
                    placeholder="₹0"
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Payment Mode</label>
                  <select 
                    name="paymentMode" 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsAddRecordModalOpen(false)}
                  className="flex-1 px-4 py-2 rounded-xl border border-gray-200 font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors"
                >
                  Add Record
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Edit Record Modal */}
      {isEditModalOpen && selectedFee && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-900">Edit Fee Record</h3>
              <button onClick={() => { setIsEditModalOpen(false); setSelectedFee(null); }} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Student</label>
                <div className="px-4 py-2 rounded-xl bg-gray-50 border border-gray-200 text-gray-600 text-sm">
                  {data.students.find(s => s.id === selectedFee.studentId)?.name} (Room {data.students.find(s => s.id === selectedFee.studentId)?.roomNumber})
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Month</label>
                  <input 
                    name="month" 
                    defaultValue={selectedFee.month}
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                  <input 
                    name="dueDate" 
                    type="date"
                    defaultValue={selectedFee.dueDate}
                    required 
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Total Amount</label>
                  <input 
                    name="totalAmount" 
                    type="number"
                    defaultValue={selectedFee.totalAmount}
                    required
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Paid Amount</label>
                  <input 
                    name="paidAmount" 
                    type="number"
                    defaultValue={selectedFee.paidAmount}
                    required
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Mode</label>
                <select 
                  name="paymentMode" 
                  defaultValue={selectedFee.paymentMode}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button" 
                  onClick={() => { setIsEditModalOpen(false); setSelectedFee(null); }}
                  className="flex-1 px-4 py-2 rounded-xl border border-gray-200 font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors"
                >
                  Update Record
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Payment Modal */}
      {isPaymentModalOpen && selectedFee && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-900">Record Payment</h3>
              <button onClick={() => setIsPaymentModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handlePaymentSubmit} className="p-6 space-y-4">
              <div className="bg-indigo-50 p-4 rounded-xl space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Total Amount:</span>
                  <span className="font-bold text-gray-900">₹{(selectedFee.totalAmount || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Already Paid:</span>
                  <span className="font-bold text-emerald-600">₹{(selectedFee.paidAmount || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm border-t border-indigo-100 pt-2">
                  <span className="text-gray-600 font-bold">Current Balance:</span>
                  <span className="font-bold text-rose-600">₹{(selectedFee.balance || 0).toLocaleString()}</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount to Pay</label>
                <input 
                  name="paidAmount" 
                  type="number"
                  max={selectedFee.balance}
                  required 
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="Enter amount"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Mode</label>
                <select 
                  name="paymentMode" 
                  required 
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="flex-1 px-4 py-2 rounded-xl border border-gray-200 font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors"
                >
                  Confirm Payment
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}

