import React from "react";
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Plus, 
  Search, 
  Filter, 
  Calendar,
  ShoppingBag,
  User,
  ArrowRight,
  Edit,
  Trash2,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { AppData, Expense, Drawing } from "../types";

interface FinanceManagementProps {
  data: AppData;
  updateData: (newData: AppData) => void;
}

export function FinanceManagement({ data, updateData }: FinanceManagementProps) {
  const [activeTab, setActiveTab] = React.useState<"summary" | "expenses" | "drawings" | "ledger">("summary");
  const [isAddingExpense, setIsAddingExpense] = React.useState(false);
  const [isAddingDrawing, setIsAddingDrawing] = React.useState(false);
  const [isEditingExpense, setIsEditingExpense] = React.useState(false);
  const [isEditingDrawing, setIsEditingDrawing] = React.useState(false);
  const [editingExpense, setEditingExpense] = React.useState<Expense | null>(null);
  const [editingDrawing, setEditingDrawing] = React.useState<Drawing | null>(null);
  const [searchTerm, setSearchTerm] = React.useState("");

  // Calculate Totals
  const totalRevenue = (data.fees || []).reduce((sum, fee) => sum + (fee.paidAmount || 0), 0);
  const totalExpenses = (data.expenses || []).reduce((sum, exp) => sum + exp.amount, 0);
  const totalDrawings = (data.drawings || []).reduce((sum, draw) => sum + draw.amount, 0);
  const netProfit = totalRevenue - totalExpenses;

  // Group data for ledger
  const ledgerData = React.useMemo(() => {
    const dailyMap: Record<string, { income: number; expense: number; items: any[] }> = {};
    
    // Process Fees (Income)
    (data.fees || []).forEach(fee => {
      const date = fee.dueDate; // Using due date as the transaction date for simplicity
      if (!dailyMap[date]) dailyMap[date] = { income: 0, expense: 0, items: [] };
      dailyMap[date].income += fee.paidAmount || 0;
      dailyMap[date].items.push({ ...fee, type: 'income' });
    });

    // Process Expenses
    (data.expenses || []).forEach(exp => {
      const date = exp.date;
      if (!dailyMap[date]) dailyMap[date] = { income: 0, expense: 0, items: [] };
      dailyMap[date].expense += exp.amount;
      dailyMap[date].items.push({ ...exp, type: 'expense' });
    });

    return Object.entries(dailyMap)
      .sort((a, b) => new Date(b[0]).getTime() - new Date(a[0]).getTime())
      .map(([date, values]) => ({ date, ...values }));
  }, [data.fees, data.expenses]);

  const handleAddExpense = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newExpense: Expense = {
      id: Math.random().toString(36).substr(2, 9),
      title: formData.get("title") as string,
      amount: Number(formData.get("amount")),
      category: formData.get("category") as Expense["category"],
      date: formData.get("date") as string,
      description: formData.get("description") as string,
    };

    updateData({
      ...data,
      expenses: [newExpense, ...(data.expenses || [])],
    });
    setIsAddingExpense(false);
  };

  const handleAddDrawing = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newDrawing: Drawing = {
      id: Math.random().toString(36).substr(2, 9),
      title: formData.get("title") as string,
      amount: Number(formData.get("amount")),
      date: formData.get("date") as string,
      description: formData.get("description") as string,
    };

    updateData({
      ...data,
      drawings: [newDrawing, ...(data.drawings || [])],
    });
    setIsAddingDrawing(false);
  };

  const handleEditExpenseSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingExpense) return;
    const formData = new FormData(e.currentTarget);
    const updatedExpense: Expense = {
      ...editingExpense,
      title: formData.get("title") as string,
      amount: Number(formData.get("amount")),
      category: formData.get("category") as Expense["category"],
      date: formData.get("date") as string,
      description: formData.get("description") as string,
    };

    updateData({
      ...data,
      expenses: (data.expenses || []).map(exp => exp.id === editingExpense.id ? updatedExpense : exp),
    });
    setIsEditingExpense(false);
    setEditingExpense(null);
  };

  const handleEditDrawingSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingDrawing) return;
    const formData = new FormData(e.currentTarget);
    const updatedDrawing: Drawing = {
      ...editingDrawing,
      title: formData.get("title") as string,
      amount: Number(formData.get("amount")),
      date: formData.get("date") as string,
      description: formData.get("description") as string,
    };

    updateData({
      ...data,
      drawings: (data.drawings || []).map(draw => draw.id === editingDrawing.id ? updatedDrawing : draw),
    });
    setIsEditingDrawing(false);
    setEditingDrawing(null);
  };

  const handleDeleteExpense = (id: string) => {
    if (window.confirm("Are you sure you want to delete this expense?")) {
      updateData({
        ...data,
        expenses: (data.expenses || []).filter(exp => exp.id !== id),
      });
    }
  };

  const handleDeleteDrawing = (id: string) => {
    if (window.confirm("Are you sure you want to delete this drawing?")) {
      updateData({
        ...data,
        drawings: (data.drawings || []).filter(draw => draw.id !== id),
      });
    }
  };

  const filteredExpenses = (data.expenses || []).filter(exp => 
    exp.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    exp.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredDrawings = (data.drawings || []).filter(draw => 
    draw.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Finance Management</h2>
          <p className="text-gray-500">Track business revenue, expenses, and personal drawings.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setIsAddingExpense(true)}
            className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <Plus size={20} />
            Record Expense
          </button>
          <button 
            onClick={() => setIsAddingDrawing(true)}
            className="flex items-center gap-2 bg-rose-600 text-white px-4 py-2 rounded-xl hover:bg-rose-700 transition-colors shadow-sm"
          >
            <Plus size={20} />
            Record Drawing
          </button>
        </div>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-start">
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
              <TrendingUp size={24} />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-gray-500 text-sm font-medium">Total Revenue</h3>
            <p className="text-2xl font-bold text-gray-900 mt-1">₹{totalRevenue.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-start">
            <div className="p-3 rounded-xl bg-rose-50 text-rose-600">
              <TrendingDown size={24} />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-gray-500 text-sm font-medium">Total Expenses</h3>
            <p className="text-2xl font-bold text-gray-900 mt-1">₹{totalExpenses.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-start">
            <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
              <User size={24} />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-gray-500 text-sm font-medium">Personal Drawings</h3>
            <p className="text-2xl font-bold text-gray-900 mt-1">₹{totalDrawings.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-start">
            <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
              <Wallet size={24} />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-gray-500 text-sm font-medium">Net Profit</h3>
            <p className={cn(
              "text-2xl font-bold mt-1",
              netProfit >= 0 ? "text-emerald-600" : "text-rose-600"
            )}>
              ₹{netProfit.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-100 pb-4">
        {[
          { id: "summary", label: "Financial Summary", icon: Wallet },
          { id: "ledger", label: "Monthly Ledger", icon: Calendar },
          { id: "expenses", label: "Expense Logs", icon: TrendingDown },
          { id: "drawings", label: "Personal Drawings", icon: ShoppingBag },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
              activeTab === tab.id
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-100 scale-105"
                : "bg-white text-gray-500 hover:bg-gray-50 border border-gray-100"
            }`}
          >
            <tab.icon size={18} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="min-h-[400px]">
        {activeTab === "summary" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Revenue Breakdown */}
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2 font-display">
                <TrendingUp size={24} className="text-emerald-500" />
                Revenue Breakdown
              </h3>
              <div className="space-y-6">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-sm text-gray-500 font-medium uppercase tracking-wider">Total Income</p>
                    <p className="text-4xl font-display font-bold text-gray-900 mt-1">₹{totalRevenue.toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-emerald-600 font-bold bg-emerald-50 px-2 py-1 rounded-lg inline-block">
                      +12% vs last month
                    </p>
                  </div>
                </div>
                <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 w-[75%] rounded-full"></div>
                </div>
              </div>
            </div>

            {/* Expense Breakdown */}
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2 font-display">
                <TrendingDown size={24} className="text-rose-500" />
                Expense Breakdown
              </h3>
              <div className="space-y-6">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-sm text-gray-500 font-medium uppercase tracking-wider">Total Outflow</p>
                    <p className="text-4xl font-display font-bold text-gray-900 mt-1">₹{totalExpenses.toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-rose-600 font-bold bg-rose-50 px-2 py-1 rounded-lg inline-block">
                      -5% vs last month
                    </p>
                  </div>
                </div>
                <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-rose-500 w-[45%] rounded-full"></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "ledger" && (
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
              <h3 className="text-lg font-bold text-gray-900 font-display">Daily Transaction Ledger</h3>
              <div className="flex gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                  Income
                </span>
                <span className="flex items-center gap-1.5 text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1.5 rounded-full">
                  <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></div>
                  Expense
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white">
                    <th className="px-8 py-5 text-[11px] font-bold text-gray-400 uppercase tracking-[0.1em] border-b border-gray-100 w-48">Date</th>
                    <th className="px-8 py-5 text-[11px] font-bold text-gray-400 uppercase tracking-[0.1em] border-b border-gray-100">Transactions</th>
                    <th className="px-8 py-5 text-[11px] font-bold text-gray-400 uppercase tracking-[0.1em] border-b border-gray-100 text-right">Receivables (In)</th>
                    <th className="px-8 py-5 text-[11px] font-bold text-gray-400 uppercase tracking-[0.1em] border-b border-gray-100 text-right">Expenses (Out)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {ledgerData.map((day) => (
                    <tr key={day.date} className="hover:bg-gray-50/50 transition-colors group">
                      <td className="px-8 py-8 align-top">
                        <div className="flex flex-col">
                          <span className="text-3xl font-display font-bold text-gray-900 leading-none">
                            {new Date(day.date).getDate()}
                          </span>
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">
                            {new Date(day.date).toLocaleString('default', { month: 'short', weekday: 'short' })}
                          </span>
                        </div>
                      </td>
                      <td className="px-8 py-8">
                        <div className="space-y-3">
                          {day.items.map((item, idx) => (
                            <div key={idx} className="flex items-center gap-3">
                              <div className={`w-1.5 h-1.5 rounded-full ${item.type === 'income' ? 'bg-emerald-400' : 'bg-rose-400'}`}></div>
                              <div>
                                <p className="text-sm font-semibold text-gray-800">
                                  {item.type === 'income' 
                                    ? `Fee: ${(data.students || []).find(s => s.id === item.studentId)?.name || 'Student'}` 
                                    : item.title}
                                </p>
                                <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">
                                  {item.type === 'income' ? item.paymentMode : item.category}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-8 py-8 text-right align-top">
                        {day.income > 0 && (
                          <div className="inline-block px-4 py-2 rounded-2xl bg-emerald-50 border border-emerald-100">
                            <span className="text-2xl font-display font-bold text-emerald-600">
                              +₹{day.income.toLocaleString()}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-8 py-8 text-right align-top">
                        {day.expense > 0 && (
                          <div className="inline-block px-4 py-2 rounded-2xl bg-rose-50 border border-rose-100">
                            <span className="text-2xl font-display font-bold text-rose-600">
                              -₹{day.expense.toLocaleString()}
                            </span>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {ledgerData.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-8 py-20 text-center">
                        <div className="flex flex-col items-center gap-3 opacity-30">
                          <Calendar size={48} />
                          <p className="text-lg font-display font-bold">No transactions recorded yet</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(activeTab === "expenses" || activeTab === "drawings") && (
          <div className="p-6">
            {activeTab === "expenses" && (
              <div className="mb-8 p-6 bg-indigo-50/50 rounded-2xl border border-indigo-100/50">
                <h4 className="text-sm font-bold text-indigo-900 mb-4 uppercase tracking-wider flex items-center gap-2">
                  <Plus size={16} />
                  Quick Add Expense
                </h4>
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    const formData = new FormData(e.currentTarget);
                    const amount = Number(formData.get("quick-amount"));
                    const title = formData.get("quick-title") as string;
                    if (amount && title) {
                      const newExpense: Expense = {
                        id: Math.random().toString(36).substr(2, 9),
                        title,
                        amount,
                        category: "Other",
                        date: new Date().toISOString().split('T')[0],
                        description: "Quick added via dashboard",
                      };
                      updateData({
                        ...data,
                        expenses: [newExpense, ...(data.expenses || [])],
                      });
                      e.currentTarget.reset();
                    }
                  }}
                  className="flex flex-wrap gap-4"
                >
                  <input
                    name="quick-title"
                    required
                    placeholder="Expense Title (e.g. Milk)"
                    className="flex-1 min-w-[200px] px-4 py-2.5 rounded-xl border border-indigo-100 focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm"
                  />
                  <input
                    name="quick-amount"
                    type="number"
                    required
                    placeholder="Amount (₹)"
                    className="w-32 px-4 py-2.5 rounded-xl border border-indigo-100 focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm"
                  />
                  <button
                    type="submit"
                    className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100 flex items-center gap-2"
                  >
                    <Plus size={20} />
                    Add
                  </button>
                </form>
              </div>
            )}

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder={`Search ${activeTab}...`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
              <div className="flex gap-2">
                <button className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-600">
                  <Filter size={18} />
                  Filter
                </button>
                <button className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-600">
                  <Calendar size={18} />
                  Date Range
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50 border-y border-gray-100">
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider w-48">Date</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Title</th>
                    {activeTab === "expenses" && (
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</th>
                    )}
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Amount</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Description</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(activeTab === "expenses" ? filteredExpenses : filteredDrawings).map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-600">{item.date}</td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{item.title}</td>
                      {activeTab === "expenses" && 'category' in item && (
                        <td className="px-6 py-4">
                          <span className="px-2 py-1 rounded-full bg-indigo-50 text-indigo-600 text-xs font-medium">
                            {(item as any).category}
                          </span>
                        </td>
                      )}
                      <td className="px-6 py-4 text-sm font-bold text-gray-900">₹{item.amount.toLocaleString()}</td>
                      <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{item.description || "-"}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => {
                              if (activeTab === "expenses") {
                                setEditingExpense(item as Expense);
                                setIsEditingExpense(true);
                              } else {
                                setEditingDrawing(item as Drawing);
                                setIsEditingDrawing(true);
                              }
                            }}
                            className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          >
                            <Edit size={16} />
                          </button>
                          <button 
                            onClick={() => {
                              if (activeTab === "expenses") {
                                handleDeleteExpense(item.id);
                              } else {
                                handleDeleteDrawing(item.id);
                              }
                            }}
                            className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {(activeTab === "expenses" ? filteredExpenses : filteredDrawings).length === 0 && (
                    <tr>
                      <td colSpan={activeTab === "expenses" ? 6 : 5} className="px-6 py-12 text-center text-gray-500">
                        No {activeTab} records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Record Expense Modal */}
      <AnimatePresence>
        {isAddingExpense && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl"
            >
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Record New Expense</h3>
              <form onSubmit={handleAddExpense} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expense Title</label>
                  <input
                    name="title"
                    required
                    placeholder="e.g. Vegetables for 30 days"
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
                    <input
                      name="amount"
                      type="number"
                      required
                      className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                    <select
                      name="category"
                      required
                      className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    >
                      <option value="Groceries">Groceries</option>
                      <option value="Utilities">Utilities</option>
                      <option value="Rent">Rent</option>
                      <option value="Staff Salary">Staff Salary</option>
                      <option value="Supplies">Supplies</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <input
                    name="date"
                    type="date"
                    required
                    defaultValue={new Date().toISOString().split('T')[0]}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
                  <textarea
                    name="description"
                    rows={3}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  ></textarea>
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsAddingExpense(false)}
                    className="flex-1 px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors"
                  >
                    Save Expense
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Record Drawing Modal */}
      <AnimatePresence>
        {isAddingDrawing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl"
            >
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Record Personal Drawing</h3>
              <p className="text-sm text-gray-500 mb-6">Record money withdrawn from the business for personal use.</p>
              <form onSubmit={handleAddDrawing} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Purpose</label>
                  <input
                    name="title"
                    required
                    placeholder="e.g. Personal Grocery"
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rose-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
                  <input
                    name="amount"
                    type="number"
                    required
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rose-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <input
                    name="date"
                    type="date"
                    required
                    defaultValue={new Date().toISOString().split('T')[0]}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rose-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
                  <textarea
                    name="description"
                    rows={3}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rose-500 focus:outline-none"
                  ></textarea>
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsAddingDrawing(false)}
                    className="flex-1 px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-rose-600 text-white rounded-xl hover:bg-rose-700 transition-colors"
                  >
                    Save Drawing
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Edit Expense Modal */}
      <AnimatePresence>
        {isEditingExpense && editingExpense && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900">Edit Expense</h3>
                <button onClick={() => setIsEditingExpense(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleEditExpenseSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expense Title</label>
                  <input
                    name="title"
                    defaultValue={editingExpense.title}
                    required
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
                    <input
                      name="amount"
                      type="number"
                      defaultValue={editingExpense.amount}
                      required
                      className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                    <select
                      name="category"
                      defaultValue={editingExpense.category}
                      required
                      className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    >
                      <option value="Groceries">Groceries</option>
                      <option value="Utilities">Utilities</option>
                      <option value="Rent">Rent</option>
                      <option value="Staff Salary">Staff Salary</option>
                      <option value="Supplies">Supplies</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <input
                    name="date"
                    type="date"
                    defaultValue={editingExpense.date}
                    required
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
                  <textarea
                    name="description"
                    defaultValue={editingExpense.description}
                    rows={3}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  ></textarea>
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsEditingExpense(false)}
                    className="flex-1 px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors"
                  >
                    Update Expense
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Drawing Modal */}
      <AnimatePresence>
        {isEditingDrawing && editingDrawing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900">Edit Personal Drawing</h3>
                <button onClick={() => setIsEditingDrawing(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleEditDrawingSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Purpose</label>
                  <input
                    name="title"
                    defaultValue={editingDrawing.title}
                    required
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rose-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
                  <input
                    name="amount"
                    type="number"
                    defaultValue={editingDrawing.amount}
                    required
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rose-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                  <input
                    name="date"
                    type="date"
                    defaultValue={editingDrawing.date}
                    required
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rose-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
                  <textarea
                    name="description"
                    defaultValue={editingDrawing.description}
                    rows={3}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-rose-500 focus:outline-none"
                  ></textarea>
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsEditingDrawing(false)}
                    className="flex-1 px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-rose-600 text-white rounded-xl hover:bg-rose-700 transition-colors"
                  >
                    Update Drawing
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

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
