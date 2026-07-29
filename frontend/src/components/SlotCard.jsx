export default function SlotCard({ slot, selected, onSelect }) {
  const disabled = slot.isFull;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(slot)}
      className={[
        'px-3 py-2 rounded-lg border text-sm font-medium transition-colors text-left',
        disabled
          ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed line-through'
          : selected
          ? 'bg-kinetic-500 text-white border-kinetic-500'
          : 'bg-white text-gray-700 border-gray-300 hover:border-kinetic-500',
      ].join(' ')}
      title={disabled ? 'Fully booked' : `${slot.seatsLeft} seat(s) left`}
    >
      <div>{slot.startTime}</div>
      <div className={`text-xs ${selected ? 'text-kinetic-50' : 'text-gray-400'}`}>
        {disabled ? 'Full' : `${slot.seatsLeft} left`}
      </div>
    </button>
  );
}
