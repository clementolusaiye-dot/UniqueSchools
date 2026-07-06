import React from 'react';
import { AppState } from '../data/store';
import { Printer, Download, BookOpen, Clock, AlertTriangle, Coins, Sparkles, BookMarked } from 'lucide-react';

interface LibraryReportsViewProps {
  state: AppState;
  showToast: (msg: string) => void;
}

export default function LibraryReportsView({ state, showToast }: LibraryReportsViewProps) {
  // Calculations
  const uniqueTitles = state.books.length;
  const totalBooksStock = state.books.reduce((sum, b) => sum + b.quantity, 0);
  const activeLoans = state.borrowings.filter(b => b.status === 'borrowed' || b.status === 'overdue');
  const overdueLoans = state.borrowings.filter(b => b.status === 'overdue');
  const totalFines = state.borrowings.reduce((sum, b) => sum + (b.total_fine || 0), 0);

  // Category counts
  const categories = Array.from(new Set(state.books.map(b => b.category || 'Uncategorized')));
  const categoryBreakdown = categories.map(cat => {
    const booksInCat = state.books.filter(b => (b.category || 'Uncategorized') === cat);
    const titles = booksInCat.length;
    const copies = booksInCat.reduce((sum, b) => sum + b.quantity, 0);
    const available = booksInCat.reduce((sum, b) => sum + b.available_quantity, 0);

    return {
      category: cat,
      titles,
      copies,
      available,
      borrowed: copies - available
    };
  });

  const formatNaira = (amt: number) => {
    return '₦' + amt.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const handlePrint = () => {
    showToast("Launching browser print system...");
    setTimeout(() => {
      window.print();
    }, 250);
  };

  return (
    <div className="space-y-6">
      {/* Print Style Injector */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-library-report, #printable-library-report * {
            visibility: visible !important;
          }
          #printable-library-report {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            color: #000 !important;
            background: #fff !important;
            padding: 1.5cm !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}} />

      {/* Header and Action Buttons */}
      <div className="flex justify-between items-center bg-white p-5 rounded-xl border border-slate-200 shadow-sm text-left">
        <div>
          <h3 className="text-sm font-black uppercase text-slate-800 tracking-tight">School Library Circulation Analytics</h3>
          <p className="text-xs text-slate-400 font-medium mt-1">Audit library holdings, active book loans, borrower demographics, and catalog coverage reports.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-black uppercase tracking-wider transition-all shadow-sm cursor-pointer"
          >
            <Printer size={13} />
            <span>Print Audit Sheet</span>
          </button>
          <button
            onClick={() => {
              showToast("Preparing PDF print preview... Active library books and borrower indexes compiled.");
              window.print();
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded text-xs font-bold uppercase transition-all shadow-sm"
          >
            <Download size={13} />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* REPORT SHEET SECTION */}
      <div id="printable-library-report" className="space-y-6 text-left">
        
        {/* Printable Header only visible during print/screen layout */}
        <div className="hidden print:block border-b-2 border-slate-900 pb-4 mb-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-xl font-black uppercase text-slate-900 tracking-tight">{state.settings.school_name || 'FEDERAL COOPERATIVE COLLEGE'}</h1>
              <p className="text-xs font-bold text-slate-600 uppercase tracking-wide italic">{state.settings.school_motto || 'Excellence in Service and Devotion'}</p>
              <p className="text-[10px] text-slate-500 font-semibold mt-1">{state.settings.school_address || 'Lagos State, Nigeria'}</p>
            </div>
            <div className="text-right">
              <span className="text-[9px] font-black uppercase text-slate-400 block">Report Class</span>
              <span className="text-xs font-black uppercase text-emerald-900 bg-emerald-50 px-2 py-1 rounded">Library Audit & Holdings Statement</span>
              <span className="text-[10px] text-slate-500 block mt-1">Generated: {new Date().toLocaleDateString('en-NG')}</span>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] font-black uppercase text-slate-400 block tracking-wider">Unique Catalogued Titles</span>
                <span className="text-lg font-black text-slate-800 block mt-1 font-mono">{uniqueTitles}</span>
              </div>
              <div className="bg-blue-50 p-2 rounded-lg text-blue-800">
                <BookOpen size={16} />
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-400 font-bold">
              <span>{totalBooksStock} Total physical copies</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] font-black uppercase text-slate-400 block tracking-wider">Active Book Loans</span>
                <span className="text-lg font-black text-slate-800 block mt-1 font-mono">{activeLoans.length}</span>
              </div>
              <div className="bg-emerald-50 p-2 rounded-lg text-emerald-800">
                <Clock size={16} />
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-400 font-bold">
              <span>Outstanding materials out of shelf</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] font-black uppercase text-slate-400 block tracking-wider">Overdue Book Violations</span>
                <span className="text-lg font-black text-rose-700 block mt-1 font-mono">{overdueLoans.length}</span>
              </div>
              <div className="bg-rose-50 p-2 rounded-lg text-rose-800">
                <AlertTriangle size={16} />
              </div>
            </div>
            <div className="mt-3 text-[10px] text-rose-500 font-bold flex items-center gap-1">
              <span>Fine of {formatNaira(state.settings.library_fine_per_day || 50)}/day active</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] font-black uppercase text-slate-400 block tracking-wider">Fines Accumulated</span>
                <span className="text-lg font-black text-emerald-850 block mt-1 font-mono">{formatNaira(totalFines)}</span>
              </div>
              <div className="bg-amber-50 p-2 rounded-lg text-amber-800">
                <Coins size={16} />
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-400 font-bold">
              <span>Outstanding late return fees</span>
            </div>
          </div>
        </div>

        {/* Content layout */}
        <div className="grid grid-cols-12 gap-6">
          
          {/* Left Block: Categories coverage */}
          <div className="col-span-6 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div>
              <h4 className="text-xs font-black uppercase text-slate-700">Catalog Collection Distribution</h4>
              <p className="text-[10px] text-slate-400 font-medium mt-0.5">Summary of physical holdings, unique titles, and current availabilities per study category.</p>
            </div>

            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                  <th className="p-2.5">Category Group</th>
                  <th className="p-2.5 text-center">Titles</th>
                  <th className="p-2.5 text-center">Total Copies</th>
                  <th className="p-2.5 text-center">In Shelf</th>
                  <th className="p-2.5 text-center">Lent Out</th>
                </tr>
              </thead>
              <tbody>
                {categoryBreakdown.map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-100 hover:bg-slate-5/10 font-semibold text-slate-700 text-[11px]">
                    <td className="p-2.5 text-slate-900 font-bold">{item.category}</td>
                    <td className="p-2.5 text-center font-mono text-slate-500">{item.titles}</td>
                    <td className="p-2.5 text-center font-mono text-slate-800">{item.copies}</td>
                    <td className="p-2.5 text-center font-mono text-emerald-800">{item.available}</td>
                    <td className="p-2.5 text-center font-mono text-rose-600">{item.borrowed}</td>
                  </tr>
                ))}

                {categoryBreakdown.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-400 italic">No book records in catalog.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Right Block: Active Borrows audit trail */}
          <div className="col-span-6 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div>
              <h4 className="text-xs font-black uppercase text-slate-700">Active Book Loans & Overdue Index</h4>
              <p className="text-[10px] text-slate-400 font-medium mt-0.5">Audit log of student and staff borrowers currently in possession of school publications.</p>
            </div>

            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                  <th className="p-2.5">Book Title</th>
                  <th className="p-2.5">Borrower</th>
                  <th className="p-2.5">Due Date</th>
                  <th className="p-2.5 text-right">Fine</th>
                  <th className="p-2.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {state.borrowings.map(borrow => {
                  const book = state.books.find(b => b.id === borrow.book_id);
                  const borrower = state.users.find(u => u.id === borrow.borrower_id);

                  return (
                    <tr key={borrow.id} className="border-b border-slate-100 hover:bg-slate-5/10 font-semibold text-[11px] text-slate-700">
                      <td className="p-2.5 text-slate-900 font-bold truncate max-w-[120px]" title={book?.title}>{book?.title || 'Unknown Book'}</td>
                      <td className="p-2.5 text-slate-800">
                        <div>{borrower?.full_name || 'System User'}</div>
                        <span className="text-[9px] text-slate-400 font-black uppercase">{borrow.borrower_type}</span>
                      </td>
                      <td className="p-2.5 text-slate-500 font-mono">{new Date(borrow.due_date).toLocaleDateString('en-NG')}</td>
                      <td className="p-2.5 text-right font-mono text-rose-600">{formatNaira(borrow.total_fine)}</td>
                      <td className="p-2.5 text-center">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                          borrow.status === 'returned' ? 'bg-emerald-50 text-emerald-800' :
                          borrow.status === 'overdue' ? 'bg-red-50 text-red-700 font-extrabold animate-pulse' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {borrow.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}

                {state.borrowings.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400 italic">
                      No active borrowing loans found in archives.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detailed Book Catalog Holdings Directory */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h4 className="text-xs font-black uppercase text-slate-700">Complete Catalog Stock Ledger</h4>
            <p className="text-[10px] text-slate-400 font-medium mt-0.5">Auditable archive listing shelf storage locations and copies quantity of all curated school volumes.</p>
          </div>

          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                <th className="p-2">ISBN</th>
                <th className="p-2">Title / Author</th>
                <th className="p-2">Subject / Category</th>
                <th className="p-2">Location Shelf</th>
                <th className="p-2 text-center">Catalog Qty</th>
                <th className="p-2 text-center">Avail Qty</th>
                <th className="p-2 text-center">Shelf Health</th>
              </tr>
            </thead>
            <tbody>
              {state.books.map(b => {
                const ratio = b.quantity > 0 ? (b.available_quantity / b.quantity) * 100 : 0;
                return (
                  <tr key={b.id} className="border-b border-slate-100 hover:bg-slate-5/10 font-semibold text-[11px] text-slate-700">
                    <td className="p-2 font-mono text-slate-500">{b.isbn || 'N/A'}</td>
                    <td className="p-2">
                      <div className="font-bold text-slate-900">{b.title}</div>
                      <div className="text-[10px] text-slate-400">{b.author}</div>
                    </td>
                    <td className="p-2 text-slate-500 font-bold">{b.category}</td>
                    <td className="p-2 font-mono font-bold text-slate-700">{b.shelf_location || 'N/A'}</td>
                    <td className="p-2 text-center font-mono">{b.quantity}</td>
                    <td className="p-2 text-center font-mono text-emerald-800">{b.available_quantity}</td>
                    <td className="p-2 text-center">
                      <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden inline-block">
                        <div className="bg-emerald-600 h-full" style={{ width: `${ratio}%` }}></div>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {state.books.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 italic font-semibold">
                    No books in system catalog archive.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Audit Committee Verification Sign-off */}
        <div className="hidden print:block mt-12 pt-8 border-t border-dashed border-slate-300">
          <div className="grid grid-cols-2 gap-12 text-center text-xs">
            <div className="space-y-4">
              <div className="h-12 border-b border-slate-300"></div>
              <p className="font-bold text-slate-700 uppercase tracking-wider">Librarian / Catalog Registrar Signature</p>
              <p className="text-[10px] text-slate-400">Sign & Date</p>
            </div>
            <div className="space-y-4">
              <div className="h-12 border-b border-slate-300"></div>
              <p className="font-bold text-slate-700 uppercase tracking-wider">External Auditor / Inspector Signature</p>
              <p className="text-[10px] text-slate-400">Sign & Date</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
