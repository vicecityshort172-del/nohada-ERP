function calcEthiopianIncomeTax(taxable) {
  const t = Number(taxable || 0);
  if (t <= 600) return 0;
  if (t <= 1650) return t * 0.10 - 60;
  if (t <= 3200) return t * 0.15 - 142.5;
  if (t <= 5250) return t * 0.20 - 302.5;
  if (t <= 7800) return t * 0.25 - 565;
  if (t <= 10900) return t * 0.30 - 955;
  return t * 0.35 - 1500;
}

module.exports = {
  calcEthiopianIncomeTax
};
