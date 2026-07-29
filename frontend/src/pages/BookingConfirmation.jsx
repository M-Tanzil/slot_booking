import { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';

export default function BookingConfirmation() {
  const location = useLocation();
  const navigate = useNavigate();
  const { slot, paymentMethod, service } = location.state || {};

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  if (!slot || !service) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <p className="text-gray-600 mb-4">No slot selected.</p>
        <Link to="/services" className="text-kinetic-600 font-medium">
          Back to services
        </Link>
      </div>
    );
  }

  const handleConfirm = async () => {
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/bookings', {
        slotId: slot._id,
        paymentMethod,
      });
      setResult(data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayNow = async () => {
    setSubmitting(true);
    setError('');
    try {
      await api.post(`/payments/${result.booking._id}/confirm`);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-14">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Confirm your reservation</h1>

      <div className="border border-gray-200 rounded-xl p-5 bg-white space-y-2">
        <div className="font-semibold text-gray-900">{service.name}</div>
        <div className="text-sm text-gray-600">
          {slot.date} · {slot.startTime}–{slot.endTime}
        </div>
        <div className="text-sm text-gray-600">Payment: {paymentMethod === 'PREPAID' ? 'Pay online' : 'Cash on Delivery'}</div>
        <div className="text-lg font-bold text-gray-900 pt-2">₹{service.price}</div>
      </div>

      {error && <p className="text-red-600 text-sm mt-4">{error}</p>}

      {!result ? (
        <button
          onClick={handleConfirm}
          disabled={submitting}
          className="mt-6 w-full py-3 rounded-lg bg-kinetic-600 text-white font-semibold hover:bg-kinetic-700 disabled:opacity-60"
        >
          {submitting ? 'Reserving…' : 'Confirm reservation'}
        </button>
      ) : (
        <div className="mt-6 border border-green-200 bg-green-50 rounded-xl p-5">
          <p className="text-green-700 font-medium">{result.booking.status === 'CONFIRMED' && 'Booking confirmed!'}</p>
          <p className="text-sm text-green-700 mt-1">
            {paymentMethod === 'PREPAID'
              ? 'Complete payment now to finish confirming your slot.'
              : 'Pay in cash when you arrive for your session.'}
          </p>
          <div className="mt-4 flex gap-3">
            {paymentMethod === 'PREPAID' && (
              <button
                onClick={handlePayNow}
                disabled={submitting}
                className="px-4 py-2 rounded-md bg-kinetic-500 text-white text-sm font-medium hover:bg-kinetic-600"
              >
                {submitting ? 'Processing…' : 'Pay now (mock)'}
              </button>
            )}
            <Link
              to="/dashboard"
              className="px-4 py-2 rounded-md border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Go to my bookings
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
