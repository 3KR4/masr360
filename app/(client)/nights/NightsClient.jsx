"use client";
import Navigations from "@/components/Navigations";
import "@/styles/pages/discover.css";
import DisplayContent from "@/components/DisplayContent";
import useTranslate from "@/Contexts/useTranslation";
import MainTitle from "@/components/ui/MainTitle";
import Host from "@/components/cast/Host";

export default function NightsClient() {
  const t = useTranslate();

  return (
    <div className="discover">
      <div className="title-holder pages container">
        <MainTitle as="h1" eyebrow={t.sectionsTitles?.eyebrows?.nights}>
          {t.sectionsTitles.masr_nights_page.mainTitle}
        </MainTitle>
        <p className="sub-title">
          {t.sectionsTitles.masr_nights_page.subTitle}
        </p>
        <Host spot="nights" className="page-host" />
      </div>

      <Navigations
        items={[
          {
            name: t.sectionsTitles.masr_nights.title,
            href: "/nights",
          },
        ]}
      />

      <DisplayContent type={"night"} />
    </div>
  );
}
