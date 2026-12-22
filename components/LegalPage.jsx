"use client";
import React, { useState, useEffect, useRef, useContext } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navigations from "@/components/Navigations";
import "@/styles/pages/privacy.css";
import { mainContext } from "@/Contexts/mainContext";
import MainTitle from "@/components/ui/MainTitle";

const PRIVACY_DATA = {
  title: "Privacy Policy",
  lastUpdated: "July 15, 2026",
  sections: [
    {
      id: "who-we-are",
      title: "Who We Are",
      type: "paragraph",
      text: "This Privacy Policy explains how m360 (a limited liability company), based in Cairo, Egypt, collects and uses personal information through about.m360travel.com. Contact: support@m360travel.com.",
    },
    {
      id: "information-we-collect",
      title: "Information We Collect",
      type: "bullets",
      bullets: [
        "Name",
        "Email address",
        "Country",
        "Age range",
        "IP address and basic technical information needed for security",
      ],
    },
    {
      id: "why-we-collect-it",
      title: "Why We Collect It",
      type: "bullets",
      bullets: [
        "Manage the waitlist.",
        "Contact you about your waitlist status and the launch.",
        "Provide guaranteed launch credits associated with the waitlist where applicable.",
        "Improve our website and services using aggregated information.",
        "Protect the website against abuse and maintain security.",
      ],
    },
    {
      id: "sharing",
      title: "Sharing",
      type: "paragraph",
      text: "We do not sell your personal information. We may share data only with service providers necessary to operate the website (such as our VPS hosting provider and MongoDB Atlas database hosting) or where required by law.",
    },
    {
      id: "retention",
      title: "Retention",
      type: "paragraph",
      text: "We retain waitlist information until it is no longer needed for the launch and related communications or until you request deletion, unless a longer retention period is required by law.",
    },
    {
      id: "your-rights",
      title: "Your Rights",
      type: "paragraph",
      text: "You may request access, correction, deletion, or ask questions about your information by emailing support@m360travel.com.",
    },
    {
      id: "security",
      title: "Security",
      type: "paragraph",
      text: "We use HTTPS, access controls, and reasonable technical and organizational measures to protect your information. No system can be guaranteed to be completely secure.",
    },
    {
      id: "international-visitors",
      title: "International Visitors",
      type: "paragraph",
      text: "Our company is based in Cairo, Egypt. By using the website, you understand your information may be processed in Egypt and by carefully selected service providers.",
    },
    {
      id: "changes",
      title: "Changes",
      type: "paragraph",
      text: "We may update this policy from time to time. Material changes will be reflected by updating the 'Last updated' date.",
    },
  ],
};

