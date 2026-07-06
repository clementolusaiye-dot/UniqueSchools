import { AppState } from '../data/store';

export interface StudentFeeSummary {
  feeId: string;
  feeName: string;
  originalAmount: number;
  discountPercentage: number;
  discountAmount: number;
  netAmount: number;
  amountPaid: number;
  balanceOwing: number;
  dueDate: string;
  status: 'Paid' | 'Part Payment' | 'Unpaid';
}

export interface StudentFinancialProfile {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  className: string;
  classId: string;
  summaries: StudentFeeSummary[];
  totalOriginal: number;
  totalDiscount: number;
  totalNet: number;
  totalPaid: number;
  totalOwing: number;
  overallStatus: 'Paid' | 'Part Payment' | 'Unpaid';
}

export function calculateStudentFinancials(studentId: string, state: AppState): StudentFinancialProfile {
  const student = state.students.find(s => s.id === studentId);
  if (!student) {
    return {
      studentId,
      studentName: 'Unknown',
      admissionNumber: '',
      className: 'Unknown',
      classId: '',
      summaries: [],
      totalOriginal: 0,
      totalDiscount: 0,
      totalNet: 0,
      totalPaid: 0,
      totalOwing: 0,
      overallStatus: 'Unpaid'
    };
  }

  const user = state.users.find(u => u.id === student.user_id);
  const studentName = user ? user.full_name : 'Unknown';
  const classroom = state.classes.find(c => c.id === student.class_id);
  const className = classroom ? classroom.class_name : 'No Class';

  // Active Session & Term
  const activeSession = state.sessions.find(s => s.is_active);
  const currentTerm = activeSession?.current_term || 'First Term';
  const currentSessionYear = activeSession?.session_year || '2024/2025';

  // 1. Get all fees for this student's class (either matching their class or empty class_id for "All Classes")
  // and matching current term and session
  const relevantFees = state.fees.filter(fee => 
    (fee.class_id === student.class_id || fee.class_id === '') &&
    fee.term === currentTerm &&
    fee.session_year === currentSessionYear
  );

  // 2. Get active student scholarships for current term and session
  const activeScholarshipMappings = (state.studentScholarships || []).filter(ss => 
    ss.student_id === student.id &&
    ss.status === 'active' &&
    ss.term === currentTerm &&
    ss.session_year === currentSessionYear
  );

  const activeScholarships = activeScholarshipMappings.map(ss => 
    (state.scholarships || []).find(s => s.id === ss.scholarship_id)
  ).filter(Boolean);

  // 3. Process each fee
  const summaries: StudentFeeSummary[] = relevantFees.map(fee => {
    // Check if any active scholarship applies to this fee category
    let maxDiscountPercent = 0;
    activeScholarships.forEach(sch => {
      if (sch) {
        // Match if the scholarship fee_category matches the fee name, or if it is 'All'
        const matchesCategory = sch.fee_category === 'All' || 
          fee.fee_name.toLowerCase().includes(sch.fee_category.toLowerCase()) ||
          sch.fee_category.toLowerCase().includes(fee.fee_name.toLowerCase());
        
        if (matchesCategory) {
          maxDiscountPercent = Math.max(maxDiscountPercent, sch.discount_percentage);
        }
      }
    });

    const discountAmount = fee.amount * (maxDiscountPercent / 100);
    const netAmount = Math.max(0, fee.amount - discountAmount);

    // Get payments for this fee and student
    const payments = state.payments.filter(p => 
      p.student_id === student.id && 
      p.fee_id === fee.id
    );
    const amountPaid = payments.reduce((sum, p) => sum + p.amount_paid, 0);

    const balanceOwing = Math.max(0, netAmount - amountPaid);

    let status: 'Paid' | 'Part Payment' | 'Unpaid' = 'Unpaid';
    if (amountPaid >= netAmount && netAmount > 0) {
      status = 'Paid';
    } else if (amountPaid > 0) {
      status = 'Part Payment';
    }

    return {
      feeId: fee.id,
      feeName: fee.fee_name,
      originalAmount: fee.amount,
      discountPercentage: maxDiscountPercent,
      discountAmount,
      netAmount,
      amountPaid,
      balanceOwing,
      dueDate: fee.due_date,
      status
    };
  });

  const totalOriginal = summaries.reduce((sum, s) => sum + s.originalAmount, 0);
  const totalDiscount = summaries.reduce((sum, s) => sum + s.discountAmount, 0);
  const totalNet = summaries.reduce((sum, s) => sum + s.netAmount, 0);
  const totalPaid = summaries.reduce((sum, s) => sum + s.amountPaid, 0);
  const totalOwing = summaries.reduce((sum, s) => sum + s.balanceOwing, 0);

  let overallStatus: 'Paid' | 'Part Payment' | 'Unpaid' = 'Unpaid';
  if (totalPaid >= totalNet && totalNet > 0) {
    overallStatus = 'Paid';
  } else if (totalPaid > 0) {
    overallStatus = 'Part Payment';
  }

  return {
    studentId,
    studentName,
    admissionNumber: student.admission_number,
    className,
    classId: student.class_id,
    summaries,
    totalOriginal,
    totalDiscount,
    totalNet,
    totalPaid,
    totalOwing,
    overallStatus
  };
}
