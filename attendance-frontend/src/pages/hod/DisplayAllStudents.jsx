import { useEffect, useMemo, useState } from "react";
import "./DisplayAllStudents.css";

const API = "http://localhost/attendance-system/attendance-backend/api/hod/get_students_by_department.php";
const COLUMNS = [["name", "Name"], ["roll_no", "Roll no"], ["year", "Year"], ["batch", "Batch"], ["email", "Email"]];
const YEAR_NAMES = { 1: "First Year", 2: "Second Year", 3: "Third Year", 4: "Fourth Year" };
const text = (v) => String(v ?? "");
const compare = (a, b) => text(a).localeCompare(text(b), undefined, { numeric: true });
const unique = (list, key) => [...new Set(list.map((s) => text(s[key])))].sort(compare);
const initials = (name) => text(name).split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

function DisplayAllStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [year, setYear] = useState("");
  const [batch, setBatch] = useState("");
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const departmentID = localStorage.getItem("department_id");
    if (!departmentID) {
      setError("Department ID not found. Please login again.");
      setLoading(false);
      return;
    }
    fetch(`${API}?department_id=${encodeURIComponent(departmentID)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.status) setStudents(data.data || []);
        else setError(data.message);
      })
      .catch(() => setError("Could not load students. Check that the server is running."))
      .finally(() => setLoading(false));
  }, []);

  const years = useMemo(() => unique(students, "year"), [students]);
  const batches = useMemo(
    () => unique(students.filter((s) => !year || text(s.year) === year), "batch"),
    [students, year]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((s) =>
        (!year || text(s.year) === year) &&
        (!batch || text(s.batch) === batch) &&
        (!q || [s.name, s.roll_no, s.email].some((v) => text(v).toLowerCase().includes(q))))
      .sort((a, b) => compare(a.year, b.year) || compare(a.roll_no, b.roll_no));
  }, [students, search, year, batch]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;
  const rows = filtered.slice(start, start + pageSize);

  // Any filter change goes back to page 1
  const update = (setter) => (value) => { setter(value); setPage(1); };
  const pickYear = (y) => { setYear(y); setBatch(""); setPage(1); };
  const clear = () => { setSearch(""); pickYear(""); };
  const exportCSV = () => {
    const cell = (v) => {
      const t = text(v);
      const safe = /^[=+\-@]/.test(t) ? `'${t}` : t; // stops Excel running it as a formula
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const csv = [["Sr No", ...COLUMNS.map((c) => c[1])], ...filtered.map((s, i) => [i + 1, ...COLUMNS.map((c) => s[c[0]])])]
      .map((r) => r.map(cell).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv" }));
    link.download = "students.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  if (loading || error) {
    return (
      <div className="displaystudents-app">
        {loading ? <div className="loading-spinner" aria-label="Loading"></div>
          : <div className="notice" role="alert">{error}</div>}
      </div>
    );
  }

  return (
    <div className="displaystudents-app">
      <header className="hero">
        <h2>Department students</h2>
        <p>{students.length} enrolled</p>
      </header>

      <div className="year-cards">
        {["", ...years].map((y) => {
          const count = y ? students.filter((s) => text(s.year) === y).length : students.length;
          return (
            <button key={y || "all"} className={year === y ? "year-card active" : "year-card"}
              aria-pressed={year === y} onClick={() => pickYear(y)}>
              <strong>{count}</strong>
              <span>{y ? YEAR_NAMES[y] || `Year ${y}` : "All"}</span>
              <i style={{ width: `${students.length ? (count / students.length) * 100 : 0}%` }} />
            </button>
          );
        })}
      </div>

      <div className="toolbar">
        <input type="search" placeholder="Search name, roll no or email" aria-label="Search students"
          value={search} onChange={(e) => update(setSearch)(e.target.value)} />
        <select aria-label="Batch" value={batch} onChange={(e) => update(setBatch)(e.target.value)}>
          <option value="">All batches</option>
          {batches.map((b) => <option key={b} value={b}>Batch {b}</option>)}
        </select>
        <button onClick={clear}>Clear filters</button>
        <button className="primary" onClick={exportCSV} disabled={!filtered.length}>Export CSV</button>
      </div>

      {!filtered.length ? (
        <div className="notice">No students match. Try another search or clear the filters.</div>
      ) : (
        <div className="card-grid">
          {rows.map((s) => (
            <button key={s.id} type="button" className="student-card" onClick={() => setSelected(s)}>
              <span className="card-name">{s.name}</span>
              <span className="card-row">Roll No: <b>{s.roll_no}</b></span>
              <span className="card-row">Year: <b>{YEAR_NAMES[s.year] || s.year}</b></span>
            </button>
          ))}
        </div>
      )}

      <footer className="pager">
        <span>Showing {filtered.length ? start + 1 : 0}–{start + rows.length} of {filtered.length}</span>
        <select aria-label="Rows per page" value={pageSize} onChange={(e) => update(setPageSize)(Number(e.target.value))}>
          {[25, 50, 100].map((n) => <option key={n} value={n}>{n} per page</option>)}
        </select>
        <button disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
        <span>Page {current} of {pages}</span>
        <button disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
      </footer>

      {selected && (
        <div className="overlay" onClick={() => setSelected(null)}
          onKeyDown={(e) => e.key === "Escape" && setSelected(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="Student details"
            onClick={(e) => e.stopPropagation()}>
            <b className="avatar">{initials(selected.name)}</b>
            <h3>{selected.name}</h3>
            <p className="card-row">Roll No <b>{selected.roll_no}</b></p>
            <p className="card-row">Year <b>{YEAR_NAMES[selected.year] || selected.year}</b></p>
            <p className="card-row">Batch <b>{selected.batch}</b></p>
            <p><a href={`mailto:${selected.email}`}>{selected.email}</a></p>
            <button autoFocus onClick={() => setSelected(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DisplayAllStudents;