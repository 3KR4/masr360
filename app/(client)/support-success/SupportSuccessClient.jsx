"use client";
import React, { Suspense, useContext } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  FaCheck,
  FaHeadset,
  FaHome,
  FaArrowRight,
  FaArrowLeft,
  FaListUl,
} from "react-icons/fa";
import { mainContext } from "@/Contexts/mainContext";
import { useAuth } from "@/Contexts/AuthContext";
import useTranslate from "@/Contexts/useTranslation";
import "@/styles/pages/order-success.css";
import Host from "@/components/cast/Host";

function SupportSuccessContent() {
  const { locale } = useContext(mainContext);
  const { isAuthenticated } = useAuth();
  const t = useTranslate();
  const searchParams = useSearchParams();
  const ticketId = searchParams.get("ticketId");
  const isAr = locale === "AR";

  return (
    <div className="order-success-wrapper container">
      <div className="order-success-card">
        <div className="order-success-icon-wrap">
          <div className="order-success-ring" />
          <Host spot="supportSent" />
          <span className="order-success-tick">
            <FaCheck aria-hidden="true" />
          </span>
        </div>

        <h1 className="order-success-title">
          {isAr ? "تم استلام رسالتك بنجاح!" : "Support Ticket Received!"}
        </h1>

        <p className="order-success-desc">
          {isAr
            ? "شكراً لتواصلك مع M360! تم استلام شكواك / استفسارك بنجاح وسيقوم فريق الدعم الفني بمراجعتها والتواصل معك عبر وسيلة الاتصال التي حددتها في أقرب وقت."
            : "Thank you for contacting M360! Your ticket has been received and our support team will review it and get in touch with you via your chosen contact method shortly."}
        </p>

        {ticketId && (
          <div className="order-success-badge-container">
            <span>{isAr ? "رقم التذكرة:" : "Ticket Reference:"}</span>
            <strong>#{String(ticketId).slice(-8).toUpperCase()}</strong>
          </div>
        )}

        <div className="order-success-actions">
          {isAuthenticated ? (
            <>
              <Link
                href="/support?tab=my_tickets"
                className="btn-success-primary"
              >
                <FaListUl />
                <span>{isAr ? "رؤية قائمة التذاكر" : "View Tickets List"}</span>
              </Link>

              <Link href="/" className="btn-success-secondary">
                <FaHome />
                <span>{isAr ? "العودة للهوم" : "Back to Home"}</span>
                {isAr ? <FaArrowLeft size={12} /> : <FaArrowRight size={12} />}
              </Link>
            </>
          ) : (
            <>
              <Link href="/support" className="btn-success-primary">
                <FaHeadset />
                <span>{isAr ? "إرسال طلب آخر" : "Submit Another Ticket"}</span>
              </Link>

              <Link href="/" className="btn-success-secondary">
                <FaHome />
                <span>{isAr ? "العودة للهوم" : "Back to Home"}</span>
                {isAr ? <FaArrowLeft size={12} /> : <FaArrowRight size={12} />}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SupportSuccessClient() {
  return (
    <Suspense
      fallback={
        <div className="order-success-wrapper container">
          <div className="loader" style={{ margin: "60px auto" }} />
        </div>
      }
    >
      <SupportSuccessContent />
    </Suspense>
  );
}
