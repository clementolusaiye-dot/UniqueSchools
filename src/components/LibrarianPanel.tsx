import React, { useState } from 'react';
import { AppState, formatNaira, formatDateNigerian } from '../data/store';
import { LibraryBook, LibraryBorrowing, User } from '../types';
import { Book, Plus, BookOpen, AlertCircle, CheckCircle, Bell, MessageSquare, Key, User as UserIcon, LogOut, Mail, Phone, Calendar, ShieldAlert, X } from 'lucide-react';
import ChatSystem from './ChatSystem';

interface LibrarianPanelProps {
  state: AppState;
  updateState: (newState: AppState) => void;
  onSwitchRole: (role: any) => void;
  onChangePassword?: () => void;
}

export default function LibrarianPanel({ state, updateState, onSwitchRole, onChangePassword }: LibrarianPanelProps) {
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'books' | 'chat'>('books');
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookForm, setBookForm] = useState({ title: '', author: '', isbn: '', category: 'Mathematics', quantity: 1, shelf_location: '' });

  const [showBorrowModal, setShowBorrowModal] = useState(false);
  const [borrowForm, setBorrowForm] = useState({ book_id: '', borrower_id: '', borrower_type: 'student' as 'student' | 'teacher' });

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleMarkNotificationRead = (notifId: string) => {
    const updated = (state.notifications || []).map(n => n.id === notifId ? { ...n, is_read: true } : n);
    updateState({ ...state, notifications: updated });
  };

  const handleMarkAllNotificationsRead = () => {
    const currentUserId = state.currentUser?.id || '';
    const updated = (state.notifications || []).map(n => {
      const isForMe = n.to_user === 'all' || n.to_user === currentUserId;
      if (isForMe) {
        return { ...n, is_read: true };
      }
      return n;
    });
    updateState({ ...state, notifications: updated });
    showToast("All notifications marked as read.");
  };

  const handleSaveBook = (e: React.FormEvent) => {
    e.preventDefault();
    const newBook: LibraryBook = {
      id: `bk_${Date.now()}`,
      title: bookForm.title,
      author: bookForm.author,
      isbn: bookForm.isbn,
      publisher: 'Nigerian Educational Press',
      year_published: '2023',
      category: bookForm.category,
      quantity: Number(bookForm.quantity),
      available_quantity: Number(bookForm.quantity),
      shelf_location: bookForm.shelf_location,
      added_by: state.currentUser?.id || 'usr_librarian',
      created_at: new Date().toISOString()
    };
    updateState({ ...state, books: [...state.books, newBook] });
    showToast(`Book cataloged successfully!`);
    setShowBookModal(false);
  };

  const handleSaveBorrow = (e: React.FormEvent) => {
    e.preventDefault();
    const targetBook = state.books.find(b => b.id === borrowForm.book_id);
    if (!targetBook || targetBook.available_quantity <= 0) {
      alert("Selected book is currently unavailable on library shelves.");
      return;
    }

    const today = new Date();
    const due = new Date();
    due.setDate(today.getDate() + 14);

    const newBorrow: LibraryBorrowing = {
      id: `bor_${Date.now()}`,
      book_id: borrowForm.book_id,
      borrower_id: borrowForm.borrower_id,
      borrower_type: borrowForm.borrower_type as any,
      borrow_date: today.toISOString().split('T')[0],
      due_date: due.toISOString().split('T')[0],
      fine_per_day: state.settings.library_fine_per_day,
      total_fine: 0,
      status: 'borrowed',
      issued_by: state.currentUser?.id || 'usr_librarian'
    };

    const updatedBooks = state.books.map(b => b.id === borrowForm.book_id ? { ...b, available_quantity: b.available_quantity - 1 } : b);

    updateState({ ...state, borrowings: [...state.borrowings, newBorrow], books: updatedBooks });
    showToast(`Book issued! Due date: ${formatDateNigerian(newBorrow.due_date)}`);
    setShowBorrowModal(false);
  };

  const handleReturnBook = (borId: string) => {
    const borrow = state.borrowings.find(b => b.id === borId);
    if (!borrow) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const due = new Date(borrow.due_date);
    const today = new Date(todayStr);

    let fine = 0;
    if (today > due) {
      const diffTime = Math.abs(today.getTime() - due.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      fine = diffDays * borrow.fine_per_day;
    }

    const updatedBorrowings = state.borrowings.map(b => b.id === borId ? { ...b, status: 'returned' as const, return_date: todayStr, total_fine: fine } : b);
    const updatedBooks = state.books.map(b => b.id === borrow.book_id ? { ...b, available_quantity: b.available_quantity + 1 } : b);

    updateState({ ...state, borrowings: updatedBorrowings, books: updatedBooks });
    showToast(`Book marked as returned! ${fine > 0 ? `Late Return Fine of ${formatNaira(fine)} incurred.` : 'No late fine.'}`);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-emerald-950 text-white flex flex-col justify-between">
        <div className="p-4 border-b border-emerald-900">
          <div className="flex items-center gap-2.5">
            {state.settings?.school_logo ? (
              <img 
                src={state.settings.school_logo} 
                alt="School Logo" 
                className="h-10 w-10 object-contain rounded-lg shadow-md bg-white p-0.5" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="h-10 w-10 bg-white rounded-lg flex items-center justify-center text-emerald-950 font-black text-lg shadow-md font-mono">
                L
              </div>
            )}
            <div>
              <h2 className="text-xs font-black leading-none uppercase tracking-wider">Librarian desk</h2>
              <p className="text-[10px] text-emerald-300 font-bold mt-1.5 max-w-[140px] truncate leading-tight">
                {state.settings?.school_name || "Government College"}
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          <button
            onClick={() => setActiveTab('books')}
            className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'books' ? 'bg-emerald-800 text-white shadow-md' : 'text-emerald-100 hover:bg-emerald-900/40 hover:text-white'
            }`}
          >
            <Book size={16} />
            <span>Library Management</span>
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'chat' ? 'bg-emerald-800 text-white shadow-md' : 'text-emerald-100 hover:bg-emerald-900/40 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2">
              <MessageSquare size={16} />
              <span>Internal Messages</span>
            </div>
            {(() => {
              const unreadCount = (state.chatMessages || []).filter(m => m.recipient_id === state.currentUser?.id && !m.is_read).length;
              return unreadCount > 0 ? (
                <span className="bg-rose-500 text-white font-extrabold text-[9px] px-1.5 py-0.2 rounded-full">{unreadCount}</span>
              ) : null;
            })()}
          </button>
        </nav>

        {/* User Profile Footer */}
        <div className="p-4 border-t border-emerald-900 bg-emerald-950/40">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-9 w-9 rounded-full bg-emerald-800 border border-emerald-700 flex items-center justify-center text-emerald-100 font-bold uppercase text-sm shrink-0">
              {state.currentUser?.full_name?.substring(0, 2) || 'US'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-black text-white truncate">{state.currentUser?.full_name}</p>
              <p className="text-[10px] text-emerald-300 font-medium capitalize">
                {state.currentUser?.role === 'accountant' ? 'Bursar' : state.currentUser?.role}
              </p>
            </div>
          </div>
          <div className="flex gap-2 text-[10px]">
            <button 
              onClick={() => setShowProfileModal(true)} 
              className="flex-1 bg-emerald-800 hover:bg-emerald-700 text-white font-bold py-1.5 px-2 rounded text-center transition-all flex items-center justify-center gap-1"
            >
              <UserIcon size={12} />
              <span>View Profile</span>
            </button>
            <button 
              onClick={() => onSwitchRole('login')} 
              className="flex-1 bg-rose-900 hover:bg-rose-800 text-rose-100 font-bold py-1.5 px-2 rounded text-center transition-all flex items-center justify-center gap-1"
            >
              <LogOut size={12} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm">
          <h2 className="text-xs font-black uppercase text-slate-500">Library Control Deck</h2>
          <div className="flex items-center gap-4">
            {/* Notification Bell */}
            {(() => {
              const currentUserId = state.currentUser?.id || '';
              const myNotifications = (state.notifications || []).filter(n => n.to_user === 'all' || n.to_user === currentUserId);
              const unreadCount = myNotifications.filter(n => !n.is_read).length;
              return (
                <div className="relative">
                  <button
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-full transition-all relative"
                    title="Notifications"
                    type="button"
                  >
                    <Bell size={18} />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 h-4 w-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[8px] font-black animate-pulse">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {showNotifications && (
                    <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-2xl z-50 p-4 space-y-3 animate-fade-in text-slate-800">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                        <span className="text-[11px] font-black uppercase text-slate-800">My Notifications</span>
                        <button
                          onClick={handleMarkAllNotificationsRead}
                          className="text-[9px] font-bold text-slate-500 hover:underline"
                          type="button"
                        >
                          Mark all Read
                        </button>
                      </div>

                      <div className="max-h-60 overflow-y-auto space-y-2.5">
                        {myNotifications.length === 0 ? (
                          <div className="text-center py-6 text-[10px] text-slate-400 font-bold italic">
                            No notifications found.
                          </div>
                        ) : (
                          myNotifications.map(n => (
                            <div
                              key={n.id}
                              onClick={() => handleMarkNotificationRead(n.id)}
                              className={`p-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                                n.is_read
                                  ? 'bg-slate-50/50 border-slate-100 text-slate-500'
                                  : 'bg-emerald-50/30 border-emerald-100 text-slate-800 font-medium'
                              }`}
                            >
                              <p className="text-[11px] leading-relaxed">{n.message}</p>
                              <div className="flex justify-between items-center mt-1.5 text-[8px] text-slate-400 font-bold">
                                <span>{new Date(n.created_at).toLocaleDateString()}</span>
                                {!n.is_read && <span className="text-emerald-700 uppercase">New</span>}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="text-right">
              <span className="text-xs font-black block text-slate-800">{state.currentUser?.full_name}</span>
              <span className="text-[9px] uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Librarian</span>
            </div>
            {onChangePassword && (
              <button 
                onClick={onChangePassword} 
                className="text-xs font-bold text-slate-600 hover:bg-slate-50 px-2.5 py-1.5 rounded-lg transition-all border border-slate-200 flex items-center gap-1.5"
                title="Change Password"
              >
                <Key size={12} className="text-emerald-600" />
                <span>Password</span>
              </button>
            )}
            <button onClick={() => onSwitchRole('login')} className="text-xs font-bold text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-all border border-red-100">
              Logout
            </button>
          </div>
        </header>

        <div className="p-6 flex-1 overflow-y-auto">
          {activeTab === 'chat' ? (
            <ChatSystem state={state} updateState={updateState} />
          ) : (
            <div className="space-y-6">
              {toastMessage && (
                <div className="mb-4 bg-emerald-850 text-white text-xs font-bold p-3 rounded-lg flex items-center gap-2 shadow-md">
                  <CheckCircle size={16} />
                  <span>{toastMessage}</span>
                </div>
              )}

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-xs font-black uppercase text-slate-700">Library Catalog & Stock</h3>
                <p className="text-xs text-slate-400 font-medium mt-1">Log new text books and track available units in the library</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowBookModal(true)} className="flex items-center gap-1 px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold border border-slate-200 transition-colors">
                  <Plus size={14} /> Catalog Book
                </button>
                <button onClick={() => setShowBorrowModal(true)} className="flex items-center gap-1 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition-all shadow-md">
                  <BookOpen size={14} /> Record Book Loan
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 mb-8">
              {state.books.map(bk => (
                <div key={bk.id} className="border border-slate-200 p-4 rounded-lg bg-slate-50/50 flex flex-col justify-between">
                  <div>
                    <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded text-[9px] uppercase font-mono">{bk.category}</span>
                    <h4 className="text-xs font-black text-slate-800 mt-2">{bk.title}</h4>
                    <span className="text-[10px] text-slate-400 font-semibold block mt-1">Author: {bk.author}</span>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-semibold">Available: <strong className="text-slate-800 font-bold">{bk.available_quantity} / {bk.quantity}</strong></span>
                    <span className="bg-slate-200 text-slate-700 px-2 py-0.5 rounded text-[10px] font-bold font-mono">{bk.shelf_location}</span>
                  </div>
                </div>
              ))}
            </div>

            <h4 className="text-xs font-black uppercase text-slate-700 border-t border-slate-100 pt-6 mb-4">Book Loans Ledger</h4>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                  <th className="p-3">Book Title</th>
                  <th className="p-3">Borrower Name</th>
                  <th className="p-3 text-center">Loan Date</th>
                  <th className="p-3 text-center">Due Date</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {state.borrowings.map(bor => {
                  const bk = state.books.find(b => b.id === bor.book_id);
                  const user = state.users.find(u => u.id === bor.borrower_id);
                  return (
                    <tr key={bor.id} className="border-b border-slate-100 hover:bg-slate-5/20 font-semibold">
                      <td className="p-3 text-slate-800 font-bold">{bk?.title}</td>
                      <td className="p-3 text-emerald-950 font-bold">{user?.full_name} <span className="bg-slate-100 text-[9px] px-1.5 py-0.5 rounded uppercase">{bor.borrower_type}</span></td>
                      <td className="p-3 text-center text-slate-500">{formatDateNigerian(bor.borrow_date)}</td>
                      <td className="p-3 text-center text-slate-500 font-medium">{formatDateNigerian(bor.due_date)}</td>
                      <td className="p-3 text-center">
                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                          bor.status === 'returned' ? 'bg-emerald-100 text-emerald-850' :
                          bor.status === 'overdue' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {bor.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        {bor.status !== 'returned' && (
                          <button
                            onClick={() => handleReturnBook(bor.id)}
                            className="text-[10px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-100 px-3 py-1 rounded transition-colors"
                          >
                            Mark Returned
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* MODALS */}
          {showBookModal && (
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
                <h3 className="text-sm font-black uppercase text-slate-800 mb-4">Catalog New Volume</h3>
                <form onSubmit={handleSaveBook} className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Book Title</label>
                    <input required type="text" value={bookForm.title} onChange={e => setBookForm({ ...bookForm, title: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Author Name</label>
                    <input required type="text" value={bookForm.author} onChange={e => setBookForm({ ...bookForm, author: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Category</label>
                      <select value={bookForm.category} onChange={e => setBookForm({ ...bookForm, category: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs">
                        <option>Mathematics</option>
                        <option>English Studies</option>
                        <option>Basic Science</option>
                        <option>Social Studies</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Shelf Location</label>
                      <input required type="text" value={bookForm.shelf_location} onChange={e => setBookForm({ ...bookForm, shelf_location: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Total Quantity</label>
                    <input required type="number" min="1" value={bookForm.quantity} onChange={e => setBookForm({ ...bookForm, quantity: Number(e.target.value) })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                  </div>
                  <div className="flex justify-end gap-2 pt-4">
                    <button type="button" onClick={() => setShowBookModal(false)} className="px-3 py-1.5 bg-slate-100 rounded text-xs">Cancel</button>
                    <button type="submit" className="px-3 py-1.5 bg-emerald-850 text-white rounded text-xs font-bold">Save Catalog</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {showBorrowModal && (
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
                <h3 className="text-sm font-black uppercase text-slate-800 mb-4">Issue Book Loan</h3>
                <form onSubmit={handleSaveBorrow} className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Book Title</label>
                    <select value={borrowForm.book_id} onChange={e => setBorrowForm({ ...borrowForm, book_id: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs">
                      <option value="">Select Book</option>
                      {state.books.map(b => (
                        <option key={b.id} value={b.id}>{b.title} (Available: {b.available_quantity})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Borrower Role</label>
                    <select value={borrowForm.borrower_type} onChange={e => setBorrowForm({ ...borrowForm, borrower_type: e.target.value as any })} className="w-full border border-slate-200 p-2 rounded text-xs">
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Borrower Account</label>
                    <select value={borrowForm.borrower_id} onChange={e => setBorrowForm({ ...borrowForm, borrower_id: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs">
                      <option value="">Select Borrower Profile</option>
                      {borrowForm.borrower_type === 'student' ? (
                        state.students.map(s => {
                          const u = state.users.find(usr => usr.id === s.user_id);
                          return <option key={s.id} value={s.user_id}>{u?.full_name} ({s.admission_number})</option>;
                        })
                      ) : (
                        state.teachers.map(t => {
                          const u = state.users.find(usr => usr.id === t.user_id);
                          return <option key={t.id} value={t.user_id}>{u?.full_name}</option>;
                        })
                      )}
                    </select>
                  </div>
                  <div className="flex justify-end gap-2 pt-4">
                    <button type="button" onClick={() => setShowBorrowModal(false)} className="px-3 py-1.5 bg-slate-100 rounded text-xs">Cancel</button>
                    <button type="submit" className="px-3 py-1.5 bg-emerald-850 text-white rounded text-xs font-bold">Issue Book</button>
                  </div>
                </form>
              </div>
            </div>
          )}
            </div>
          )}
        </div>
      </main>

      {showProfileModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-slate-950 p-4 text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <UserIcon size={16} className="text-emerald-400" />
                <h3 className="text-xs font-black uppercase tracking-wider">My User Profile</h3>
              </div>
              <button onClick={() => setShowProfileModal(false)} className="text-slate-400 hover:text-white transition-all">
                <X size={16} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
                <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-800 font-black flex items-center justify-center text-lg uppercase shadow-inner">
                  {state.currentUser?.full_name?.substring(0, 2) || 'US'}
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-800">{state.currentUser?.full_name}</h4>
                  <p className="text-xs text-slate-400 font-medium capitalize">{state.currentUser?.role === 'accountant' ? 'Bursar' : state.currentUser?.role}</p>
                </div>
              </div>
              
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between py-1 border-b border-slate-50/50">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><ShieldAlert size={12} /> Username</span>
                  <span className="font-bold text-slate-700">{state.currentUser?.username}</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-50/50">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><Mail size={12} /> Email</span>
                  <span className="font-bold text-slate-700">{state.currentUser?.email || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-50/50">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><Phone size={12} /> Phone</span>
                  <span className="font-bold text-slate-700">{state.currentUser?.phone || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-50/50">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><Calendar size={12} /> Joined On</span>
                  <span className="font-bold text-slate-700">{state.currentUser?.created_at ? new Date(state.currentUser.created_at).toLocaleDateString() : 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><CheckCircle size={12} className="text-emerald-500" /> Account Status</span>
                  <span className="bg-emerald-50 text-emerald-700 font-black px-2 py-0.5 rounded text-[10px] uppercase">{state.currentUser?.status}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex gap-2">
                {onChangePassword && (
                  <button 
                    onClick={() => {
                      setShowProfileModal(false);
                      onChangePassword();
                    }}
                    className="flex-1 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-2 rounded text-xs transition-all flex items-center justify-center gap-1.5"
                  >
                    <Key size={12} className="text-emerald-600" />
                    <span>Change Password</span>
                  </button>
                )}
                <button 
                  onClick={() => {
                    setShowProfileModal(false);
                    onSwitchRole('login');
                  }}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded text-xs transition-all flex items-center justify-center gap-1.5"
                >
                  <LogOut size={12} />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
