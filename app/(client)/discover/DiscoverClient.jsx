"use client";
import Navigations from "@/components/Navigations";
import DisplayContent from "@/components/DisplayContent";
import "@/styles/pages/discover.css";
import useTranslate from "@/Contexts/useTranslation";
import MainTitle from "@/components/ui/MainTitle";
import Host from "@/components/cast/Host";

export default function DiscoverClient() {
  const t = useTranslate();

  return (
    <div className="discover">
      <div className="title-holder pages container">
        <MainTitle as="h1" eyebrow={t.sectionsTitles?.eyebrows?.governorates}>
          {t.sectionsTitles.discover_egypt_page.mainTitle}
        </MainTitle>
        <p className="sub-title">
          {t.sectionsTitles.discover_egypt_page.subTitle}
        </p>
        <Host spot="governorates" className="page-host" />
      </div>

      <Navigations
        items={[
          {
            name: t.sideNav.governorates,
            href: "",
          },
        ]}
      />
      <DisplayContent type={"gov"} />
    </div>
  );
}