const TERMS_DATA = {
  title: "Terms & Conditions",
  lastUpdated: "July 15, 2026",
  sections: [
    {
      id: "acceptance",
      title: "1. Acceptance",
      type: "paragraph",
      text: "By accessing or using about.m360travel.com, you agree to these Terms. If you do not agree, please do not use the website.",
    },
    {
      id: "about-us",
      title: "2. About Us",
      type: "paragraph",
      text: "This website is operated by m360, a limited liability company based in Cairo, Egypt.",
    },
    {
      id: "purpose-of-the-website",
      title: "3. Purpose of the Website",
      type: "paragraph",
      text: "The website provides information about m360 and allows users to join the pre-launch waitlist. Launch dates, features, rewards, and content may change.",
    },
    {
      id: "eligibility",
      title: "4. Eligibility",
      type: "paragraph",
      text: "By using this website, you confirm you are legally able to use it under the laws applicable to you.",
    },
    {
      id: "information-you-provide",
      title: "5. Information You Provide",
      type: "paragraph",
      text: "You agree to provide accurate information. We may remove duplicate, fraudulent, or abusive submissions.",
    },
    {
      id: "waitlist-and-rewards",
      title: "6. Waitlist & Rewards",
      type: "paragraph",
      text: "Joining the waitlist makes you eligible for announced launch rewards where applicable. Rewards may be subject to eligibility checks and anti-fraud measures.",
    },
    {
      id: "ownership-and-intellectual-property",
      title: "7. Ownership & Intellectual Property",
      type: "paragraph",
      text: "The M360 names and logos, the sun icon, the hawk guide, and our characters (Bissa, Hudhud, The Guardian, Qulla), together with their names, designs, personalities, stories, and animations, are owned by M360 or its licensors. They are protected by copyright, trademark, and other intellectual property laws of Egypt, including Law No. 82 of 2002, and by international treaties.\n\nAll content, logos, branding, graphics, text, icons, audiovisual materials, and software on this website are owned by or licensed to M360 and may not be copied, reproduced, distributed, or reused without prior written permission.",
    },
    {
      id: "website-availability",
      title: "8. Website Availability",
      type: "paragraph",
      text: "We aim to keep the website available but do not guarantee uninterrupted or error-free operation.",
    },
    {
      id: "limitation-of-liability",
      title: "9. Limitation of Liability",
      type: "paragraph",
      text: "To the maximum extent permitted by law, m360 is not liable for indirect or consequential losses arising from use of the website.",
    },
    {
      id: "privacy",
      title: "10. Privacy",
      type: "paragraph",
      text: "Your use of the website is also governed by our Privacy Policy.",
    },
    {
      id: "terms-changes",
      title: "11. Changes",
      type: "paragraph",
      text: "We may update these Terms or the website from time to time. Continued use after updates constitutes acceptance of the revised Terms.",
    },
    {
      id: "governing-law",
      title: "12. Governing Law",
      type: "paragraph",
      text: "These Terms are governed by the laws of the Arab Republic of Egypt.",
    },
    {
      id: "contact",
      title: "13. Contact",
      type: "paragraph",
      text: "Questions: support@m360travel.com\n\nm360\nCairo, Egypt",
    },
  ],
};

const PRIVACY_DATA_AR = {
  title: "سياسة الخصوصية",
  lastUpdated: "15 يوليو 2026",
  sections: [
    {
      id: "who-we-are",
      title: "من نحن",
      type: "paragraph",
      text: "توضح سياسة الخصوصية هذه كيف تقوم شركة مصر 360 (شركة ذات مسؤولية محدودة)، ومقرها القاهرة، مصر، بجمع واستخدام معلوماتك الشخصية من خلال منصة m360travel.com. للتواصل معنا: support@m360travel.com.",
    },
    {
      id: "information-we-collect",
      title: "المعلومات التي نجمعها",
      type: "bullets",
      bullets: [
        "الاسم الكامل",
        "عنوان البريد الإلكتروني",
        "الدولة والمحافظة",
        "الفئة العمرية",
        "عنوان بروتوكول الإنترنت (IP) والمعلومات التقنية الأساسية اللازمة لأمان الحساب",
      ],
    },
    {
      id: "why-we-collect-it",
      title: "لماذا نجمع هذه المعلومات",
      type: "bullets",
      bullets: [
        "إدارة الحسابات وقائمة الانتظار.",
        "التواصل معك بخصوص حالة حسابك وتحديثات إطلاق المنصة.",
        "توفير رصيد الإطلاق والمكافآت المضمونة المرتبطة بالمنصة عند انطباق الشروط.",
        "تحسين موقعنا الإلكتروني وخدماتنا بناءً على بيانات مجمعة وتحليلات عامة.",
        "حماية المنصة من إساءة الاستخدام والحفاظ على أمان البيانات.",
      ],
    },
    {
      id: "sharing",
      title: "مشاركة البيانات",
      type: "paragraph",
      text: "نحن لا نبيع معلوماتك الشخصية على الإطلاق. قد نشارك البيانات فقط مع مزودي الخدمات الموثوقين واللازمين لتشغيل المنصة (مثل مزود استضافة الخوادم وقواعد البيانات) أو عندما يقتضي القانون ذلك.",
    },
    {
      id: "retention",
      title: "الاحتفاظ بالبيانات",
      type: "paragraph",
      text: "نحتفظ ببياناتك طالما كانت ضرورية لتقديم الخدمات ومتابعة الإطلاق والتواصل معك، أو حتى تطلب حذفها، ما لم تقتضِ القوانين المعمول بها فترة احتفاظ أطول.",
    },
    {
      id: "your-rights",
      title: "حقوقك",
      type: "paragraph",
      text: "يحق لك طلب الوصول إلى بياناتك الشخصية أو تصحيحها أو حذفها، أو طرح أي استفسارات عبر مراسلتنا على: support@m360travel.com.",
    },
    {
      id: "security",
      title: "الأمان والحماية",
      type: "paragraph",
      text: "نستخدم بروتوكولات التشفير HTTPS، وأنظمة التحكم في الوصول، وإجراءات تقنية وتنظيمية متقدمة لحماية معلوماتك. مع العلم أنه لا يمكن ضمان أمان أي نظام عبر الإنترنت بنسبة 100%.",
    },
    {
      id: "international-visitors",
      title: "الزوار الدوليون",
      type: "paragraph",
      text: "يقع مقر شركتنا في القاهرة، مصر. باستخدامك للموقع، فإنك تدرك وتوافق على معالجة معلوماتك داخل جمهورية مصر العربية ولدى مزودي الخدمات المعتمدين لدينا.",
    },
    {
      id: "changes",
      title: "التغييرات على السياسة",
      type: "paragraph",
      text: "قد نقوم بتحديث هذه السياسة من حين لآخر. وسيتم الإشارة إلى أي تغييرات جوهرية من خلال تحديث تاريخ 'آخر تحديث' في أعلى الصفحة.",
    },
  ],
};

