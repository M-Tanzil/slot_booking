const statusColors = {
  CONFIRMED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-700',
  COMPLETED: 'bg-gray-200 text-gray-700',
};

const paymentColors = {
  PAID: 'bg-green-100 text-green-700',
  PENDING: 'bg-yellow-100 text-yellow-700',
  FAILED: 'bg-red-100 text-red-700',
  REFUNDED: 'bg-blue-100 text-blue-700',
};

export default function BookingCard({ booking, onCancel, onPayNow }) {
  const canCancel = booking.status === 'CONFIRMED';
  const needsPayment = booking.paymentMethod === 'PREPAID' && booking.paymentStatus === 'PENDING';

  return (
    <div className="border border-gray-200 rounded-xl p-4 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <div className="font-semibold text-gray-900">{booking.service?.name}</div>
        <div className="text-sm text-gray-500">
          {booking.date} · {booking.startTime}–{booking.endTime}
        </div>
        <div className="flex gap-2 mt-2">
          <span className={`text-xs font-medium px-2 py-0.5 rounded ${statusColors[booking.status]}`}>
            {booking.status}
          </span>
          <span
            className={`text-xs font-medium px-2 py-0.5 rounded ${paymentColors[booking.paymentStatus]}`}
          >
            {booking.paymentMethod} · {booking.paymentStatus}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="font-bold text-gray-900">₹{booking.amount}</span>
        {needsPayment && (
          <button
            onClick={() => onPayNow(booking)}
            className="text-sm px-3 py-1.5 rounded-md bg-kinetic-500 text-white hover:bg-kinetic-600"
          >
            Pay now
          </button>
        )}
        {canCancel && (
          <button
            onClick={() => onCancel(booking)}
            className="text-sm px-3 py-1.5 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
