import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import SlotCard from '../components/SlotCard';

const dayLabel = (dateStr) => {
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
  if (dateStr === todayStr) return 'Today';
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
};

export default function SlotBooking() {
  const { serviceId } = useParams();
  const navigate = useNavigate();

  const [service, setService] = useState(null);
  const [days, setDays] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('PREPAID');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [serviceRes, slotsRes] = await Promise.all([
          api.get(`/services/${serviceId}`),
          api.get(`/slots?serviceId=${serviceId}&days=3`),
        ]);
        setService(serviceRes.data.data);
        setDays(slotsRes.data.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [serviceId]);

  const handleContinue = () => {
    if (!selectedSlot) return;
    // Auth check happens on the /confirm route (ProtectedRoute); we just
    // carry the chosen slot + payment method forward via router state.
    navigate(`/book/${serviceId}/confirm`, {
      state: { slot: selectedSlot, paymentMethod, service },
    });
  };

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-10 text-gray-500">Loading…</div>;
  if (error) return <div className="max-w-4xl mx-auto px-4 py-10 text-red-600">{error}</div>;
  if (!service) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="mb-6">
        <span className="text-xs font-semibold uppercase tracking-wide text-kinetic-600">
          {service.category}
        </span>
        <h1 className="text-2xl font-bold text-gray-900 mt-1">{service.name}</h1>
        <p className="text-gray-600 mt-2">{service.description}</p>
        <p className="text-gray-500 mt-1 text-sm">
          {service.durationMinutes} min · ₹{service.price}
        </p>
      </div>

      <h2 className="font-semibold text-gray-900 mb-3">Available slots (next 3 days)</h2>
      <div className="space-y-5">
        {days.map((day) => (
          <div key={day.date}>
            <div className="text-sm font-medium text-gray-700 mb-2">{dayLabel(day.date)}</div>
            {day.slots.length === 0 ? (
              <p className="text-sm text-gray-400">No slots configured.</p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {day.slots.map((slot) => (
                  <SlotCard
                    key={slot._id}
                    slot={slot}
                    selected={selectedSlot?._id === slot._id}
                    onSelect={(s) => setSelectedSlot({ ...s, date: day.date })}
                  />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {selectedSlot && (
        <div className="mt-8 border-t border-gray-200 pt-6">
          <h2 className="font-semibold text-gray-900 mb-3">Payment method</h2>
          <div className="flex gap-3">
            {['PREPAID', 'COD'].map((method) => (
              <button
                key={method}
                onClick={() => setPaymentMethod(method)}
                className={`px-4 py-2 rounded-md border text-sm font-medium ${
                  paymentMethod === method
                    ? 'bg-kinetic-500 text-white border-kinetic-500'
                    : 'bg-white text-gray-700 border-gray-300'
                }`}
              >
                {method === 'PREPAID' ? 'Pay online (Prepaid)' : 'Cash on Delivery'}
              </button>
            ))}
          </div>

          <button
            onClick={handleContinue}
            className="mt-6 w-full sm:w-auto px-6 py-3 rounded-lg bg-kinetic-600 text-white font-semibold hover:bg-kinetic-700"
          >
            Continue to confirm booking
          </button>
        </div>
      )}
    </div>
  );
}
