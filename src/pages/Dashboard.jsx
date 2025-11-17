import { useMemo, useState } from 'react';
import { CalendarIcon, Plus } from 'lucide-react';
import { useAppStore } from '../store/appStore.js';

const mockAppointments = [
  { id: 1, time: '09:00', patient: 'Emily Chen', reason: 'Annual physical', status: 'Checked in' },
  { id: 2, time: '10:30', patient: 'Marcus Lee', reason: 'Diabetes follow-up', status: 'In progress' },
  { id: 3, time: '13:00', patient: 'Nora Patel', reason: 'Cardiology consult', status: 'Scheduled' }
];

const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Dashboard() {
  const { generatedNotes } = useAppStore();
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const calendar = useMemo(() => {
    const start = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const end = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
    const days = [];
    const leading = start.getDay();
    for (let i = 0; i < leading; i += 1) {
      days.push(null);
    }
    for (let day = 1; day <= end.getDate(); day += 1) {
      days.push(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day));
    }
    return days;
  }, [currentMonth]);

  const changeMonth = (direction) => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + direction, 1));
  };

  const today = new Date();

  return (
    <div className="space-y-6 p-6">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">Welcome back</p>
          <h1 className="text-2xl font-semibold">Clinical Dashboard</h1>
        </div>
        <button className="btn-primary inline-flex items-center gap-2" type="button">
          <Plus size={16} /> Add Appointment
        </button>
      </header>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-lg font-semibold">Appointments</p>
              <p className="text-sm text-slate-500">{today.toDateString()}</p>
            </div>
          </div>
          <div className="space-y-3">
            {mockAppointments.map((appointment) => (
              <article key={appointment.id} className="rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-lg font-semibold">{appointment.patient}</p>
                    <p className="text-sm text-slate-500">{appointment.reason}</p>
                  </div>
                  <span className="badge badge-success">{appointment.status}</span>
                </div>
                <p className="text-xs text-slate-500">{appointment.time}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-lg font-semibold">Calendar</p>
              <p className="text-sm text-slate-500">
                {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </p>
            </div>
            <div className="flex gap-2">
              <button className="btn-secondary" type="button" onClick={() => changeMonth(-1)}>
                Prev
              </button>
              <button className="btn-secondary" type="button" onClick={() => changeMonth(1)}>
                Next
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 text-center text-xs font-semibold text-slate-400">
            {daysOfWeek.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1">
            {calendar.map((date, index) => (
              <div
                key={index}
                className={`rounded-xl p-2 text-center text-sm ${
                  date && date.toDateString() === today.toDateString() ? 'bg-brand/20 font-semibold text-brand' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {date?.getDate() || ''}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="card">
        <div className="mb-4 flex items-center gap-2">
          <CalendarIcon />
          <p className="font-semibold">Recent Generated Notes</p>
        </div>
        <div className="space-y-3">
          {generatedNotes.slice(0, 3).map((note) => (
            <div key={note.id} className="rounded-xl border border-slate-100 p-4 text-sm dark:border-slate-800">
              <p className="font-semibold">{note.createdAt}</p>
              <p className="text-slate-500">{note.content?.slice(0, 180)}…</p>
            </div>
          ))}
          {!generatedNotes.length && <p className="text-sm text-slate-500">No notes generated yet.</p>}
        </div>
      </section>
    </div>
  );
}
