"use client";
import { useContext, useState, useEffect, useMemo, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import "@/styles/pages/place-details.css";
import { mainContext } from "@/Contexts/mainContext";
import { useNotification } from "@/Contexts/NotificationContext";
import useTranslate from "@/Contexts/useTranslation";
import { getOne, getAll as getNights } from "@/services/nights/nights.service";
import {
  pickName,
  pickDesc,
  govOf,
  govIdOf,
  extractImageList,
  getMapsUrl,
  getMapIframe,
  useShare,
  useHeaderOffset,
  useScrollSpy,
  useRelated,
  Lightbox,
  DetailsSkeleton,
  DetailsEmpty,
  DetailsHero,
  SectionTabs,
  AboutCard,
  GallerySection,
  LocationSection,
  RelatedRail,
} from "@/components/details/DetailsKit";
import {
  FaLocationDot,
  FaImages,
  FaLayerGroup,
  FaCompass,
  FaDiamondTurnRight,
  FaMoon,
  FaStar,
  FaRegStar,
  FaStarHalfStroke,
} from "react-icons/fa6";

function unwrapNightResponse(data) {
  return data?.night || data?.data?.night || data?.data || data;
}

function Stars({ value }) {
  return (
    <span className="pp-stars" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) =>
        value >= i ? (
          <FaStar key={i} />
        ) : value >= i - 0.5 ? (
          <FaStarHalfStroke key={i} className="pp-flip-rtl" />
        ) : (
          <FaRegStar key={i} />
        )
      )}
    </span>
  );
}

