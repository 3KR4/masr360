"use client";
import Navigations from "@/components/Navigations";
import "@/styles/pages/discover.css";
import DisplayContent from "@/components/DisplayContent";
import useTranslate from "@/Contexts/useTranslation";
import MainTitle from "@/components/ui/MainTitle";
import Host from "@/components/cast/Host";

export default function MarketplaceClient() {
  const t = useTranslate();
  return (
    <div className="discover">
      <div className="title-holder pages container">
        <MainTitle as="h1" eyebrow={t.sectionsTitles?.eyebrows?.marketplace}>
          {t.header.marketplace}
        </MainTitle>
        <p className="sub-title">
          {t.sectionsTitles.marketplace_page.subTitle}
        </p>
        <Host spot="marketplace" className="page-host" />
      </div>
      <Navigations
        items={[
          {
            name: t.header.marketplace,
            href: "",
          },
        ]}
      />
      <DisplayContent type={"product"} />
    </div>
  );
}
