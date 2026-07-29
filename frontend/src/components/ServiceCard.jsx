import { Link } from 'react-router-dom';

export default function ServiceCard({ service }) {
  return (
    <div className="border border-gray-200 rounded-xl p-5 flex flex-col justify-between bg-white shadow-sm hover:shadow-md transition-shadow">
      <div>
        <span className="inline-block text-xs font-semibold uppercase tracking-wide text-kinetic-600 bg-kinetic-50 px-2 py-1 rounded">
          {service.category}
        </span>
        <h3 className="text-lg font-bold mt-3 text-gray-900">{service.name}</h3>
        <p className="text-sm text-gray-600 mt-2 leading-relaxed">{service.description}</p>
        <div className="mt-3 text-sm text-gray-500">
          {service.durationMinutes} min · Up to {service.capacityPerSlot} per slot
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-xl font-bold text-gray-900">₹{service.price}</span>
        <Link
          to={`/book/${service._id}`}
          className="px-4 py-2 rounded-md bg-kinetic-500 text-white text-sm font-medium hover:bg-kinetic-600"
        >
          View slots
        </Link>
      </div>
    </div>
  );
}
