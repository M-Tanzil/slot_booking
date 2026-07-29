import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-16 text-center">
      <span className="text-xs font-semibold uppercase tracking-widest text-kinetic-600">
        Senior Wellness & Mobility
      </span>
      <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 mt-3 leading-tight">
        Book a KineticAge session <br className="hidden sm:block" /> in under a minute
      </h1>
      <p className="text-gray-600 mt-4 max-w-xl mx-auto">
        Wellness check-ins, mobility & balance training, physiotherapy and more — pick a slot in the
        next 3 days, choose how you'd like to pay, and you're booked.
      </p>
      <Link
        to="/services"
        className="inline-block mt-8 px-6 py-3 rounded-lg bg-kinetic-500 text-white font-semibold hover:bg-kinetic-600"
      >
        Browse services
      </Link>
    </div>
  );
}
