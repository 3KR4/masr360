"use client";
import React from "react";
import useTranslate from "@/Contexts/useTranslation";
import { FaQuestionCircle, FaExpand } from "react-icons/fa";
import { formatCredits } from "@/utils/credits";

function QuestionsSubmitsWidget({ entries, loading, onFullscreen }) {
  const t = useTranslate();

  if (loading) {
    return (
      <div className="analytics-card">
        <h3 className="analytics-card-title">{t.analytics?.questionsSubmits || "Questions Submits"}</h3>
        <div className="analytics-table-skeleton">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton-row" />
          ))}
        </div>
      </div>
    );
  }

  const rows = entries?.entries || entries || [];

  return (
    <div className="analytics-card">
      <div className="analytics-card-header">
        <div className="analytics-card-title-wrap" onClick={onFullscreen}>
          <h3 className="analytics-card-title"><FaQuestionCircle /> {t.analytics?.questionsSubmits || "Questions Submits"}</h3>
        </div>
        <div className="analytics-fullscreen-group" onClick={onFullscreen}>
          <span className="analytics-total-badge">{entries?.total ?? 0}</span>
          <button className="analytics-fullscreen-btn" title="Fullscreen">
            <FaExpand />
          </button>
        </div>
      </div>
      <div className="analytics-table-wrap">
        <table className="analytics-table">
          <thead>
            <tr>
              <th>{t.analytics?.name || "Name"}</th>
              <th>{t.analytics?.email || "Email"}</th>
              <th className="analytics-cell-center">{t.analytics?.credits || "Credits"}</th>
              <th className="analytics-cell-center">{t.analytics?.date || "Date"}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="analytics-empty">{t.analytics?.noData || "No data available"}</td>
              </tr>
            ) : (
              rows.slice(0, 7).map((r, i) => (
                <tr key={r.email || i}>
                  <td>{r.name || "-"}</td>
                  <td className="analytics-cell-mono">{r.email}</td>
                  <td className="analytics-cell-center">{formatCredits(r.totalCredits)}</td>
                  <td className="analytics-cell-center">
                    {r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : "-"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default QuestionsSubmitsWidget;
