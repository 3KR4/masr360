"use client";
import "@/styles/components/cast-crew.css";
import Character from "@/components/cast/Character";
import MainTitle from "@/components/ui/MainTitle";
import useTranslate from "@/Contexts/useTranslation";

const CREW = [
  { id: "guardian", face: "happy", enter: "wave" },
  { id: "bissa", face: "smug", enter: "wave" },
  { id: "hudhud", face: "proud", enter: "announce" },
  { id: "qolla", face: "happy", enter: "pour" },
];

/** The four M360 characters, introducing themselves (about page). */
export default function Crew() {
  const { crew, crewEyebrow, crewTitle, crewText, names } = useTranslate().cast;
  return (
    <section className="crew">
      <div className="title-holder" data-ab>
        <MainTitle eyebrow={crewEyebrow}>{crewTitle}</MainTitle>
        <p className="sub-title">{crewText}</p>
      </div>
      <ul className="crew-grid">
        {CREW.map(({ id, ...at }, i) => (
          <li key={id} className={`crew-card is-${id}`} data-ab style={{ "--d": `${i * 110}ms` }}>
            <div className="crew-stage">
              <Character id={id} {...at} lines={crew[id].lines} options={{ banner: crew[id].banner }} />
            </div>
            <h3>{names[id]}</h3>
            <strong>{crew[id].role}</strong>
            <p>{crew[id].text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
