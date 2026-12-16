"use client";
import { useContext, useState, useEffect, useMemo, useRef } from "react";
import { useParams } from "next/navigation";
import "@/styles/pages/place-details.css";
import { mainContext } from "@/Contexts/mainContext";
import { useNotification } from "@/Contexts/NotificationContext";
import useTranslate from "@/Contexts/useTranslation";
import { getOne, getAll as getEvents } from "@/services/events/events.service";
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
  FaDiamondTurnRight,
  FaCalendarDays,
  FaCalendarPlus,
  FaHourglassHalf,
  FaPlay,
  FaFlagCheckered,
  FaClock,
} from "react-icons/fa6";

function unwrapEventResponse(data) {
  return data?.event || data?.data?.event || data?.data || data;
}

const toDate = (v) => {
  const d = v ? new Date(v) : null;
  return d && !isNaN(d.getTime()) ? d : null;
};

function formatDate(d, locale, withTime = true) {
  if (!d) return "";
  return d.toLocaleString(locale === "AR" ? "ar-EG" : "en-US", {
    weekday: withTime ? "short" : undefined,
    year: "numeric",
    month: "short",
    day: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

function shortDate(d, locale) {
  if (!d) return "";
  const loc = locale === "AR" ? "ar-EG" : "en-US";
  const day = d.toLocaleDateString(loc, { day: "numeric", month: "short" });
  const time = d.toLocaleTimeString(loc, { hour: "numeric", minute: "2-digit" });
  return `${day} · ${time}`;
}

function durationLabel(start, end, p) {
  if (!start || !end) return "";
  const diff = end.getTime() - start.getTime();
  if (diff <= 0) return "";
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (mins < 60) return p.dur.minutes(mins);
  if (hours < 24) return p.dur.hours(hours);
  if (days < 30) return p.dur.days(days);
  return p.dur.months(Math.floor(days / 30));
}

function deriveStatus(raw, start, end, now) {
  const s = String(raw || "").toLowerCase();
  if (s === "upcoming" || s === "ongoing" || s === "ended") {
    // trust the API, but let the clock move it forward while the page is open
    if (s === "upcoming" && start && now >= start) return end && now > end ? "ended" : "ongoing";
    if (s === "ongoing" && end && now > end) return "ended";
    return s;
  }
  if (start && now < start) return "upcoming";
  if (end && now > end) return "ended";
  return start ? "ongoing" : "upcoming";
}

/** Google Calendar "add event" link (no API, just a template URL). */
function calendarUrl({ name, desc, start, end, where }) {
  if (!start) return "";
  const f = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const stop = end || new Date(start.getTime() + 2 * 3600 * 1000);
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: name || "",
    dates: `${f(start)}/${f(stop)}`,
    details: (desc || "").slice(0, 500),
    location: where || "",
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

function useNow(active, every = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(id);
  }, [active, every]);
  return now;
}

function Countdown({ target, p }) {
  const now = useNow(true);
  const diff = Math.max(0, target.getTime() - now);
  const parts = [
    { key: "d", label: p.days, value: Math.floor(diff / 86400000) },
    { key: "h", label: p.hours, value: Math.floor(diff / 3600000) % 24 },
    { key: "m", label: p.minutes, value: Math.floor(diff / 60000) % 60 },
    { key: "s", label: p.seconds, value: Math.floor(diff / 1000) % 60 },
  ];
  return (
    <div className="pp-countdown" role="timer">
      {parts.map((part) => (
        <div key={part.key} className="pp-cd-box">
          {/* ticks every second: the server's value may be a second behind */}
          <strong key={part.value} suppressHydrationWarning>
            {String(part.value).padStart(2, "0")}
          </strong>
          <small>{part.label}</small>
        </div>
      ))}
    </div>
  );
}

export default function EventDetailsClient({ slug: propSlug }) {
  const t = useTranslate();
  const p = useMemo(
    () => ({ ...t.singelPages.placePage, ...t.singelPages.eventPage }),
    [t]
  );
  const { locale } = useContext(mainContext);
  const { addNotification } = useNotification();
  const params = useParams();
  const slug = propSlug || params?.slug;
  const pageRef = useRef(null);

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState(null);

  useHeaderOffset(pageRef, loading);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    getOne(slug)
      .then((res) => !cancelled && setEvent(unwrapEventResponse(res?.data) || null))
      .catch((err) => {
        console.error("Failed to fetch event:", err);
        if (!cancelled) setEvent(null);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const eventId = event?._id || event?.id;
  const govId = govIdOf(event);
  const related = useRelated(getEvents, "events", govId, eventId, locale);

  const name = pickName(event, locale);
  const desc = pickDesc(event, locale);
  const gov = pickName(govOf(event), locale) || event?.governorateName || "";
  const images = useMemo(() => extractImageList(event), [event]);
  const start = useMemo(() => toDate(event?.startDate), [event]);
  const end = useMemo(() => toDate(event?.endDate), [event]);
  const now = useNow(!!event, 15000);
  const status = deriveStatus(event?.status, start, end, now);
  const target = status === "upcoming" ? start : status === "ongoing" ? end : null;
  const duration = durationLabel(start, end, p);
  const mapsUrl = getMapsUrl(event, name, gov);
  const calUrl = calendarUrl({ name, desc, start, end, where: [name, gov].filter(Boolean).join(", ") });
  const handleShare = useShare(name, addNotification, p.linkCopied);

  const tabs = useMemo(
    () =>
      [
        { id: "overview", label: p.overview },
        { id: "when", label: p.whenTab },
        images.length > 0 && { id: "photos", label: p.photos },
        { id: "location", label: p.location },
      ].filter(Boolean),
    [p, images.length]
  );
  const [activeTab, goTo] = useScrollSpy(tabs, !loading && !!event);

  if (loading) return <DetailsSkeleton />;
  if (!event) {
    return (
      <DetailsEmpty
        pageRef={pageRef}
        title={p.notFoundTitle}
        desc={p.notFoundDesc}
        backHref="/events"
        backLabel={p.backTo}
      />
    );
  }

  const StatusIcon = status === "ongoing" ? FaPlay : status === "ended" ? FaFlagCheckered : FaHourglassHalf;

  return (
    <div className="place-page" ref={pageRef}>
      <DetailsHero
        images={images}
        title={name}
        breadcrumb={[
          { name: t.sectionsTitles.upcoming_events.title, href: "/events" },
          { name, href: "" },
        ]}
        chips={[
          gov && { icon: FaLocationDot, label: gov, href: govId ? `/discover/${govId}` : "/discover" },
          { icon: StatusIcon, label: p.status[status], className: `pp-chip-status is-${status}` },
        ].filter(Boolean)}
        pill={
          start ? (
            <>
              <span className={`pp-status-dot is-${status}`} aria-hidden="true" />
              <FaCalendarDays />
              <span>
                <strong>{shortDate(start, locale)}</strong>
              </span>
            </>
          ) : null
        }
        primary={
          status !== "ended" && calUrl
            ? { href: calUrl, label: p.addToCalendar, icon: <FaCalendarPlus /> }
            : { href: mapsUrl, label: p.directions, icon: <FaDiamondTurnRight /> }
        }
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
            start && { icon: FaCalendarDays, label: p.dateLabel, value: formatDate(start, locale, false) },
            duration && { icon: FaClock, label: p.duration, value: duration },
            images.length > 0 && { icon: FaImages, label: p.photos, value: images.length },
          ].filter(Boolean)}
        />

        <aside id="pp-when" className="pp-aside">
          <div className="pp-card pp-aside-card">
            <div className="pp-tickets">
              <div className="pp-tickets-head">
                <span className="pp-icon-badge">
                  <FaCalendarDays />
                </span>
                <div>
                  <h3>{p.whenTitle}</h3>
                  <span className={`pp-status-badge is-${status}`}>
                    <span className={`pp-status-dot is-${status}`} aria-hidden="true" />
                    {p.status[status]}
                  </span>
                </div>
              </div>

              {target ? (
                <>
                  <p className="pp-cd-label">{status === "upcoming" ? p.startsIn : p.endsIn}</p>
                  <Countdown target={target} p={p} />
                </>
              ) : (
                <p className="pp-ended-note">
                  <FaFlagCheckered /> {p.endedNote}
                </p>
              )}

              <ul className="pp-ticket-rows">
                {start && (
                  <li style={{ "--i": 0 }}>
                    <span className="pp-ticket-label">
                      <FaPlay />
                      {p.starts}
                    </span>
                    <span className="pp-row-value">{formatDate(start, locale)}</span>
                  </li>
                )}
                {end && (
                  <li style={{ "--i": 1 }}>
                    <span className="pp-ticket-label">
                      <FaFlagCheckered />
                      {p.ends}
                    </span>
                    <span className="pp-row-value">{formatDate(end, locale)}</span>
                  </li>
                )}
                {duration && (
                  <li style={{ "--i": 2 }}>
                    <span className="pp-ticket-label">
                      <FaClock />
                      {p.duration}
                    </span>
                    <span className="pp-row-value">{duration}</span>
                  </li>
                )}
              </ul>
            </div>

            <div className="pp-aside-actions">
              {status !== "ended" && calUrl && (
                <a href={calUrl} target="_blank" rel="noopener noreferrer" className="main-button pp-btn-primary">
                  <FaCalendarPlus />
                  <span>{p.addToCalendar}</span>
                </a>
              )}
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={status !== "ended" && calUrl ? "pp-btn-ghost" : "main-button pp-btn-primary"}
              >
                <FaDiamondTurnRight />
                <span>{p.directions}</span>
              </a>
            </div>
          </div>
        </aside>

        <GallerySection images={images} name={name} onOpen={setLightbox} p={p} />

        <LocationSection
          name={name}
          gov={gov}
          mapsUrl={mapsUrl}
          iframeSrc={getMapIframe(event, name, gov)}
          onShare={handleShare}
          notify={addNotification}
          p={p}
        />
      </div>

      <RelatedRail
        items={related}
        type="event"
        eyebrow={p.moreSub}
        title={p.moreIn(gov)}
        seeAllHref="/events"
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
