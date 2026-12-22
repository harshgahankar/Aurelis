const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const rupees = (n) => inr.format(n);
export const priceLabel = (n) => (n ? rupees(n) : 'Included');
export const dateLabel = (t) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }).format(t);
