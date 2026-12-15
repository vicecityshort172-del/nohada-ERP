export const round2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

/**
 * Updated Ethiopian monthly employment income tax brackets (2018 E.C.):
 * 0 - 2,000: 0%
 * 2,001 - 4,000: 15% - 300
 * 4,001 - 7,000: 20% - 500
 * 7,001 - 10,000: 25% - 850
 * 10,001 - 14,000: 30% - 1,350
 * Over 14,000: 35% - 2,050
 */
export function computeEthiopianIncomeTax(taxableIncome: number): number {
  if (taxableIncome <= 2000) return 0;
  if (taxableIncome <= 4000) return round2(taxableIncome * 0.15 - 300);
  if (taxableIncome <= 7000) return round2(taxableIncome * 0.2 - 500);
  if (taxableIncome <= 10000) return round2(taxableIncome * 0.25 - 850);
  if (taxableIncome <= 14000) return round2(taxableIncome * 0.3 - 1350);
  return round2(taxableIncome * 0.35 - 2050);
}

export interface PayrollCalculationInput {
  baseSalary: number;
  taxableTransport: number;
  telephoneAllowance: number;
  housingAllowance: number;
  otherTaxableAllowance: number;
  nonTaxableTransport: number;
  overtimePay: number;
  commissionPay: number;
  bonusPay: number;
  absenceDeduction: number;
  advanceDeduction: number;
  otherDeductions: number;
  taxExempt: boolean;
  pensionExempt: boolean;
  employmentType: string;
}

export function calculatePayrollLine(input: PayrollCalculationInput) {
  const taxableAllowances = round2(
    input.taxableTransport +
      input.telephoneAllowance +
      input.housingAllowance +
      input.otherTaxableAllowance
  );
  const allowances = round2(taxableAllowances + input.nonTaxableTransport);

  const totalTaxable = round2(
    Math.max(
      0,
      input.baseSalary -
        input.absenceDeduction +
        input.overtimePay +
        taxableAllowances +
        input.commissionPay +
        input.bonusPay
    )
  );

  const grossPay = round2(totalTaxable + input.nonTaxableTransport);

  const skipPension = input.pensionExempt || input.employmentType === 'DAILY_WORKER';
  const employeePension = skipPension ? 0 : round2(input.baseSalary * 0.07);
  const employerPension = skipPension ? 0 : round2(input.baseSalary * 0.11);

  const incomeTax = input.taxExempt ? 0 : computeEthiopianIncomeTax(totalTaxable);

  const totalDeductions = round2(
    incomeTax + employeePension + input.advanceDeduction + input.otherDeductions
  );

  const netPay = round2(Math.max(0, grossPay - totalDeductions));

  return {
    allowances,
    totalTaxable,
    grossPay,
    incomeTax,
    employeePension,
    employerPension,
    totalDeductions,
    netPay,
  };
}
