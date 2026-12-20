function computeDaysToTillDate(tillDateStr, fallbackFreeDays) {
  if (tillDateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const till = new Date(tillDateStr);
    if (!isNaN(till.getTime())) {
      till.setHours(0, 0, 0, 0);
      return Math.ceil((till.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    }
  }
  return fallbackFreeDays !== undefined && fallbackFreeDays !== null ? Number(fallbackFreeDays) : null;
}

module.exports = {
  computeDaysToTillDate
};
