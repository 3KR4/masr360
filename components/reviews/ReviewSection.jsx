"use client";
/**
 * Product reviews (/marketplace/[slug]). Two columns: the rating overview,
 * sticky while you scroll, and next to it writing / editing your review and
 * the reviews themselves. Styled with the details pages
 * (styles/pages/product-details.css, under .product-page).
 */
import React, {
  useContext,
  useMemo,
  useState,
  useCallback,
  useEffect,
} from "react";
import Rating from "@mui/material/Rating";
import StarRating from "@/components/ui/StarRating";
import "@/styles/components/reviews.css";
import {
  FaStar,
  FaRegCommentDots,
  FaLock,
  FaPen,
  FaTrashCan,
  FaXmark,
} from "react-icons/fa6";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import { useAuth } from "@/Contexts/AuthContext";
import {
  normalizeReview,
  computeReviewsOverview,
} from "@/services/normalizers/productNormalizer";
import {
  getReviews,
  deleteReview,
  updateReview,
} from "@/services/reviews/reviews.service";
import Review from "./Review";
import Pagination from "@/components/settings/Pagination";
import { createPortal } from "react-dom";
import DeleteConfirmModal from "@/components/dashboard/DeleteConfirmModal";

const LIMIT = 5;

function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

/** a stable brand tint per reviewer */
const AVATAR_TINTS = 5;
const tintOf = (name = "") => {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  return Math.abs(h) % AVATAR_TINTS;
};

/**
 * rating / reviewsCount: the product's public stats (shown to everyone, even
 * before the reviews themselves load, and to guests, who can't read them).
 */
