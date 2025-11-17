import { useMemo, useState } from 'react';

const patients = [
  { id: 'P-1001', name: 'Sophia Turner', status: 'Arrived', room: '3A', reason: 'Hypertension follow-up' },
  { id: 'P-1002', name: 'David Kim', status: 'Waiting', room: '4B', reason: 'Post-op wound check' },
  { id: 'P-1003', name: 'Maya Alvarez', status: 'Completed', room: '2A', reason: 'Prenatal visit' }
];

export default function Patients() {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return patients.filter((patient) =>
      patient.name.toLowerCase().includes(query.toLowerCase()) ||
      patient.id.toLowerCase().includes(query.toLowerCase())
    );
  }, [query]);

  return (
    <div className="space-y-6 p-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm text-slate-500">Today's schedule</p>
          <h1 className="text-2xl font-semibold">Patients</h1>
        </div>
        <div className="flex gap-3">
          <input
            className="input-field"
            placeholder="Search patient or MRN"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button className="btn-primary" type="button">
            New Appointment
          </button>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        {filtered.map((patient) => (
          <article key={patient.id} className="card space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-semibold">{patient.name}</p>
                <p className="text-xs text-slate-500">{patient.id}</p>
              </div>
              <span className="badge badge-success">{patient.status}</span>
            </div>
            <p className="text-sm text-slate-500">{patient.reason}</p>
            <p className="text-xs text-slate-400">Room {patient.room}</p>
            <div className="flex gap-2">
              <button className="btn-secondary" type="button">
                View Notes
              </button>
              <button className="btn-secondary" type="button">
                Start Note
              </button>
            </div>
          </article>
        ))}
        {!filtered.length && <p className="text-sm text-slate-500">No patients match this search.</p>}
      </section>
    </div>
  );
}
