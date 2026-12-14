const MS_PER_DAY = 24 * 60 * 60 * 1000;

function calculateBinge({ episodes, episodeLengthMin, hoursPerDay, startDate }) {
  const totalMinutes = episodes * episodeLengthMin;
  const totalHours = totalMinutes / 60;
  const daysNeeded = Math.ceil(totalHours / hoursPerDay);
  const start = new Date(`${startDate}T00:00:00.000Z`);
  const finish = new Date(start.getTime() + (daysNeeded - 1) * MS_PER_DAY);

  let category;
  if (daysNeeded <= 2) category = 'weekend';
  else if (daysNeeded <= 7) category = 'week';
  else category = 'long run';

  return {
    totalMinutes,
    totalTime: `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`,
    daysNeeded,
    finishDate: finish.toISOString().slice(0, 10),
    category
  };
}

module.exports = { calculateBinge };
