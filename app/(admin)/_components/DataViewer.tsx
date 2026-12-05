function displayValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  const text = typeof value === "object" ? JSON.stringify(value) : String(value);
  return text.length > 180 ? `${text.slice(0, 177)}…` : text;
}

export default function DataViewer({ title, rows, error }: { title: string; rows: Record<string, unknown>[]; error: string | null }) {
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))].slice(0, 7);
  return <main className="admin-page">
    <div className="admin-page-heading"><div><p className="admin-eyebrow">SYSTEM ACTIVITY</p><h1>{title}</h1><p className="admin-page-subtitle">Recent records from the application database.</p></div><span className="admin-page-count">{rows.length} records</span></div>
    {error && <div className="admin-record-alert">Could not load data: {error}</div>}
    <section className="admin-panel"><div className="admin-panel-heading"><div><h2>Latest records</h2><p>Read-only activity view</p></div></div>
      {rows.length ? <div className="admin-table-scroll"><table className="admin-table"><thead><tr>{columns.map((column) => <th key={column}>{column.replaceAll("_", " ")}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={String(row.id ?? index)}>{columns.map((column) => <td key={column}><span className="admin-data-cell">{displayValue(row[column])}</span></td>)}</tr>)}</tbody></table></div> : !error && <div className="admin-empty-state"><span>⌁</span><strong>No records found</strong><p>New records will appear here when the application creates them.</p></div>}
    </section>
  </main>;
}