export default function ReviewSection({
  productId,
  rating = 0,
  reviewsCount = 0,
  onReviewAdded,
}) {
  const t = useTranslate();
  const p = t.singelPages.productPage;
  const { screenSize, locale } = useContext(mainContext);
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const dateLocale = locale === "AR" ? "ar-EG" : "en-US";

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const [editRate, setEditRate] = useState(0);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  // the write-a-review form opens on demand
  const [formOpen, setFormOpen] = useState(false);

  const fetchReviews = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    try {
      const result = await getReviews({
        type: "Product",
        targetId: productId,
        sort: "createdAt,desc",
        page,
        limit: LIMIT,
      });
      setReviews(result.reviews || []);
      setTotal(result.total || 0);
    } catch (err) {
      console.error("Failed to fetch reviews:", err);
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [productId, page]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  useEffect(() => {
    setPage(1);
  }, [productId]);

  const normalizedReviews = useMemo(
    () => reviews.map(normalizeReview),
    [reviews],
  );
  const overview = useMemo(() => computeReviewsOverview(reviews), [reviews]);
  const hasReviews = reviews.length > 0;
  // every review is on this page → the star breakdown is exact
  const allLoaded = hasReviews && page === 1 && total <= LIMIT;

  const count = Math.max(Number(reviewsCount) || 0, total);
  const score = allLoaded
    ? overview.finalRate
    : Number(rating) || overview.finalRate || 0;

  const reviewFormCb = () => {
    fetchReviews();
    if (onReviewAdded) onReviewAdded();
  };

  // same confirm dialog as the dashboard (components/dashboard/DeleteConfirmModal)
  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteReview(toDelete.id);
      setToDelete(null);
      fetchReviews();
      if (onReviewAdded) onReviewAdded();
    } catch (err) {
      console.error("Failed to delete review:", err);
    } finally {
      setDeleting(false);
    }
  };

  const startEdit = (review) => {
    setEditingId(review.id);
    setEditRate(review.rate);
    setEditTitle(review.title);
    setEditDesc(review.text);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditRate(0);
    setEditTitle("");
    setEditDesc("");
  };

  const handleSaveEdit = async (reviewId) => {
    if (!editRate || !editTitle.trim() || !editDesc.trim()) return;
    setSaving(true);
    try {
      await updateReview(reviewId, {
        rate: editRate,
        title: editTitle.trim(),
        desc: editDesc.trim(),
      });
      setEditingId(null);
      fetchReviews();
      if (onReviewAdded) onReviewAdded();
    } catch (err) {
      console.error("Failed to update review:", err);
    } finally {
      setSaving(false);
    }
  };

  const handlePageChange = ({ selected }) => {
    setPage(selected + 1);
  };

  const guestWithReviews = !authLoading && !isAuthenticated && count > 0;
  const formId = `pd-rv-form-${productId}`;

  const ratingCard = (
    <div className="pp-card pd-rv-overview">
      <div className="pd-rv-score">
        <strong>{count > 0 ? score.toFixed(1) : "—"}</strong>
        <div>
          {count > 0 && <StarRating value={score} size={28} />}
          <span>{count > 0 ? p.basedOn(count) : p.noReviews}</span>
        </div>
      </div>

      {allLoaded && (
        <ul className="pd-rv-bars">
          {[5, 4, 3, 2, 1].map((star, i) => {
            const n = overview.rates[star] || 0;
            const pct = overview.totalReviews
              ? Math.round((n / overview.totalReviews) * 100)
              : 0;
            return (
              <li key={star} style={{ "--i": i }} className={n ? "has" : ""}>
                <span className="pd-rv-bar-label">
                  {star} <FaStar />
                </span>
                <span
                  className="pd-rv-bar"
                  aria-label={`${p.starsOf(star)}: ${pct}%`}
                >
                  <span style={{ "--w": `${pct}%` }} />
                </span>
                <span className="pd-rv-bar-pct">{n}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  return (
    <section id="pp-reviews" className="pd-reviews">
      <div className="pp-section-head">
        <div>
          <span className="pp-eyebrow">{p.reviewsEyebrow}</span>
          <h2 className="pp-h2">{p.reviewsTitle}</h2>
        </div>
      </div>

      <div className="pd-rv-layout">
        <aside className="pd-rv-aside">{ratingCard}</aside>

        <div className="pd-rv-main">
          <div className={`pp-card pd-rv-compose ${formOpen ? "is-open" : ""}`}>
            <span className="pp-icon-badge" aria-hidden="true">
              <FaPen />
            </span>
            <div className="pd-rv-compose-text">
              <strong>{p.writeReview}</strong>
              <span>{p.writeSub}</span>
            </div>
            <button
              type="button"
              className={`main-button pd-rv-write ${formOpen ? "is-open" : ""}`}
              onClick={() => setFormOpen((v) => !v)}
              aria-expanded={formOpen}
              aria-controls={formId}
            >
              {formOpen ? <FaXmark /> : <FaPen />}
              <span>{formOpen ? p.closeForm : p.writeReview}</span>
            </button>
          </div>

          {formOpen && productId && (
            <div className="pd-rv-form" id={formId}>
              <Review productId={productId} onReviewAdded={reviewFormCb} />
            </div>
          )}

          {loading ? (
            <div className="pd-rv-list">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="pp-card pd-rv-card is-loading"
                  aria-hidden="true"
                >
                  <div className="pp-line pp-shimmer w-30" />
                  <div className="pp-line pp-shimmer w-60 tall" />
                  <div className="pp-line pp-shimmer" />
                  <div className="pp-line pp-shimmer w-80" />
                </div>
              ))}
              <span className="sr-only">{p.loadingReviews}</span>
            </div>
          ) : guestWithReviews && !hasReviews ? (
            <div className="pd-rv-note">
              <FaLock />
              <span>{p.readReviewsLogin}</span>
            </div>
          ) : !hasReviews ? (
            !formOpen && (
              <div className="pd-rv-note is-empty">
                <FaRegCommentDots />
                <span>
                  <strong>{p.noReviewsTitle}</strong> {p.noReviewsSub}
                </span>
              </div>
            )
          ) : (
            <div className="pd-rv-list">
              {normalizedReviews.map((x, i) => {
                const isOwner =
                  user && (user._id === x.userId || user.id === x.userId);
                const isEditing = editingId === x.id;

                return (
                  <article
                    className="pp-card pd-rv-card"
                    key={x.id}
                    style={{ "--i": i }}
                  >
                    {isEditing ? (
                      <div className="pd-rv-edit">
                        <Rating
                          name="edit-rating"
                          value={editRate}
                          onChange={(_, v) => setEditRate(v)}
                          sx={{ color: "var(--main-color)", fontSize: "28px" }}
                        />
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          aria-label={p.reviewTitle}
                          placeholder={p.reviewTitle}
                        />
                        <textarea
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          rows={4}
                          aria-label={p.reviewText}
                          placeholder={p.reviewText}
                        />
                        <div className="pd-rv-edit-actions">
                          <button
                            type="button"
                            className="main-button"
                            onClick={() => handleSaveEdit(x.id)}
                            disabled={
                              saving ||
                              !editRate ||
                              !editTitle.trim() ||
                              !editDesc.trim()
                            }
                          >
                            {saving ? "…" : p.saveEdit}
                          </button>
                          <button
                            type="button"
                            className="pp-btn-ghost sm"
                            onClick={cancelEdit}
                          >
                            {p.cancel}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="pd-rv-card-top">
                          <StarRating value={x.rate} size={24} />
                          <time dateTime={x.date}>
                            {new Date(x.date).toLocaleDateString(dateLocale, {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </time>
                        </div>
                        {x.title && <h4 className="pd-rv-title">{x.title}</h4>}
                        {x.text && <p className="pd-rv-text">{x.text}</p>}
                      </>
                    )}

                    <div className="pd-rv-author">
                      <span
                        className={`pd-rv-avatar tint-${tintOf(x.fullName)}`}
                        aria-hidden="true"
                      >
                        {getInitials(x.fullName)}
                      </span>
                      <span className="pd-rv-name">{x.fullName}</span>
                      {isOwner && !isEditing && (
                        <span className="pd-rv-actions">
                          <button
                            type="button"
                            onClick={() => startEdit(x)}
                            aria-label={p.edit}
                            title={p.edit}
                          >
                            <FaPen />
                          </button>
                          <button
                            type="button"
                            className="is-danger"
                            onClick={() => setToDelete(x)}
                            aria-label={p.delete}
                            title={p.delete}
                          >
                            <FaTrashCan />
                          </button>
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          {!loading && total > LIMIT && (
            <div className="pd-rv-pages">
              <Pagination
                pageCount={Math.ceil(total / LIMIT)}
                screenSize={screenSize}
                onPageChange={handlePageChange}
                forcePage={page - 1}
              />
            </div>
          )}
        </div>
      </div>

      {/* portalled: an animated (transformed) ancestor would trap a fixed overlay */}
      {toDelete &&
        createPortal(
          <DeleteConfirmModal
            isOpen={Boolean(toDelete)}
            onClose={() => setToDelete(null)}
            onConfirm={confirmDelete}
            loading={deleting}
            title={locale === "AR" ? "حذف التقييم" : "Delete review"}
            message={
              t.singelPages.confirm_delete ||
              (locale === "AR"
                ? "متأكد إنك عايز تحذف التقييم ده؟ مش هتقدر ترجعه تاني."
                : "Are you sure you want to delete this review? This can't be undone.")
            }
            itemName={toDelete?.title || ""}
          />,
          document.body,
        )}
    </section>
  );
}
