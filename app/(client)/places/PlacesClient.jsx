"use client";
import Navigations from "@/components/Navigations";
import "@/styles/pages/discover.css";
import DisplayContent from "@/components/DisplayContent";
import useTranslate from "@/Contexts/useTranslation";
import MainTitle from "@/components/ui/MainTitle";

export default function PlacesClient() {
  const t = useTranslate();

  return (
    <div className="discover">
      <div className="title-holder pages container">
        <MainTitle as="h1" eyebrow={t.sectionsTitles?.eyebrows?.places}>
          {t.sectionsTitles.discover_places.mainTitle}
        </MainTitle>
        <p className="sub-title">{t.sectionsTitles.discover_places.subTitle}</p>
      </div>

      <Navigations
        items={[
          {
            name: t.sideNav.places,
            href: "",
          },
        ]}
      />

      <DisplayContent type={"place"} />
    </div>
  );
}
