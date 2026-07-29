const Slot = require('../models/Slot');

const pad = (n) => String(n).padStart(2, '0');

const toDateString = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const addMinutes = (hh, mm, minsToAdd) => {
  const total = hh * 60 + mm + minsToAdd;
  return { hh: Math.floor(total / 60) % 24, mm: total % 60 };
};

/**
 * Generates slots for a single service for the next `daysAhead` days
 * (defaults to 3, per the "available slots for next three days" requirement),
 * between WORKING_START and WORKING_END, each `durationMinutes` long.
 * Uses upsert (via unique index on service+date+startTime) so re-running
 * this is idempotent and never creates duplicate slots.
 */
const WORKING_START = { hh: 9, mm: 0 }; // 9:00 AM
const WORKING_END = { hh: 17, mm: 0 }; // 5:00 PM

async function generateSlotsForService(service, daysAhead = 3, capacityOverride) {
  const ops = [];
  const today = new Date();

  for (let dayOffset = 0; dayOffset < daysAhead; dayOffset++) {
    const day = new Date(today);
    day.setDate(today.getDate() + dayOffset);
    const dateStr = toDateString(day);

    let cursor = { ...WORKING_START };
    while (
      cursor.hh < WORKING_END.hh ||
      (cursor.hh === WORKING_END.hh && cursor.mm < WORKING_END.mm)
    ) {
      const next = addMinutes(cursor.hh, cursor.mm, service.durationMinutes);
      // stop if the slot would run past closing time
      if (next.hh > WORKING_END.hh || (next.hh === WORKING_END.hh && next.mm > WORKING_END.mm)) {
        break;
      }
      const startTime = `${pad(cursor.hh)}:${pad(cursor.mm)}`;
      const endTime = `${pad(next.hh)}:${pad(next.mm)}`;

      ops.push({
        updateOne: {
          filter: { service: service._id, date: dateStr, startTime },
          update: {
            $setOnInsert: {
              service: service._id,
              date: dateStr,
              startTime,
              endTime,
              capacity: capacityOverride || service.capacityPerSlot,
              bookedCount: 0,
              status: 'open',
            },
          },
          upsert: true,
        },
      });

      cursor = next;
    }
  }

  if (ops.length) {
    await Slot.bulkWrite(ops, { ordered: false });
  }
  return ops.length;
}

module.exports = { generateSlotsForService, toDateString };
