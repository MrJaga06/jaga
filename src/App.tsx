import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Sidebar } from "./components/Sidebar";
import { Dashboard } from "./components/Dashboard";
import { StudentManagement } from "./components/StudentManagement";
import { RoomManagement } from "./components/RoomManagement";
import { FeesManagement } from "./components/FeesManagement";
import { ComplaintsSystem } from "./components/ComplaintsSystem";
import { AttendanceLog } from "./components/AttendanceLog";
import { FinanceManagement } from "./components/FinanceManagement";
import { AppData, Student, Room, Fee, Complaint, Attendance, Announcement, Expense, Drawing } from "./types";
import { auth, db, signOut, handleFirestoreError, OperationType } from "./firebase";
import { collection, onSnapshot, doc, setDoc, deleteDoc, writeBatch } from "firebase/firestore";
import { LogIn, LogOut, User as UserIcon, Lock } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const INITIAL_DATA: AppData = {
  students: [],
  rooms: [],
  fees: [],
  complaints: [],
  attendance: [],
  announcements: [],
  expenses: [],
  drawings: [],
  upiTransactions: [],
  upiId: "",
  hostelName: "Sri Amman Sai Ladies Hostel",
  signature: "",
};

export default function App() {
  const [user, setUser] = React.useState<{ uid: string; displayName: string; photoURL: string | null } | null>(null);
  const [authReady, setAuthReady] = React.useState(false);
  const [data, setData] = React.useState<AppData>(INITIAL_DATA);
  const [loading, setLoading] = React.useState(true);
  const [loginError, setLoginError] = React.useState("");

  // Auth Listener
  React.useEffect(() => {
    const savedUser = localStorage.getItem("hostel_manager_user");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setAuthReady(true);
    setLoading(false);
  }, []);

  // Firestore Sync
  React.useEffect(() => {
    if (!user) return;

    setLoading(true);
    const collections = [
      "students", "rooms", "fees", "complaints", "attendance", "announcements", "expenses", "drawings", "upiTransactions"
    ];

    const unsubscribes = collections.map((colName) => {
      const colRef = collection(db, `users/${user.uid}/${colName}`);
      return onSnapshot(colRef, (snapshot) => {
        const items = snapshot.docs.map(doc => doc.data() as any);
        setData(prev => ({ ...prev, [colName]: items }));
        setLoading(false);
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/${colName}`);
      });
    });

    // Sync user settings
    const userDocRef = doc(db, "users", user.uid);
    const userUnsubscribe = onSnapshot(userDocRef, (snapshot) => {
      if (snapshot.exists()) {
        const userData = snapshot.data();
        setData(prev => ({
          ...prev,
          upiId: userData.upiId || prev.upiId,
          hostelName: userData.hostelName || prev.hostelName,
          signature: userData.signature || prev.signature
        }));
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    });

    return () => {
      unsubscribes.forEach(unsub => unsub());
      userUnsubscribe();
    };
  }, [user]);

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const username = formData.get("username") as string;
    const password = formData.get("password") as string;

    if (username === "prasanth" && password === "052812") {
      const mockUser = {
        uid: "prasanth_uid",
        displayName: "Prasanth",
        photoURL: null
      };
      setUser(mockUser);
      localStorage.setItem("hostel_manager_user", JSON.stringify(mockUser));
      setLoginError("");
    } else {
      setLoginError("Invalid username or password");
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("hostel_manager_user");
    setData(INITIAL_DATA);
  };

  const updateData = async (newData: AppData) => {
    if (!user) return;

    // Determine which collection changed by comparing with current data
    const collections: (keyof AppData)[] = [
      "students", "rooms", "fees", "complaints", "attendance", "announcements", "expenses", "drawings", "upiTransactions"
    ];

    for (const colName of collections) {
      const oldList = data[colName] as any[];
      const newList = newData[colName] as any[];

      if (JSON.stringify(oldList) !== JSON.stringify(newList)) {
        // Find what changed
        // For simplicity in this migration, we'll just sync the whole collection
        // In a real app, we'd only update the specific document
        const batch = writeBatch(db);
        
        // This is a bit heavy, but ensures consistency for now
        // A better way would be to have granular update functions in components
        
        // Delete removed items
        const removed = oldList.filter(oldItem => !newList.find(newItem => (newItem.id || newItem.number) === (oldItem.id || oldItem.number)));
        removed.forEach(item => {
          const id = item.id || item.number;
          batch.delete(doc(db, `users/${user.uid}/${colName}`, id));
        });

        // Add/Update items
        newList.forEach(item => {
          const id = item.id || item.number;
          batch.set(doc(db, `users/${user.uid}/${colName}`, id), item);
        });

        try {
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/${colName}`);
        }
      }
    }

    // Sync user settings (upiId, hostelName, signature)
    if (data.upiId !== newData.upiId || data.hostelName !== newData.hostelName || data.signature !== newData.signature) {
      try {
        await setDoc(doc(db, "users", user.uid), {
          upiId: newData.upiId,
          hostelName: newData.hostelName,
          signature: newData.signature
        }, { merge: true });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
      }
    }
  };

  if (!authReady) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center space-y-6 border border-gray-100"
        >
          <div className="w-20 h-20 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto">
            <Lock className="text-indigo-600 w-10 h-10" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Sri Amman Sai Ladies Hostel</h1>
            <p className="text-gray-500 mt-2">Enter your credentials to access the management dashboard.</p>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-4 text-left">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
              <input 
                name="username"
                type="text"
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="Enter username"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input 
                name="password"
                type="password"
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="Enter password"
              />
            </div>
            {loginError && (
              <p className="text-rose-600 text-sm font-medium text-center">{loginError}</p>
            )}
            <button 
              type="submit"
              className="w-full flex items-center justify-center gap-3 bg-indigo-600 text-white py-4 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 mt-2"
            >
              <LogIn size={20} />
              Login
            </button>
          </form>
          <p className="text-xs text-gray-400">Secure access for authorized personnel only.</p>
        </motion.div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          <p className="text-gray-500 font-medium">Loading your data...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50 flex">
        <Sidebar onLogout={handleLogout} user={user} />
        <main className="flex-1 lg:ml-64 p-4 lg:p-8">
          <div className="max-w-7xl mx-auto">
            <Routes>
              <Route path="/" element={<Dashboard data={data} />} />
              <Route path="/students" element={<StudentManagement data={data} updateData={updateData} />} />
              <Route path="/rooms" element={<RoomManagement data={data} updateData={updateData} />} />
              <Route path="/fees" element={<FeesManagement data={data} updateData={updateData} />} />
              <Route path="/complaints" element={<ComplaintsSystem data={data} updateData={updateData} />} />
              <Route path="/attendance" element={<AttendanceLog data={data} updateData={updateData} />} />
              <Route path="/finance" element={<FinanceManagement data={data} updateData={updateData} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </Router>
  );
}
