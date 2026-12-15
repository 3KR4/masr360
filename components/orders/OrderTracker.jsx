"use client";
import React from "react";
import {
  FaReceipt,
  FaCircleCheck,
  FaTruckFast,
  FaHouse,
  FaBan,
  FaRotateLeft,
} from "react-icons/fa6";
import { TRACKER_STEPS, getTrackerIndex } from "./orderHelpers";

const STEP_ICONS = {
  placed: FaReceipt,
  confirmed: FaCircleCheck,
  shipped: FaTruckFast,
  delivered: FaHouse,
};

/**
 * Order progress: Placed -> Confirmed -> On the way -> Delivered.
 * Cancelled / returned orders show a single ended banner instead.
 */
export default function OrderTracker({ statusKey, labels = {}, endedText, compact = false }) {
  const ended = statusKey === "cancelled" || statusKey === "returned";

  if (ended) {
    const Icon = statusKey === "returned" ? FaRotateLeft : FaBan;
    return (
      <div className={`order-tracker is-ended ${compact ? "is-compact" : ""}`}>
        <span className="order-tracker__ended-icon">
          <Icon />
        </span>
        <span className="order-tracker__ended-text">{endedText}</span>
      </div>
    );
  }

  const current = getTrackerIndex(statusKey);
  const progress = (current / (TRACKER_STEPS.length - 1)) * 100;

  return (
    <div
      className={`order-tracker ${compact ? "is-compact" : ""}`}
      style={{ "--track-progress": `${progress}%` }}
    >
      <div className="order-tracker__rail" aria-hidden="true">
        <span className="order-tracker__fill" />
      </div>
      <ol className="order-tracker__steps">
        {TRACKER_STEPS.map((step, index) => {
          const Icon = STEP_ICONS[step];
          const state =
            index < current || statusKey === "delivered"
              ? "done"
              : index === current
                ? "current"
                : "upcoming";
          return (
            <li key={step} className={`order-tracker__step is-${state}`}>
              <span className="order-tracker__dot">
                <Icon />
              </span>
              <span className="order-tracker__label">{labels[step] || step}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
