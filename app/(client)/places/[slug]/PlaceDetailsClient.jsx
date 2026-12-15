"use client";
import { useContext, useState, useEffect, useMemo, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import "@/styles/pages/place-details.css";
import { mainContext } from "@/Contexts/mainContext";
import { useNotification } from "@/Contexts/NotificationContext";
import useFavoriet from "@/hooks/client/useFavoriet";
import useTranslate from "@/Contexts/useTranslation";
import { getOne, getAll as getPlaces } from "@/services/places/places.service";
import {
  pickName,
  pickDesc,
  govOf,
  govIdOf,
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
  FaTicket,
  FaLayerGroup,
  FaCompass,
  FaDiamondTurnRight,
  FaIdCard,
  FaPassport,
  FaUserGraduate,
  FaUser,
  FaPersonCane,
  FaCircleInfo,
  FaGift,
} from "react-icons/fa6";

/* ---------------------------------------------------------------- tickets */

const priceFormatter = new Intl.NumberFormat("en-EG", { maximumFractionDigits: 2 });
const fmt = (n) => priceFormatter.format(Number(n) || 0);

/** Flattens every ticket shape the API sends into one list of rows. */
function buildTicketRows(tickets, p) {
  if (!tickets || tickets.type === "free") return { kind: "free", rows: [] };
  const pr = tickets.prices || {};
  switch (tickets.type) {
    case "static":
      return {
        kind: "single",
        rows: [{ key: "entry", label: p.entryTicket, icon: FaTicket, price: pr.staticPrice }],
      };
    case "pricePerAge": {
      const a = pr.pricePerAge || {};
      return {
        kind: "single",
        rows: [
          { key: "students", label: p.students, icon: FaUserGraduate, price: a.children },
          { key: "adults", label: p.adults, icon: FaUser, price: a.adults },
          { key: "seniors", label: p.seniors, icon: FaPersonCane, price: a.seniors },
        ],
      };
    }
    case "pricePerRegion": {
      const r = pr.pricePerRegion || {};
      return {
        kind: "region",
        rows: [{ key: "entry", label: p.entryTicket, icon: FaTicket, egyptian: r.egyptian, foreign: r.foreign }],
      };
    }
    case "ageAndRegion": {
      const g = pr.ageAndRegion || {};
      return {
        kind: "region",
        rows: [
          { key: "students", label: p.students, icon: FaUserGraduate, ...(g.students || {}) },
          { key: "adults", label: p.adults, icon: FaUser, ...(g.adults || {}) },
          { key: "seniors", label: p.seniors, icon: FaPersonCane, ...(g.seniors || {}) },
        ],
      };
    }
    default:
      return { kind: "free", rows: [] };
  }
}

function lowestPrice(ticketInfo) {
  const all = [];
  ticketInfo.rows.forEach((r) => {
    [r.price, r.egyptian, r.foreign].forEach((v) => {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) all.push(n);
    });
  });
  return all.length ? Math.min(...all) : null;
}