const TERMS_DATA_AR = {
  title: "الشروط والأحكام",
  lastUpdated: "15 يوليو 2026",
  sections: [
    {
      id: "acceptance",
      title: "1. الموافقة على الشروط",
      type: "paragraph",
      text: "بالدخول إلى موقع ومنصة m360travel.com أو استخدامها، فإنك توافق على الالتزام بهذه الشروط والأحكام. إذا كنت لا توافق عليها، يرجى التوقف عن استخدام المنصة.",
    },
    {
      id: "about-us",
      title: "2. نبذة عنا",
      type: "paragraph",
      text: "يتم تشغيل هذا الموقع بواسطة شركة مصر 360، وهي شركة ذات مسؤولية محدودة يقع مقرها في القاهرة، جمهورية مصر العربية.",
    },
    {
      id: "purpose-of-the-website",
      title: "3. الغرض من المنصة",
      type: "paragraph",
      text: "توفر المنصة دليلاً سياحياً وتجربة تفاعلية لاستكشاف مصر، وتتيح الانضمام لقائمة الانتظار وحجز الفعاليات والمنتجات. قد تخضع تواريخ الإطلاق والميزات والمكافآت والمحتوى للتعديل والتحديث.",
    },
    {
      id: "eligibility",
      title: "4. الأهلية القانونية",
      type: "paragraph",
      text: "باستخدامك لهذا الموقع، فإنك تؤكد أنك تتمتع بالأهلية القانونية الكاملة التي تؤهلك للموافقة على هذه الشروط بموجب القوانين السارية عليك.",
    },
    {
      id: "information-you-provide",
      title: "5. المعلومات التي تقدمها",
      type: "paragraph",
      text: "أنت توافق على تقديم معلومات صحيحة ودقيقة ومحدثة. ونحتفظ بالحق في إزالة أو إلغاء أي حسابات مكررة أو احتيالية أو مسيئة.",
    },
    {
      id: "waitlist-and-rewards",
      title: "6. قائمة الانتظار والمكافآت",
      type: "paragraph",
      text: "الانضمام إلى قائمة الانتظار يجعلك مؤهلاً للحصول على مكافآت ونقاط الإطلاق المعلنة عند توفرها. قد تخضع المكافآت للتحقق من الأهلية وإجراءات مكافحة الاحتيال.",
    },
    {
      id: "ownership-and-intellectual-property",
      title: "7. حقوق الملكية والملكية الفكرية",
      type: "paragraph",
      text: "إن أسماء وشعارات M360، وأيقونة الشمس، والمرشد الصقر، وشخصياتنا (بيسة، هدهد، الحارس، قُلّة)، بالإضافة إلى أسمائها وتصميماتها وشخصياتها وقصصها ورسومها المتحركة، هي ملك لـ M360 أو المرخصين لها. وهي محمية بموجب قوانين حقوق النشر والعلامات التجارية وقوانين الملكية الفكرية في جمهورية مصر العربية، بما في ذلك القانون رقم 82 لسنة 2002، والمعاهدات والاتفاقيات الدولية ذات الصلة.\n\nكافة المحتويات، والشعارات، والتصميمات، والنصوص، والمواد المرئية والصوتية، والبرمجيات المتوفرة على هذه المنصة مملوكة لشركة M360 أو مرخصة لها، ولا يجوز نسخها أو إعادة إنتاجها أو توزيعها أو استخدامها دون تصريح كتابي مسبق.",
    },
    {
      id: "website-availability",
      title: "8. توفر الموقع والخدمات",
      type: "paragraph",
      text: "نسعى دائماً للحفاظ على استمرارية المنصة وعملها بأعلى كفاءة، لكننا لا نضمن عدم حدوث انقطاعات مؤقتة أو أخطاء تقنية خارجة عن إرادتنا.",
    },
    {
      id: "limitation-of-liability",
      title: "9. حدود المسؤولية",
      type: "paragraph",
      text: "إلى أقصى حد يسمح به القانون، لا تتحمل شركة مصر 360 المسؤولية عن أي أضرار أو خسائر غير مباشرة ناتجة عن استخدامك للمنصة.",
    },
    {
      id: "privacy",
      title: "10. الخصوصية",
      type: "paragraph",
      text: "يخضع استخدامك للمنصة أيضاً لسياسة الخصوصية الخاصة بنا، والتي تعد جزءاً لا يتجزأ من هذه الشروط.",
    },
    {
      id: "terms-changes",
      title: "11. تعديل الشروط",
      type: "paragraph",
      text: "نحتفظ بالحق في تعديل هذه الشروط من وقت لآخر. ويُعد استمرارك في استخدام المنصة بعد نشر التعديلات موافقة صريحة منك على الشروط المعدلة.",
    },
    {
      id: "governing-law",
      title: "12. القانون الواجب التطبيق",
      type: "paragraph",
      text: "تخضع هذه الشروط والأحكام وتفسر وفقاً لقوانين جمهورية مصر العربية.",
    },
    {
      id: "contact",
      title: "13. التواصل والاستفسارات",
      type: "paragraph",
      text: "للاستفسارات والأسئلة:\nsupport@m360travel.com\n\nمصر 360\nالقاهرة، مصر",
    },
  ],
};

