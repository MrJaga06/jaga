import React from "react";
import { 
  Users, 
  DoorOpen, 
  DoorClosed, 
  CreditCard, 
  Bell,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  MessageSquare
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie
} from "recharts";
import { AppData } from "../types";
import { motion } from "motion/react";

interface DashboardProps {
  data: AppData;
}

export function Dashboard({ data }: DashboardProps) {
  const totalStudents = (data.students || []).length;
  const totalRooms = (data.rooms || []).length;
  const occupiedRooms = (data.rooms || []).filter(r => r.status === "occupied").length;
  const vacantRooms = (data.rooms || []).filter(r => r.status === "vacant").length;
  const acRooms = (data.rooms || []).filter(r => r.type === "AC").length;
  const nonAcRooms = (data.rooms || []).filter(r => r.type === "Non-AC").length;
  const pendingFees = (data.fees || []).filter(f => f.status === "pending" || f.status === "partial").length;

  // Financial Calculations
  const totalRevenue = (data.fees || []).reduce((sum, fee) => sum + (fee.paidAmount || 0), 0);
  const totalExpenses = (data.expenses || []).reduce((sum, exp) => sum + exp.amount, 0);
  const netProfit = totalRevenue - totalExpenses;

  // Notifications Logic
  const today = new Date();
  const threeDaysFromNow = new Date();
  threeDaysFromNow.setDate(today.getDate() + 3);

  const dueSoonFees = (data.fees || []).filter(f => {
    if (f.status === "paid") return false;
    const dueDate = new Date(f.dueDate);
    return dueDate >= today && dueDate <= threeDaysFromNow;
  });

  const recentComplaints = (data.complaints || []).filter(c => {
    if (c.status !== "pending") return false;
    const complaintDate = new Date(c.date);
    const diffTime = Math.abs(today.getTime() - complaintDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 2; // Last 2 days
  });

  const notifications = [
    ...dueSoonFees.map(f => ({
      id: `fee-${f.id}`,
      type: "fee",
      title: "Fee Due Soon",
      message: `Fee for ${(data.students || []).find(s => s.id === f.studentId)?.name || 'Student'} is due on ${f.dueDate}`,
      icon: CreditCard,
      color: "text-amber-600",
      bgColor: "bg-amber-50"
    })),
    ...recentComplaints.map(c => ({
      id: `complaint-${c.id}`,
      type: "complaint",
      title: "New Complaint",
      message: `${(data.students || []).find(s => s.id === c.studentId)?.name || 'Student'}: ${c.title}`,
      icon: MessageSquare,
      color: "text-rose-600",
      bgColor: "bg-rose-50"
    }))
  ];

  const roomData = [
    { name: "Occupied", value: occupiedRooms, color: "#4f46e5" },
    { name: "Vacant", value: vacantRooms, color: "#10b981" },
    { name: "Maintenance", value: (data.rooms || []).filter(r => r.status === "maintenance").length, color: "#f59e0b" },
  ];

  const feeData = [
    { name: "Paid", value: (data.fees || []).filter(f => f.status === "paid").length },
    { name: "Partial", value: (data.fees || []).filter(f => f.status === "partial").length },
    { name: "Pending", value: (data.fees || []).filter(f => f.status === "pending").length },
  ];

  const roomTypeData = [
    { name: "AC", value: acRooms, color: "#0ea5e9" },
    { name: "Non-AC", value: nonAcRooms, color: "#94a3b8" },
  ];

  const stats = [
    { label: "Total Students", value: totalStudents, icon: Users, color: "bg-blue-500", trend: "+2 this month", trendUp: true },
    { label: "Occupied Rooms", value: occupiedRooms, icon: DoorClosed, color: "bg-indigo-500", trend: "85% capacity", trendUp: true },
    { label: "Pending Fees", value: pendingFees, icon: CreditCard, color: "bg-amber-500", trend: "-5% from last month", trendUp: false },
    { label: "Net Profit", value: `₹${netProfit.toLocaleString()}`, icon: TrendingUp, color: "bg-emerald-500", trend: "This month", trendUp: true },
  ];

  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-3xl font-bold text-gray-900">Dashboard Overview</h2>
        <p className="text-gray-500">Welcome back, Admin. Here's what's happening today.</p>
      </header>

      {/* Notifications Section */}
      {notifications.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3"
        >
          <div className="flex items-center gap-2 text-gray-900 font-semibold">
            <AlertTriangle size={20} className="text-amber-500" />
            <h3>Important Alerts</h3>
            <span className="bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded-full">
              {notifications.length}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {notifications.map((notif) => (
              <div 
                key={notif.id}
                className={cn(
                  "flex items-start gap-4 p-4 rounded-2xl border border-transparent shadow-sm",
                  notif.bgColor
                )}
              >
                <div className={cn("p-2 rounded-xl bg-white shadow-sm", notif.color)}>
                  <notif.icon size={18} />
                </div>
                <div>
                  <h4 className={cn("text-sm font-bold", notif.color)}>{notif.title}</h4>
                  <p className="text-xs text-gray-600 mt-1 line-clamp-2">{notif.message}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100"
          >
            <div className="flex justify-between items-start">
              <div className={cn("p-3 rounded-xl text-white", stat.color)}>
                <stat.icon size={24} />
              </div>
              <div className={cn(
                "flex items-center text-xs font-medium px-2 py-1 rounded-full",
                stat.trendUp ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
              )}>
                {stat.trendUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                {stat.trend}
              </div>
            </div>
            <div className="mt-4">
              <h3 className="text-gray-500 text-sm font-medium">{stat.label}</h3>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Room Occupancy Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Room Occupancy Status</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={roomData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                <Tooltip 
                  cursor={{ fill: '#f9fafb' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {roomData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Room Type Breakdown */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
            <DoorOpen size={20} className="text-sky-600" />
            Room Types
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={roomTypeData}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  animationDuration={1000}
                >
                  {roomTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 space-y-3">
            {roomTypeData.map((item) => (
              <div key={item.name} className="flex items-center justify-between p-2 rounded-xl bg-gray-50 border border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-xs font-bold text-gray-600 uppercase tracking-widest">{item.name}</span>
                </div>
                <span className="text-sm font-bold text-gray-900">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Announcements */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Bell size={20} className="text-indigo-600" />
              Announcements
            </h3>
            <button className="text-indigo-600 text-sm font-medium hover:underline">View All</button>
          </div>
          <div className="space-y-4 flex-1 overflow-y-auto max-h-80 pr-2">
            {(data.announcements || []).map((announcement) => (
              <div key={announcement.id} className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                <h4 className="font-semibold text-gray-900 text-sm">{announcement.title}</h4>
                <p className="text-xs text-gray-500 mt-1 line-clamp-2">{announcement.content}</p>
                <p className="text-[10px] text-gray-400 mt-2 font-medium uppercase">{announcement.date}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity / Complaints */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Pending Complaints</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-gray-400 text-xs uppercase tracking-wider border-b border-gray-100">
                  <th className="pb-4 font-medium">Student</th>
                  <th className="pb-4 font-medium">Issue</th>
                  <th className="pb-4 font-medium">Date</th>
                  <th className="pb-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
              {(data.complaints || []).filter(c => c.status === "pending").map((complaint) => {
                const student = (data.students || []).find(s => s.id === complaint.studentId);
                return (
                  <tr key={complaint.id} className="text-sm">
                    <td className="py-4">
                      <div className="font-medium text-gray-900">{student?.name || "Unknown"}</div>
                      <div className="text-xs text-gray-500">Room {student?.roomNumber}</div>
                    </td>
                    <td className="py-4 text-gray-600">{complaint.title}</td>
                    <td className="py-4 text-gray-500">{complaint.date}</td>
                    <td className="py-4">
                      <span className="px-2 py-1 rounded-full bg-amber-50 text-amber-600 text-xs font-medium">
                        Pending
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Recent Expenses</h3>
          <div className="space-y-4">
            {(data.expenses || []).slice(0, 5).map((expense) => (
              <div key={expense.id} className="flex items-center justify-between p-4 rounded-xl bg-gray-50 border border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-rose-100 text-rose-600">
                    <TrendingDown size={18} />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{expense.title}</p>
                    <p className="text-xs text-gray-500">{expense.date}</p>
                  </div>
                </div>
                <p className="font-bold text-rose-600">-₹{expense.amount.toLocaleString()}</p>
              </div>
            ))}
            {(data.expenses || []).length === 0 && (
              <p className="text-center text-gray-500 py-8">No expenses recorded yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper function for cn
function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