export default function NightDetailsClient({ slug: propSlug }) {
  const t = useTranslate();
  const p = useMemo(
    () => ({ ...t.singelPages.placePage, ...t.singelPages.nightPage }),
    [t]
  );
  const { locale } = useContext(mainContext);
  const { addNotification } = useNotification();
  const params = useParams();
  const slug = propSlug || params?.slug;
  const pageRef = useRef(null);

  const [night, setNight] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState(null);

  useHeaderOffset(pageRef, loading);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    getOne(slug)
      .then((res) => !cancelled && setNight(unwrapNightResponse(res?.data) || null))
      .catch((err) => {
        console.error("Failed to fetch night:", err);
        if (!cancelled) setNight(null);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const nightId = night?._id || night?.id;
  const govId = govIdOf(night);
  const related = useRelated(getNights, "nights", govId, nightId, locale);

  const name = pickName(night, locale);
  const desc = pickDesc(night, locale);
  const gov = pickName(govOf(night), locale) || night?.governorateName || "";
  const category = night?.category && typeof night.category === "object" ? night.category : null;
  const categoryName = category ? pickName(category, locale) : "";
  const categoryEmoji = category?.icon || "";
  const images = useMemo(() => extractImageList(night), [night]);
  const rating = Number(night?.avgRating ?? night?.rate ?? 0) || 0;
  const reviewsCount = Number(night?.reviewsCount ?? 0) || 0;
  const mapsUrl = getMapsUrl(night, name, gov);
  const handleShare = useShare(name, addNotification, p.linkCopied);

  const tabs = useMemo(
    () =>
      [
        { id: "overview", label: p.overview },
        { id: "details", label: p.detailsTab },
        images.length > 0 && { id: "photos", label: p.photos },
        { id: "location", label: p.location },
      ].filter(Boolean),
    [p, images.length]
  );
  const [activeTab, goTo] = useScrollSpy(tabs, !loading && !!night);

  if (loading) return <DetailsSkeleton />;
  if (!night) {
    return (
      <DetailsEmpty
        pageRef={pageRef}
        title={p.notFoundTitle}
        desc={p.notFoundDesc}
        backHref="/nights"
        backLabel={p.backTo}
      />
    );
  }

  const ratingText = reviewsCount > 0 ? `${rating.toFixed(1)} · ${p.reviews(reviewsCount)}` : p.noReviews;

  return (
    <div className="place-page" ref={pageRef}>
      <DetailsHero
        images={images}
        title={name}
        breadcrumb={[
          { name: t.sectionsTitles.masr_nights.title, href: "/nights" },
          { name, href: "" },
        ]}
        chips={[
          gov && { icon: FaLocationDot, label: gov, href: govId ? `/discover/${govId}` : "/discover" },
          categoryName && { emoji: categoryEmoji, icon: categoryEmoji ? null : FaLayerGroup, label: categoryName },
        ].filter(Boolean)}
        pill={
          reviewsCount > 0 ? (
            <>
              <FaStar />
              <span>
                <strong>{rating.toFixed(1)}</strong> ({reviewsCount})
              </span>
            </>
          ) : categoryName ? (
            <>
              {categoryEmoji ? <span aria-hidden="true">{categoryEmoji}</span> : <FaMoon />}
              <span>{categoryName}</span>
            </>
          ) : (
            <>
              <FaMoon />
              <span>{p.nightOut}</span>
            </>
          )
        }
        primary={{ href: mapsUrl, label: p.directions, icon: <FaDiamondTurnRight /> }}
        onShare={handleShare}
        onOpenGallery={setLightbox}
        paused={lightbox !== null}
        p={p}
      />

      <SectionTabs tabs={tabs} active={activeTab} onPick={goTo} label={name} />

      <div className="pp-layout container">
        <AboutCard
          eyebrow={p.aboutEyebrow}
          heading={p.aboutTitle}
          name={name}
          desc={desc}
          p={p}
          facts={[
            gov && { icon: FaLocationDot, label: p.governorate, value: gov },
            categoryName && {
              emoji: categoryEmoji,
              icon: categoryEmoji ? null : FaLayerGroup,
              label: p.type,
              value: categoryName,
            },
            { icon: FaStar, label: p.rating, value: reviewsCount > 0 ? rating.toFixed(1) : "—" },
            images.length > 0 && { icon: FaImages, label: p.photos, value: images.length },
          ].filter(Boolean)}
        />

        <aside id="pp-details" className="pp-aside">
          <div className="pp-card pp-aside-card">
            <div className="pp-tickets">
              <div className="pp-tickets-head">
                <span className="pp-icon-badge">
                  <FaMoon />
                </span>
                <div>
                  <h3>{p.glanceTitle}</h3>
                  <span className="pp-muted">{p.glanceSub}</span>
                </div>
              </div>

              <div className="pp-rating-box">
                <strong>{reviewsCount > 0 ? rating.toFixed(1) : "—"}</strong>
                <div>
                  <Stars value={rating} />
                  <span className="pp-muted">{ratingText}</span>
                </div>
              </div>

              <ul className="pp-ticket-rows">
                {categoryName && (
                  <li style={{ "--i": 0 }}>
                    <span className="pp-ticket-label">
                      <FaLayerGroup />
                      {p.type}
                    </span>
                    <span className="pp-row-value">
                      {categoryEmoji && <span aria-hidden="true">{categoryEmoji}</span>} {categoryName}
                    </span>
                  </li>
                )}
                {gov && (
                  <li style={{ "--i": 1 }}>
                    <span className="pp-ticket-label">
                      <FaLocationDot />
                      {p.governorate}
                    </span>
                    <span className="pp-row-value">{gov}</span>
                  </li>
                )}
              </ul>
            </div>

            <div className="pp-aside-actions">
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="main-button pp-btn-primary">
                <FaDiamondTurnRight />
                <span>{p.directions}</span>
              </a>
              <Link href="/nights" className="pp-btn-ghost">
                <FaCompass />
                <span>{p.exploreAll}</span>
              </Link>
            </div>
          </div>
        </aside>

        <GallerySection images={images} name={name} onOpen={setLightbox} p={p} />

        <LocationSection
          name={name}
          gov={gov}
          mapsUrl={mapsUrl}
          iframeSrc={getMapIframe(night, name, gov)}
          onShare={handleShare}
          notify={addNotification}
          p={p}
        />
      </div>

      <RelatedRail
        items={related}
        type="night"
        eyebrow={p.moreSub}
        title={p.moreIn(gov)}
        seeAllHref="/nights"
        p={p}
      />

      {lightbox !== null && images.length > 0 && (
        <Lightbox
          images={images}
          index={lightbox}
          onChange={setLightbox}
          onClose={() => setLightbox(null)}
          title={name}
          p={p}
        />
      )}
    </div>
  );
}