export default function LegalPage({ activeTab = "privacy" }) {
  const { locale } = useContext(mainContext);
  const router = useRouter();

  const isArabic = locale === "AR";
  const currentData =
    activeTab === "terms"
      ? isArabic
        ? TERMS_DATA_AR
        : TERMS_DATA
      : isArabic
      ? PRIVACY_DATA_AR
      : PRIVACY_DATA;
  const sections = currentData.sections;

  const [activeId, setActiveId] = useState(sections[0]?.id || "");
  const isClickingRef = useRef(false);
  const pageRef = useRef(null);

  // Subtle reveal of each section as it scrolls into view
  useEffect(() => {
    const root = pageRef.current;
    if (!root || typeof window === "undefined") return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = root.querySelectorAll(".legal-section");
    if (reduce || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    root.classList.add("reveal-ready");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    items.forEach((el) => {
      el.classList.remove("is-visible");
      io.observe(el);
    });
    return () => io.disconnect();
  }, [sections, activeTab]);


  useEffect(() => {
    setActiveId(sections[0]?.id || "");
  }, [activeTab, sections]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isClickingRef.current) return;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      {
        rootMargin: "-15% 0px -65% 0px",
        threshold: 0.1,
      }
    );

    sections.forEach((sec) => {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [sections, activeTab]);

  // Mobile: the full quick-nav box sits in the page. Once it has been
  // scrolled past, a compact one-line strip slides in under the header.
  const sidebarRef = useRef(null);
  const [stripShown, setStripShown] = useState(false);
  useEffect(() => {
    const box = sidebarRef.current;
    if (!box || !("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        // gone above the header = scrolled past it
        setStripShown(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { rootMargin: "-72px 0px 0px 0px", threshold: 0 },
    );
    io.observe(box);
    return () => io.disconnect();
  }, []);

  // Keep the active item centred in the strip (only the strip scrolls)
  const navListRef = useRef(null);
  useEffect(() => {
    if (!stripShown) return;
    const list = navListRef.current;
    if (!list || list.scrollWidth <= list.clientWidth + 1) return;
    const item = list.querySelector(".sidebar-item.active");
    if (!item) return;
    const listBox = list.getBoundingClientRect();
    const itemBox = item.getBoundingClientRect();
    const delta =
      itemBox.left + itemBox.width / 2 - (listBox.left + listBox.width / 2);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollBy({ left: delta, behavior: reduce ? "auto" : "smooth" });
  }, [activeId, stripShown]);

  const handleNavClick = (e, id) => {
    e.preventDefault();
    setActiveId(id);
    isClickingRef.current = true;

    const targetEl = document.getElementById(id);
    if (targetEl) {
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      targetEl.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    }

    setTimeout(() => {
      isClickingRef.current = false;
    }, 800);
  };

  const subtitle =
    activeTab === "terms"
      ? locale === "AR"
        ? "اقرأ الشروط والقواعد المنظمة لاستخدام منصة وخدمات مصر 360."
        : "Read the rules, terms, and guidelines for using the m360 platform and services."
      : locale === "AR"
      ? "تعرّف على كيفية حماية وإدارة بياناتك الشخصية في مصر 360."
      : "Learn how m360 protects, handles, and respects your personal information and privacy.";

  return (
    <div className="legal-page-container" ref={pageRef}>
      <div className="title-holder pages container">
        <MainTitle as="h1">
          {currentData.title}
        </MainTitle>
        <p className="sub-title">{subtitle}</p>
      </div>

      <Navigations
        items={[
          {
            name: currentData.title,
            href: "",
          },
        ]}
        container="main"
      />

      <div className="container">
        {/* Main 2-Column Layout */}
        <div className="legal-layout">
          {/* Left Sticky Sidebar */}
          <aside
            ref={sidebarRef}
            className="legal-sidebar"
            aria-label={isArabic ? "التنقل في هذه الصفحة" : "On this page navigation"}
          >
            <h4 className="sidebar-title">
              {isArabic ? "التنقل السريع" : "QUICK NAVIGATION"}
            </h4>
            <nav className="sidebar-nav">
              <ul className="sidebar-list">
                {sections.map((sec) => {
                  const isActive = activeId === sec.id;
                  return (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.id}`}
                        className={`sidebar-item ${isActive ? "active" : ""}`}
                        onClick={(e) => handleNavClick(e, sec.id)}
                      >
                        {sec.title}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>

          {/* Mobile only: compact strip shown after the box above is scrolled past */}
          <div
            className={`legal-quicknav-strip ${stripShown ? "show" : ""}`}
            aria-hidden={!stripShown}
          >
            <ul className="sidebar-list" ref={navListRef}>
              {sections.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    tabIndex={stripShown ? 0 : -1}
                    className={`sidebar-item ${activeId === sec.id ? "active" : ""}`}
                    onClick={(e) => handleNavClick(e, sec.id)}
                  >
                    {sec.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Main Content Card */}
          <article className="legal-content-card">
            <p className="last-updated">
              <strong>{isArabic ? "آخر تحديث:" : "Last updated:"}</strong>{" "}
              {currentData.lastUpdated}
            </p>

            {sections.map((sec) => (
              <section key={sec.id} id={sec.id} className="legal-section">
                <h2 className="section-heading">{sec.title}</h2>

                {sec.type === "paragraph" && (
                  <div className="section-paragraph-wrapper">
                    {sec.text.split("\n\n").map((para, idx) => (
                      <p key={idx} className="section-paragraph">
                        {para}
                      </p>
                    ))}
                  </div>
                )}

                {sec.type === "bullets" && (
                  <ul className="section-bullets">
                    {sec.bullets.map((bItem, idx) => (
                      <li key={idx}>{bItem}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </article>
        </div>
      </div>
    </div>
  );
}
