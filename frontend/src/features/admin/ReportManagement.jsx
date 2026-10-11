import { useState, useEffect } from "react";
import { format } from "date-fns";
import { adminService } from "../../services/adminService";
import { LoadingSpinner } from "../../components/LoadingSpinner";

const REASON_LABELS = {
  inappropriate_behavior: "Inappropriate Behavior",
  fake_profile: "Fake Profile",
  misleading_session: "Misleading Session",
  spam: "Spam",
  harassment: "Harassment",
  other: "Other",
};

const STATUS_COLORS = {
  pending: "warning",
  investigating: "info",
  resolved: "success",
  dismissed: "secondary",
};

export function ReportManagement() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [selectedReport, setSelectedReport] = useState(null);
  const [updating, setUpdating] = useState(false);

  const fetchReports = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      const response = await adminService.listReports(params);
      setReports(response.data);
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to load reports:", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (page) => {
    fetchReports(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openReportModal = (report) => {
    setSelectedReport(report);
  };

  const closeReportModal = () => {
    setSelectedReport(null);
  };

  const updateReportStatus = async (reportId, status, resolutionNotes = "") => {
    setUpdating(true);
    try {
      await adminService.updateReport(reportId, { status, resolution_notes: resolutionNotes });
      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId ? { ...r, status, resolution_notes: resolutionNotes } : r
        )
      );
      closeReportModal();
    } catch (error) {
      alert("Failed to update report: " + error.message);
    } finally {
      setUpdating(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  if (loading) {
    return (
      <div className="d-flex align-items-center justify-content-center py-5">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="h3 fw-bold mb-4">Report Management</h1>

      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th>Reporter</th>
                <th>Reported User</th>
                <th>Reason</th>
                <th>Session</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report.id}>
                  <td>
                    <div className="fw-medium">{report.reporter?.display_name}</div>
                    <small className="text-muted">{report.reporter?.email}</small>
                  </td>
                  <td>
                    <div className="fw-medium">{report.reportedUser?.display_name}</div>
                    <small className="text-muted">{report.reportedUser?.email}</small>
                  </td>
                  <td>
                    <span className="badge bg-light text-dark border">
                      {REASON_LABELS[report.reason] || report.reason}
                    </span>
                  </td>
                  <td>
                    {report.session ? (
                      <div>{report.session.session_title}</div>
                    ) : (
                      <span className="text-muted">N/A</span>
                    )}
                  </td>
                  <td>
                    <span className={`badge bg-${STATUS_COLORS[report.status] || "secondary"}`}>
                      {report.status}
                    </span>
                  </td>
                  <td>{format(new Date(report.created_at), "MMM d, yyyy")}</td>
                  <td>
                    <button
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => openReportModal(report)}
                    >
                      <i className="bi bi-eye"></i> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="card-footer bg-white border-0">
            <nav aria-label="Reports pagination">
              <ul className="pagination justify-content-center mb-0">
                <li className={`page-item ${pagination.page === 1 ? "disabled" : ""}`}>
                  <button
                    className="page-link"
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                  >
                    <i className="bi bi-chevron-left"></i>
                  </button>
                </li>
                {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                  let pageNum;
                  if (pagination.totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (pagination.page <= 3) {
                    pageNum = i + 1;
                  } else if (pagination.page >= pagination.totalPages - 2) {
                    pageNum = pagination.totalPages - 4 + i;
                  } else {
                    pageNum = pagination.page - 2 + i;
                  }
                  return (
                    <li key={pageNum} className={`page-item ${pagination.page === pageNum ? "active" : ""}`}>
                      <button className="page-link" onClick={() => handlePageChange(pageNum)}>
                        {pageNum}
                      </button>
                    </li>
                  );
                })}
                <li className={`page-item ${pagination.page === pagination.totalPages ? "disabled" : ""}`}>
                  <button
                    className="page-link"
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page === pagination.totalPages}
                  >
                    <i className="bi bi-chevron-right"></i>
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        )}
      </div>

      {selectedReport && (
        <div className="modal fade show" style={{ display: "block" }} tabIndex="-1">
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Report Details</h5>
                <button type="button" className="btn-close" onClick={closeReportModal}></button>
              </div>
              <div className="modal-body">
                <div className="row g-3 mb-4">
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Reporter</label>
                    <p className="mb-0">{selectedReport.reporter?.display_name} ({selectedReport.reporter?.email})</p>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Reported User</label>
                    <p className="mb-0">{selectedReport.reportedUser?.display_name} ({selectedReport.reportedUser?.email})</p>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Reason</label>
                    <p className="mb-0">{REASON_LABELS[selectedReport.reason] || selectedReport.reason}</p>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Session</label>
                    <p className="mb-0">{selectedReport.session?.session_title || "N/A"}</p>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Current Status</label>
                    <span className={`badge bg-${STATUS_COLORS[selectedReport.status] || "secondary"}`}>
                      {selectedReport.status}
                    </span>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Reported</label>
                    <p className="mb-0">{format(new Date(selectedReport.created_at), "MMM d, yyyy h:mm a")}</p>
                  </div>
                </div>

                <hr />

                <div className="mb-3">
                  <label className="form-label fw-bold">Description</label>
                  <p className="mb-0">{selectedReport.description || "No description provided"}</p>
                </div>

                <hr />

                <div className="mb-3">
                  <label htmlFor="resolutionNotes" className="form-label fw-bold">Resolution Notes</label>
                  <textarea
                    className="form-control"
                    id="resolutionNotes"
                    rows={3}
                    placeholder="Add resolution notes..."
                    defaultValue={selectedReport.resolution_notes || ""}
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-bold">Update Status</label>
                  <div className="btn-group w-100" role="group">
                    {["pending", "investigating", "resolved", "dismissed"].map((status) => (
                      <button
                        key={status}
                        type="button"
                        className={`btn ${selectedReport.status === status ? `bg-${STATUS_COLORS[status]}` : "btn-outline-" + STATUS_COLORS[status]}`}
                        onClick={() => updateReportStatus(selectedReport.id, status)}
                        disabled={updating || selectedReport.status === status}
                      >
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="modal-backdrop fade show" style={selectedReport ? {} : { display: "none" }} onClick={closeReportModal} />
    </div>
  );
}