"use client";
import Image from "@/components/ui/AppImage";
import Link from "next/link";
import "@/styles/pages/discover.css";
import DisplayContent from "@/components/DisplayContent";
import { useParams } from "next/navigation";
import { useState, useEffect, useContext } from "react";
import { mainContext } from "@/Contexts/mainContext";
import { getOne } from "@/services/govenorates/govenorates.service";
import { getAll as getPlaces } from "@/services/places/places.service";
import useTranslate from "@/Contexts/useTranslation";
import {
  FaMapMarkerAlt,
  FaCompass,
  FaArrowRight,
} from "react-icons/fa";

function PlacesComingSoon({ govName, t }) {
  const copy = t.sectionsTitles.governorate_coming_soon(govName);

  return (
    <section className="gov-coming-soon fluid-container" aria-live="polite">
      <div className="gcs-card">
        <span className="gcs-glow gcs-glow-1" aria-hidden="true" />
        <span className="gcs-glow gcs-glow-2" aria-hidden="true" />
        <span className="gcs-grid" aria-hidden="true" />

        <div className="gcs-visual" aria-hidden="true">
          <span className="gcs-ring gcs-ring-1" />
          <span className="gcs-ring gcs-ring-2" />
          <span className="gcs-ring gcs-ring-3" />
          <span className="gcs-orbit">
            <span className="gcs-dot" />
          </span>
          <span className="gcs-orbit gcs-orbit-reverse">
            <span className="gcs-dot gcs-dot-sm" />
          </span>
          <div className="gcs-pin">
            <FaMapMarkerAlt />
          </div>
          <span className="gcs-pin-shadow" />
        </div>

        <div className="gcs-content">
          <span className="gcs-badge">
            <span className="gcs-badge-dot" />
            {copy.badge}
          </span>
          <h2 className="gcs-title">{copy.title}</h2>
          <p className="gcs-desc">{copy.desc}</p>

          <ol className="gcs-steps">
            {copy.steps.map((step, i) => (
              <li key={step} className={`gcs-step gcs-step-${i + 1}`}>
                <span className="gcs-step-dot" />
                <span>{step}</span>
              </li>
            ))}
          </ol>

          <div className="gcs-actions">
            <Link href="/discover" className="main-button gcs-btn-primary">
              <FaCompass />
              <span>{copy.primaryCta}</span>
            </Link>
            <Link href="/places" className="gcs-btn-ghost">
              <span>{copy.secondaryCta}</span>
              <FaArrowRight className="gcs-arrow" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function PlacesCheckSkeleton() {
  return (
    <div className="fluid-container gov-check-skeleton">
      {[1, 2, 3].map((n) => (
        <div key={n} className="skeleton-card">
          <div className="skeleton-image shimmer" />
          <div className="skeleton-content">
            <div className="skeleton-line skeleton-title shimmer" />
            <div className="skeleton-line skeleton-text shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function GovernorateDetailsClient({ slug: propSlug }) {
  const t = useTranslate();
  const { locale } = useContext(mainContext);
  const params = useParams();
  const slug = propSlug || params?.slug;

  const [governorate, setgovernorate] = useState(null);
  const [loading, setLoading] = useState(true);
  // null = still checking, true / false = governorate has / has no places
  const [hasPlaces, setHasPlaces] = useState(null);
  const [placesCount, setPlacesCount] = useState(0);

  useEffect(() => {
    if (!slug) return;
    const GetSinglegovernorate = async () => {
      setLoading(true);
      try {
        const res = await getOne(slug);
        const gov = res?.data?.governorate || null;
        setgovernorate(gov);
      } catch (error) {
        console.log(error);
        setgovernorate(null);
      } finally {
        setLoading(false);
      }
    };
    GetSinglegovernorate();
  }, [slug]);

  const govId = governorate?.id || governorate?._id;

  // Quick check (first page) to know if this governorate has any places at all,
  // regardless of the filters the visitor may pick later.
  useEffect(() => {
    if (loading) return;
    if (!govId) {
      setHasPlaces(true); // fall back to the normal listing
      return;
    }
    let cancelled = false;
    setHasPlaces(null);
    getPlaces("", 1, 12, locale, "createdAt,desc", govId)
      .then((res) => {
        if (cancelled) return;
        const count = Math.max(res?.totalCount || 0, res?.places?.length || 0);
        setPlacesCount(count);
        setHasPlaces(count > 0);
      })
      .catch(() => {
        if (!cancelled) setHasPlaces(true);
      });
    return () => {
      cancelled = true;
    };
  }, [govId, loading, locale]);

  const govName =
    governorate?.translations?.[locale]?.name ||
    governorate?.name ||
    "";
  const govDesc =
    governorate?.translations?.[locale]?.desc ||
    governorate?.description ||
    governorate?.desc ||
    "";

  return (
    <div className="discover gov-details">
      <div className="hero-image-holder gov-hero fluid-container">
        {loading ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: "300px",
            }}
          >
            <p>{t.dashboard.forms.loading || "Loading..."}</p>
          </div>
        ) : (
          governorate && (
            <>
              <Image
                src={governorate?.image || "/images/dashboard-product-placeholder.svg"}
                fill sizes="100vw"
                alt={govName}
              />
              <div className="details column">
                <h3>{govName}</h3>
                <p>{govDesc}</p>
              </div>
            </>
          )
        )}
      </div>

      {/* Mobile only: name + description below the image instead of over it */}
      {!loading && governorate && (
        <div className="gov-intro title-holder pages container">
          <h2 className="main-title">
            <hr />
            {govName}
            <hr />
          </h2>
          {govDesc && <p className="gov-intro-desc">{govDesc}</p>}
        </div>
      )}

      {hasPlaces === null ? (
        <PlacesCheckSkeleton />
      ) : hasPlaces === false ? (
        <PlacesComingSoon govName={govName} t={t} />
      ) : (
        <>
          {/* Mobile only: section intro that leads into the places list */}
          <div className="gov-places-head container">
            <div className="gph-card">
              <span className="gph-icon">
                <FaMapMarkerAlt />
              </span>
              <div className="gph-text">
                <span className="gph-eyebrow">
                  {t.sectionsTitles.governorate_places(govName).eyebrow}
                </span>
                <h2 className="gph-title">
                  {t.sectionsTitles.governorate_places(govName).placesIn}
                </h2>
              </div>
            </div>
          </div>

          <div className="title-holder pages container gov-places-title">
            <h1 className="main-title">
              <hr />
              <span className="gov-title-full">
                {t.sectionsTitles.governorate_places(govName).mainTitle}
              </span>
              <span className="gov-title-short">
                {t.sectionsTitles.governorate_places(govName).shortTitle}
              </span>
              <hr />
            </h1>
            <p className="sub-title">
              {t.sectionsTitles.governorate_places(govName).subTitle}
            </p>
          </div>
          <DisplayContent
            type={"place"}
            isSharedData={true}
            shared={govId}
            compactToolbar={placesCount < 6}
          />
        </>
      )}
    </div>
  );
}
