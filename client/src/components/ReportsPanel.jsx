function ReportCard({ title, report, emptyMessage, showReadings = false }) {
  return (
    <div className="report-section">
      <div className="report-title-row">
        <h3>{title}</h3>
        <span className="report-range">{report.label}</span>
      </div>

      {report.count === 0 ? (
        <div className="empty-state">{emptyMessage}</div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-box">
              <div className="stat-label">Highest</div>
              <div className="stat-value">{report.highest}</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Lowest</div>
              <div className="stat-value">{report.lowest}</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Average</div>
              <div className="stat-value">{report.average.toFixed(1)}</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Readings</div>
              <div className="stat-value">{report.count}</div>
            </div>
          </div>

          {showReadings && report.readings && report.readings.length > 0 && (
            <ul className="daily-slot-list">
              {report.readings.map((r) => (
                <li key={r.id}>
                  <span>{r.slot}</span>
                  <strong>{r.value} mg/dl</strong>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

export default function ReportsPanel({ selectedDate, onDateChange, reports, loading }) {
  return (
    <div className="card">
      <div className="reports-header">
        <h2>Reports</h2>
        <div className="date-picker-inline">
          <label htmlFor="report-date">Selected Date:</label>
          <input
            id="report-date"
            type="date"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
          />
        </div>
      </div>

      {loading || !reports ? (
        <div className="empty-state">Loading reports...</div>
      ) : (
        <>
          <ReportCard
            title="Daily"
            report={reports.daily}
            emptyMessage="No readings recorded on this date."
            showReadings
          />
          <ReportCard
            title="Month-to-date"
            report={reports.monthToDate}
            emptyMessage="No readings recorded so far this month."
          />
          <ReportCard
            title="Monthly (Previous Month)"
            report={reports.monthly}
            emptyMessage="No readings recorded in the previous month."
          />
        </>
      )}
    </div>
  );
}
