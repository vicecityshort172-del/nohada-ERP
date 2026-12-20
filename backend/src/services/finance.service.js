function computeDaysToReturnDate(returnDateStr, fallbackFreeDays) {
  const dateStr = returnDateStr;
  if (dateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const retDate = new Date(dateStr);
    if (!isNaN(retDate.getTime())) {
      retDate.setHours(0, 0, 0, 0);
      return Math.ceil((retDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    }
  }
  return fallbackFreeDays !== undefined && fallbackFreeDays !== null ? Number(fallbackFreeDays) : null;
}

function computeDaysToTillDate(tillDateStr, fallbackFreeDays) {
  return computeDaysToReturnDate(tillDateStr, fallbackFreeDays);
}

function calculateDemurrageVariance(estimatedDemurrage = 0, actualDemurragePaid = 0) {
  const est = Number(estimatedDemurrage) || 0;
  const act = Number(actualDemurragePaid) || 0;
  const diff = est - act; // Positive means estimated > actual => overpaid / refund due

  if (diff > 0) {
    return {
      estimated: est,
      actual: act,
      variance: diff,
      status: 'REFUND_DUE',
      label: 'Refund Due to Client (ተመላሽ)',
      message: `Refund Due to Client: $${diff.toLocaleString()}`
    };
  } else if (diff < 0) {
    const shortfall = Math.abs(diff);
    return {
      estimated: est,
      actual: act,
      variance: diff,
      status: 'SHORTFALL_PAYABLE',
      label: 'Additional Payment Due (ሚከፈል)',
      message: `Additional Payment Due: $${shortfall.toLocaleString()}`
    };
  }
  return {
    estimated: est,
    actual: act,
    variance: 0,
    status: 'SETTLED',
    label: 'Fully Settled (ተስተካክሏል)',
    message: 'Demurrage Fully Settled ($0 Difference)'
  };
}

module.exports = {
  computeDaysToReturnDate,
  computeDaysToTillDate,
  calculateDemurrageVariance
};