function TicketsCard({ info, p }) {
  const [region, setRegion] = useState("egyptian");

  if (info.kind === "free") {
    return (
      <div className="pp-tickets is-free">
        <div className="pp-free-icon">
          <FaGift />
        </div>
        <div>
          <h3>{p.freeEntry}</h3>
          <p>{p.freeEntryDesc}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pp-tickets">
      <div className="pp-tickets-head">
        <span className="pp-icon-badge">
          <FaTicket />
        </span>
        <div>
          <h3>{p.ticketsTitle}</h3>
          <span className="pp-muted">{p.perPerson}</span>
        </div>
      </div>

      {info.kind === "region" && (
        <div className="pp-segment" role="tablist" aria-label={p.ticketsTitle} data-active={region}>
          <span className="pp-segment-thumb" aria-hidden="true" />
          <button
            type="button"
            role="tab"
            aria-selected={region === "egyptian"}
            className={region === "egyptian" ? "active" : ""}
            onClick={() => setRegion("egyptian")}
          >
            <FaIdCard /> {p.egyptian}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={region === "foreign"}
            className={region === "foreign" ? "active" : ""}
            onClick={() => setRegion("foreign")}
          >
            <FaPassport /> {p.foreigner}
          </button>
        </div>
      )}

      <ul className="pp-ticket-rows">
        {info.rows.map((row, i) => {
          const Icon = row.icon;
          const value = info.kind === "region" ? row[region] : row.price;
          return (
            <li key={row.key} style={{ "--i": i }}>
              <span className="pp-ticket-label">
                <Icon />
                {row.label}
              </span>
              <span className="pp-ticket-price" key={`${row.key}-${region}`}>
                <strong>{fmt(value)}</strong>
                <small>{p.currency}</small>
              </span>
            </li>
          );
        })}
      </ul>

      <p className="pp-note">
        <FaCircleInfo />
        {p.ticketsNote}
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- page */

export default function PlaceDetailsClient({ slug: propSlug }) {
  const t = useTranslate();
  const p = t.singelPages.placePage;
  const { locale } = useContext(mainContext);
  const { addNotification } = useNotification();
  const { toggleItem, isFavorited } = useFavoriet();
  const params = useParams();
  const slug = propSlug || params?.slug;
  const pageRef = useRef(null);

  const [place, setPlace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState(null);
  const [favOverride, setFavOverride] = useState(null);
  const [favBusy, setFavBusy] = useState(false);

  useHeaderOffset(pageRef, loading);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setFavOverride(null);
    getOne(slug)
      .then((res) => !cancelled && setPlace(res?.data?.place || null))
      .catch((err) => {
        console.error(err);
        if (!cancelled) setPlace(null);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const placeId = place?.id || place?._id;
  const govId = govIdOf(place);
  const related = useRelated(getPlaces, "places", govId, placeId, locale);

  const placeName = pickName(place, locale);
  const placeDesc = pickDesc(place, locale);
  const placeGov = pickName(govOf(place), locale) || place?.governorateName || "";
  const categoryName =
    place?.category && typeof place.category === "object" ? pickName(place.category, locale) : "";
  const images = useMemo(() => (place?.images || []).filter(Boolean), [place]);
  const ticketInfo = useMemo(() => buildTicketRows(place?.tickets, p), [place, p]);
  const minPrice = lowestPrice(ticketInfo);
  const isFree = ticketInfo.kind === "free";
  const favorited = favOverride ?? (placeId ? isFavorited("Place", placeId) : false);
  const mapsUrl = getMapsUrl(place, placeName, placeGov);
  const handleShare = useShare(placeName, addNotification, p.linkCopied);

  const tabs = useMemo(
    () =>
      [
        { id: "overview", label: p.overview },
        { id: "tickets", label: p.tickets },
        images.length > 0 && { id: "photos", label: p.photos },
        { id: "location", label: p.location },
      ].filter(Boolean),
    [p, images.length]
  );
  const [activeTab, goTo] = useScrollSpy(tabs, !loading && !!place);

  const handleFavorite = async () => {
    if (!placeId || favBusy) return;
    setFavBusy(true);
    try {
      const res = await toggleItem("Place", placeId);
      if (res !== false) setFavOverride(!favorited);
    } finally {
      setFavBusy(false);
    }
  };

  if (loading) return <DetailsSkeleton />;
  if (!place) {
    return (
      <DetailsEmpty
        pageRef={pageRef}
        title={p.notFoundTitle}
        desc={p.notFoundDesc}
        backHref="/places"
        backLabel={p.backToPlaces}
      />
    );
  }

  const priceText = isFree
    ? p.freeEntry
    : minPrice != null
      ? `${p.from} ${fmt(minPrice)} ${p.currency}`
      : "—";

  return (
    <div className="place-page" ref={pageRef}>
      <DetailsHero
        images={images}
        title={placeName}
        breadcrumb={[
          { name: t.sideNav.places, href: "/places" },
          { name: placeName, href: "" },
        ]}
        chips={[
          placeGov && { icon: FaLocationDot, label: placeGov, href: govId ? `/discover/${govId}` : "/discover" },
          categoryName && { icon: FaLayerGroup, label: categoryName },
        ].filter(Boolean)}
        pill={
          isFree ? (
            <>
              <FaGift /> {p.freeEntry}
            </>
          ) : minPrice != null ? (
            <>
              <FaTicket />
              <span>
                {p.from} <strong>{fmt(minPrice)}</strong> {p.currency}
              </span>
            </>
          ) : null
        }
        primary={{ href: mapsUrl, label: p.directions, icon: <FaDiamondTurnRight /> }}
        favorite={{
          on: favorited,
          busy: favBusy,
          onToggle: handleFavorite,
          labelOn: p.saved,
          labelOff: p.favorite,
        }}
        onShare={handleShare}
        onOpenGallery={setLightbox}
        paused={lightbox !== null}
        p={p}
      />

      <SectionTabs tabs={tabs} active={activeTab} onPick={goTo} label={placeName} />

      <div className="pp-layout container">
        <AboutCard
          eyebrow={p.aboutEyebrow}
          heading={p.aboutTitle}
          name={placeName}
          desc={placeDesc}
          p={p}
          facts={[
            placeGov && { icon: FaLocationDot, label: p.governorate, value: placeGov },
            categoryName && { icon: FaLayerGroup, label: p.category, value: categoryName },
            { icon: FaTicket, label: p.entry, value: priceText },
            images.length > 0 && { icon: FaImages, label: p.photos, value: images.length },
          ].filter(Boolean)}
        />

        <aside id="pp-tickets" className="pp-aside">
          <div className="pp-card pp-aside-card">
            <TicketsCard info={ticketInfo} p={p} />
            <div className="pp-aside-actions">
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="main-button pp-btn-primary">
                <FaDiamondTurnRight />
                <span>{p.directions}</span>
              </a>
              {govId && (
                <Link href={`/discover/${govId}`} className="pp-btn-ghost">
                  <FaCompass />
                  <span>{p.exploreGov(placeGov)}</span>
                </Link>
              )}
            </div>
          </div>
        </aside>

        <GallerySection images={images} name={placeName} onOpen={setLightbox} p={p} />

        <LocationSection
          name={placeName}
          gov={placeGov}
          mapsUrl={mapsUrl}
          iframeSrc={getMapIframe(place, placeName, placeGov)}
          onShare={handleShare}
          notify={addNotification}
          p={p}
        />
      </div>

      <RelatedRail
        items={related}
        type="place"
        eyebrow={p.moreSub}
        title={p.moreIn(placeGov)}
        seeAllHref={govId ? `/discover/${govId}` : "/places"}
        p={p}
      />

      {lightbox !== null && images.length > 0 && (
        <Lightbox
          images={images}
          index={lightbox}
          onChange={setLightbox}
          onClose={() => setLightbox(null)}
          title={placeName}
          p={p}
        />
      )}
    </div>
  );
}
