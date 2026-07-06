import React from 'react';
import { FinancePayment, Student, ClassRoom, FinanceFee, SchoolSettings, User } from '../types';
import { formatNaira, formatDateNigerian, amountInWords } from '../data/store';
import { Printer, CheckCircle, ShieldCheck } from 'lucide-react';

interface ReceiptPrintoutProps {
  payment: FinancePayment;
  student: Student;
  studentUser: User;
  classroom: ClassRoom;
  fee: FinanceFee;
  settings: SchoolSettings;
  recorder: User;
  onClose?: () => void;
}

export default function ReceiptPrintout({
  payment,
  student,
  studentUser,
  classroom,
  fee,
  settings,
  recorder,
  onClose
}: ReceiptPrintoutProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-md max-w-2xl mx-auto my-4 print:border-0 print:shadow-none print:my-0">
      {/* Action Buttons (Hidden on Print) */}
      <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-100 print:hidden">
        <h3 className="text-lg font-bold text-gray-800">Receipt Viewer</h3>
        <div className="flex gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-sm font-medium transition-colors"
          >
            <Printer size={16} />
            Print Receipt
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* Main Receipt Content */}
      <div className="p-8 border-4 border-double border-emerald-800 rounded-lg">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="flex justify-center items-center gap-2.5 mb-2">
            {settings.school_logo ? (
              <img 
                src={settings.school_logo} 
                alt="School Logo" 
                className="h-12 w-12 object-contain rounded-full border border-emerald-100 p-0.5 bg-white shadow-2xs" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="h-12 w-12 bg-emerald-800 rounded-full flex items-center justify-center text-white font-bold text-xl font-mono">
                {settings.school_name?.substring(0, 2).toUpperCase() || 'GC'}
              </div>
            )}
            <div className="text-left">
              <h1 className="text-xl font-bold text-emerald-900 uppercase tracking-tight">{settings.school_name}</h1>
              <p className="text-xs text-gray-600 font-medium italic">{settings.school_motto}</p>
            </div>
          </div>
          <p className="text-xs text-gray-600 max-w-md mx-auto">{settings.school_address}</p>
          <p className="text-xs text-gray-500 font-semibold mt-1">Tel: {settings.phone} | Email: {settings.email}</p>
          <div className="mt-4 inline-block bg-emerald-50 text-emerald-800 px-6 py-1.5 rounded-full border border-emerald-100 font-bold uppercase tracking-wider text-sm">
            Official Payment Receipt
          </div>
        </div>

        {/* Receipt Details Grid */}
        <div className="grid grid-cols-2 gap-y-3 gap-x-6 text-sm mb-6 border-t border-b border-gray-100 py-4">
          <div>
            <span className="text-gray-500 block text-xs uppercase font-semibold">Receipt Number</span>
            <span className="font-mono font-bold text-gray-800">{payment.receipt_number}</span>
          </div>
          <div className="text-right">
            <span className="text-gray-500 block text-xs uppercase font-semibold">Date of Payment</span>
            <span className="font-medium text-gray-800">{formatDateNigerian(payment.payment_date)}</span>
          </div>
          <div>
            <span className="text-gray-500 block text-xs uppercase font-semibold">Received From (Student)</span>
            <span className="font-bold text-emerald-950">{studentUser.full_name}</span>
            <span className="text-xs text-gray-500 block">Adm No: {student.admission_number} | Class: {classroom.class_name}</span>
          </div>
          <div className="text-right">
            <span className="text-gray-500 block text-xs uppercase font-semibold">Payment Category / Fee</span>
            <span className="font-bold text-gray-800">{fee.fee_name}</span>
            <span className="text-xs text-gray-500 block">{fee.term} | {fee.session_year}</span>
          </div>
        </div>

        {/* Financial Calculations */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <div className="flex justify-between items-center py-2 border-b border-gray-200">
            <span className="text-gray-600 font-medium">Total Amount Due:</span>
            <span className="font-semibold text-gray-800">{formatNaira(fee.amount)}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-gray-200 bg-emerald-50 px-2 rounded">
            <span className="text-emerald-900 font-bold">Amount Paid (Naira):</span>
            <span className="font-mono font-extrabold text-lg text-emerald-800">{formatNaira(payment.amount_paid)}</span>
          </div>
          <div className="flex justify-between items-center py-2">
            <span className="text-gray-600 font-medium">Outstanding Balance:</span>
            <span className={`font-bold ${payment.balance > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
              {formatNaira(payment.balance)}
            </span>
          </div>
        </div>

        {/* Amount in words */}
        <div className="border-l-4 border-emerald-800 pl-4 py-2 bg-emerald-50/40 mb-6 text-sm italic">
          <span className="text-xs text-emerald-800 font-bold block uppercase not-italic">Amount in Words:</span>
          <span className="text-gray-700 font-medium">{amountInWords(payment.amount_paid)}</span>
        </div>

        {/* Metadata Footer */}
        <div className="grid grid-cols-2 gap-4 text-xs pt-4 border-t border-gray-100">
          <div>
            <p className="text-gray-500">Payment Method: <span className="font-semibold text-gray-800 uppercase">{payment.payment_method}</span></p>
            <p className="text-gray-500">Recorded By: <span className="font-semibold text-gray-800">{recorder.full_name}</span></p>
          </div>
          <div className="text-right flex flex-col items-end justify-center">
            <div className="flex items-center gap-1 text-emerald-700 font-bold mb-1">
              <ShieldCheck size={16} />
              <span>SECURED & VERIFIED</span>
            </div>
            <p className="text-[10px] text-gray-400">This receipt is computer-generated and valid without a physical signature.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
