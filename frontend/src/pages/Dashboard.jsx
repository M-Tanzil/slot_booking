import { useEffect, useState } from 'react';
import api from '../api/axios';
import BookingCard from '../components/BookingCard';

export default function Dashboard() {
  const [bookings, setBookings] = useState({ upcoming: [], past: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('upcoming');

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/bookings/me');
      setBookings(data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (booking) => {
    if (!confirm('Cancel this booking? This will free up the slot.')) return;
    try {
      await api.patch(`/bookings/${booking._id}/cancel`);
      fetchBookings();
    } catch (err) {
      alert(err.message);
    }
  };

  const handlePayNow = async (booking) => {
    try {
      await api.post(`/payments/${booking._id}/confirm`);
      fetchBookings();
    } catch (err) {
      alert(err.message);
    }
  };

  const list = tab === 'upcoming' ? bookings.upcoming : bookings.past;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Bookings</h1>

      <div className="flex gap-2 mb-6">
        {['upcoming', 'past'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-md text-sm font-medium capitalize ${
              tab === t ? 'bg-kinetic-500 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading && <p className="text-gray-500">Loading…</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && list.length === 0 && (
        <p className="text-gray-500">No {tab} bookings yet.</p>
      )}

      <div className="space-y-3">
        {list.map((b) => (
          <BookingCard key={b._id} booking={b} onCancel={handleCancel} onPayNow={handlePayNow} />
        ))}
      </div>
    </div>
  );
}
