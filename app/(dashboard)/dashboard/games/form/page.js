"use client";

import React, { useContext, useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { CircleAlert } from "lucide-react";
import { IoClose } from "react-icons/io5";
import { FaCamera, FaLightbulb, FaListCheck } from "react-icons/fa6";
import SelectOptions from "@/components/dashboard/forms/SelectOptions";
import Images from "@/components/dashboard/forms/Images";
import FormLangSwitch from "@/components/dashboard/forms/FormLangSwitch";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";
import { useNotification } from "@/Contexts/NotificationContext";
import { create, update, getOneRaw, removeImage } from "@/services/games/games.service";
import { getAll as getPlaces } from "@/services/places/places.service";
import { DURATION_UNITS, formatDuration, parseDuration } from "@/utils/duration";
import "@/styles/dashboard/forms.css";

// English is the base language: the API's base fields (title, desc,
// stages[].question/options/hint.text) are written from it, and every
// language — English included — is also sent under `translations`.
const LANGS = ["EN", "AR"];
const BASE_LANG = "EN";
const OPTION_SLOTS = [0, 1, 2, 3];
const DEFAULT_DURATION = { value: 30, unit: "minute" };

const trim = (v) => String(v ?? "").trim();

const padOptions = (list) => {
  const opts = Array.isArray(list) ? list.map((o) => String(o ?? "")) : [];
  while (opts.length < OPTION_SLOTS.length) opts.push("");
  return opts.slice(0, OPTION_SLOTS.length);
};

const emptyText = () => ({ label: "", question: "", options: padOptions([]), hint: "" });

const createEmptyStage = (index = 0) => ({
  index,
  type: "choose",
  credits: 10,
  // Position of the correct option; answers are judged by position, so the
  // same slot is correct in every language.
  correctSlot: "",
  hint: { isFree: true, cost: 0 },
  refImages: [],
  text: Object.fromEntries(LANGS.map((l) => [l, emptyText()])),
});

const emptyValues = () => ({
  content: Object.fromEntries(LANGS.map((l) => [l, { title: "", desc: "" }])),
  durationValue: DEFAULT_DURATION.value,
  durationUnit: DEFAULT_DURATION.unit,
  price: 0,
  discount: 0,
  stages: [createEmptyStage(0)],
});

const toRefImages = (refImg) => {
  if (!refImg) return [];
  if (typeof refImg === "string") return [{ url: refImg }];
  const url = refImg.url || refImg.secure_url;
  return url ? [{ ...refImg, url }] : [];
};

/** API game (base + translations) -> form values */
const toFormValues = (raw) => {
  const tr = raw?.translations && typeof raw.translations === "object" ? raw.translations : {};
  const trStage = (lang, index) =>
    (Array.isArray(tr[lang]?.stages) ? tr[lang].stages : []).find(
      (s) => Number(s?.index) === Number(index),
    ) || {};

  const duration =
    parseDuration(raw?.expectedTime) || parseDuration(tr.EN?.expectedTime) || DEFAULT_DURATION;

  const stages =
    Array.isArray(raw?.stages) && raw.stages.length
      ? raw.stages.map((st, i) => {
          const index = st.index ?? i;
          const baseOptions = Array.isArray(st.options) ? st.options : [];
          const text = {};
          LANGS.forEach((lang) => {
            const ts = trStage(lang, index);
            if (lang === BASE_LANG) {
              text[lang] = {
                label: ts.label || st.label || "",
                question: ts.question || st.question || st.title || "",
                // Base options are the source of truth for the correct answer
                options: padOptions(baseOptions),
                hint: ts.hint?.text || st.hint?.text || "",
              };
            } else {
              const aligned =
                Array.isArray(ts.options) && ts.options.length === baseOptions.length;
              text[lang] = {
                label: ts.label || "",
                question: ts.question || "",
                options: padOptions(aligned ? ts.options : []),
                hint: ts.hint?.text || "",
              };
            }
          });
          const slot = baseOptions.map(String).indexOf(String(st.correctAnswer ?? ""));
          return {
            index,
            type: st.type || "choose",
            credits: st.credits || 10,
            correctSlot: slot === -1 ? "" : slot,
            hint: {
              isFree: st.hint?.isFree ?? true,
              cost: st.hint?.cost || 0,
            },
            refImages: toRefImages(st.refrenceImg),
            text,
          };
        })
      : [createEmptyStage(0)];

  const content = {};
  LANGS.forEach((lang) => {
    const isBase = lang === BASE_LANG;
    content[lang] = {
      title: tr[lang]?.title || (isBase ? raw?.title || raw?.name || "" : ""),
      desc: tr[lang]?.desc || (isBase ? raw?.desc || raw?.description || "" : ""),
    };
  });

  return {
    content,
    durationValue: duration.value,
    durationUnit: duration.unit,
    price: raw?.price || 0,
    discount: raw?.discount || 0,
    stages,
  };
};

function FieldError({ message }) {
  if (!message) return null;
  return (
    <span className="error">
      <CircleAlert />
      {message}
    </span>
  );
}

export default function GameFormPage() {
  const t = useTranslate();
  const f = t.dashboard.forms;
  const fe = t.dashboard.forms.errors || {};
  const { locale } = useContext(mainContext);
  const { addNotification } = useNotification();
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit") || searchParams.get("id");

  const [places, setPlaces] = useState([]);
  const [placesLoading, setPlacesLoading] = useState(true);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [placeId, setPlaceId] = useState("");
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [customErrors, setCustomErrors] = useState({});
  // Which content language an error belongs to (only shown in that language)
  const [errorLangs, setErrorLangs] = useState({});
  const [formLang, setFormLang] = useState(BASE_LANG);
  const [gameImages, setGameImages] = useState([]);
  // Gallery as loaded from the server, to know which images were removed on save
  const [oldGameImages, setOldGameImages] = useState([]);

  const {
    register,
    control,
    handleSubmit,
    trigger,
    setValue,
    reset,
    watch,
    getValues,
    formState: { errors },
  } = useForm({
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: emptyValues(),
  });

  const { fields, append, remove } = useFieldArray({ control, name: "stages" });
  const watchedStages = watch("stages");
  const durationValue = watch("durationValue");
  const durationUnit = watch("durationUnit");

  const placeOptions = useMemo(
    () =>
      places.map((p) => {
        const localeKey = String(locale || "EN").toUpperCase();
        const name = p?.translations?.[localeKey]?.name || p?.name || p?.title || "";
        return {
          id: p?._id || p?.id,
          name: p?.governorateName ? `${name} (${p.governorateName})` : name,
        };
      }),
    [places, locale],
  );

  const unitOptions = useMemo(
    () => DURATION_UNITS.map((u) => ({ id: u, name: f.durationUnits?.[u] || u })),
    [f.durationUnits],
  );
  const selectedUnit = unitOptions.find((u) => u.id === durationUnit) || null;

  const durationPreview = useMemo(() => {
    const value = Number(durationValue);
    if (!Number.isInteger(value) || value < 1 || !durationUnit) return "";
    return LANGS.map((l) => formatDuration({ value, unit: durationUnit }, l)).join(" · ");
  }, [durationValue, durationUnit]);

  // Load places for the select
  useEffect(() => {
    const loadPlaces = async () => {
      try {
        setPlacesLoading(true);
        const { places: placesData } = await getPlaces("", 1, 200, locale);
        setPlaces(placesData || []);
      } catch (error) {
        console.error("Failed to load places for game:", error);
        setPlaces([]);
      } finally {
        setPlacesLoading(false);
      }
    };
    loadPlaces();
  }, [locale]);

  // Keep the selected place in sync with the loaded options
  useEffect(() => {
    if (!placeId) return;
    const option = placeOptions.find((p) => String(p.id) === String(placeId));
    if (option) setSelectedPlace(option);
  }, [placeId, placeOptions]);

  // Reset when switching to create mode
  useEffect(() => {
    if (editId) return;
    reset(emptyValues());
    setSelectedPlace(null);
    setPlaceId("");
    setGameImages([]);
    setOldGameImages([]);
    setFormLang(BASE_LANG);
  }, [editId, reset]);

  // Load game when editing
  useEffect(() => {
    if (!editId) return;

    const fetchGame = async () => {
      try {
        const game = await getOneRaw(editId);
        if (!game) throw new Error("Game data not found");

        reset(toFormValues(game));
        const existingImgs = Array.isArray(game.imgs) ? game.imgs.filter((img) => img?.url) : [];
        setGameImages(existingImgs);
        setOldGameImages(existingImgs);
        setPlaceId(
          (typeof game.place === "object" ? game.place?._id : game.place) || "",
        );
      } catch (error) {
        console.error(error);
        addNotification({
          type: "warning",
          message: error.response?.data?.message || "Something went wrong",
        });
      }
    };

    fetchGame();
  }, [editId, reset, addNotification]);

  const clearCustomError = (key) => {
    setCustomErrors((prev) => (prev[key] ? { ...prev, [key]: null } : prev));
  };

  // Errors tied to a language only show while that language is being edited
  const errorFor = (key) =>
    !errorLangs[key] || errorLangs[key] === formLang ? customErrors[key] : null;

  // Lets the shared <Images /> uploader read/write a stage's reference image
  const setStageImages = (idx) => (updater) => {
    const prev = getValues(`stages.${idx}.refImages`) || [];
    const next = typeof updater === "function" ? updater(prev) : updater;
    setValue(`stages.${idx}.refImages`, next, { shouldDirty: true });
    if (next.length) clearCustomError(`photo-${idx}`);
  };

  const setGallery = (updater) => {
    setGameImages((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (next.length) clearCustomError("images");
      return next;
    });
  };

  const validateForm = (values) => {
    const errs = {};
    const langs = {};
    const set = (key, message, lang = null) => {
      if (errs[key]) return;
      errs[key] = message;
      if (lang) langs[key] = lang;
    };

    const base = values.content?.[BASE_LANG] || {};
    if (!trim(base.title)) set("title", fe.gameTitleRequired || "Game title is required", BASE_LANG);
    else if (trim(base.title).length < 3)
      set("title", fe.titleMin || "Title must be at least 3 characters", BASE_LANG);
    if (!trim(base.desc))
      set("desc", fe.descriptionRequired || "Description is required", BASE_LANG);

    if (!DURATION_UNITS.includes(values.durationUnit))
      set("durationUnit", fe.durationUnitRequired || "Select a duration unit");
    if (!selectedPlace?.id) set("place", fe.placeRequired || "Place is required");
    if (!gameImages.length)
      set("images", fe.gameImagesRequired || "Upload at least one game image");

    if (!values.stages?.length) {
      set("stages", fe.stagesRequired || "Add at least one stage");
      return { errs, langs };
    }

    values.stages.forEach((st, idx) => {
      const baseText = st.text?.[BASE_LANG] || emptyText();
      if (!trim(baseText.question))
        set(`q-${idx}`, fe.questionRequired || "Question is required", BASE_LANG);

      if (st.type === "choose") {
        const kept = OPTION_SLOTS.filter((s) => trim(baseText.options?.[s]));
        if (kept.length < 2) {
          set(`options-${idx}`, fe.optionsMin || "Add at least 2 options", BASE_LANG);
        } else if (st.correctSlot === "" || !kept.includes(Number(st.correctSlot))) {
          set(`correct-${idx}`, fe.correctAnswerRequired || "Select the correct answer");
        }
        // Translated options are positional: all of them, or none (falls back to English)
        LANGS.filter((l) => l !== BASE_LANG).forEach((l) => {
          const opts = st.text?.[l]?.options || [];
          const filled = kept.filter((s) => trim(opts[s]));
          if (filled.length && filled.length !== kept.length) {
            set(
              `options-${idx}-${l}`,
              fe.translatedOptionsIncomplete ||
                "Fill every option in this language, or leave them all empty",
              l,
            );
          }
        });
      }

      if (st.type === "photo" && !st.refImages?.length) {
        set(`photo-${idx}`, fe.referenceImageRequired || "Reference image is required");
      }
      if (trim(baseText.hint) && !st.hint?.isFree && !(Number(st.hint?.cost) > 0)) {
        set(`hint-${idx}`, fe.hintCostRequired || "Enter the hint cost");
      }
    });

    return { errs, langs };
  };

  const handleClickSubmit = async () => {
    const rhfValid = await trigger();
    const { errs, langs } = validateForm(getValues());
    setCustomErrors(errs);
    setErrorLangs(langs);

    if (!rhfValid || Object.keys(errs).length) {
      // Jump to the language that has something to fix (English first)
      const errLangs = new Set(Object.values(langs));
      if (errLangs.size && !errLangs.has(formLang)) {
        setFormLang(errLangs.has(BASE_LANG) ? BASE_LANG : [...errLangs][0]);
      }
      return;
    }

    handleSubmit(onSubmit)();
  };

  const onSubmit = async (data) => {
    setLoadingSubmit(true);
    try {
      const duration = { value: Number(data.durationValue), unit: data.durationUnit };

      const translations = {};
      LANGS.forEach((lang) => {
        const entry = {};
        const title = trim(data.content?.[lang]?.title);
        const desc = trim(data.content?.[lang]?.desc);
        if (title) entry.title = title;
        if (desc) entry.desc = desc;
        entry.expectedTime = formatDuration(duration, lang);
        entry.stages = [];
        translations[lang] = entry;
      });

      // Keep each stage's original index: the API keys photo files and
      // players' progress by index, and carries existing photos over by it.
      const usedIndexes = new Set();
      let maxIndex = data.stages.reduce((max, st) => Math.max(max, Number(st.index) || 0), -1);

      const cleanStages = data.stages.map((st) => {
        let stageIndex = Number(st.index);
        if (!Number.isInteger(stageIndex) || stageIndex < 0 || usedIndexes.has(stageIndex)) {
          maxIndex += 1;
          stageIndex = maxIndex;
        }
        usedIndexes.add(stageIndex);

        const baseText = st.text?.[BASE_LANG] || emptyText();
        const kept =
          st.type === "choose" ? OPTION_SLOTS.filter((s) => trim(baseText.options?.[s])) : [];

        const stageObj = {
          index: stageIndex,
          type: st.type,
          question: trim(baseText.question),
          credits: Number(st.credits || 0),
        };
        // Optional short name shown on the public page instead of the question.
        // The API rejects an empty label, so leave it out when blank.
        if (trim(baseText.label)) stageObj.label = trim(baseText.label);

        if (st.type === "choose") {
          stageObj.options = kept.map((s) => trim(baseText.options[s]));
          stageObj.correctAnswer = trim(baseText.options[Number(st.correctSlot)]);
        }

        if (trim(baseText.hint)) {
          stageObj.hint = {
            text: trim(baseText.hint),
            isFree: Boolean(st.hint?.isFree),
            cost: st.hint?.isFree ? 0 : Number(st.hint?.cost || 0),
          };
        }

        LANGS.forEach((lang) => {
          const text = st.text?.[lang] || emptyText();
          const entry = { index: stageIndex };
          if (trim(text.label)) entry.label = trim(text.label);
          if (trim(text.question)) entry.question = trim(text.question);
          if (st.type === "choose") {
            const opts = kept.map((s) => trim(text.options?.[s]));
            if (opts.length >= 2 && opts.every(Boolean)) entry.options = opts;
          }
          if (stageObj.hint && trim(text.hint)) entry.hint = { text: trim(text.hint) };
          if (Object.keys(entry).length > 1) translations[lang].stages.push(entry);
        });

        return stageObj;
      });

      const base = data.content[BASE_LANG];
      const formData = new FormData();
      formData.append("title", trim(base.title));
      formData.append("desc", trim(base.desc));
      formData.append("expectedTime", formatDuration(duration, BASE_LANG));
      formData.append("place", selectedPlace.id);
      formData.append("price", String(data.price || 0));
      formData.append("discount", String(data.discount || 0));
      formData.append("stages", JSON.stringify(cleanStages));
      formData.append("translations", JSON.stringify(translations));

      // The game's own gallery: only new files are sent (existing ones are kept)
      gameImages.forEach((img) => {
        if (img instanceof File) formData.append("imgs", img);
      });

      // Photo stage reference files: form-field key = the stage's index.
      // Stages without a new file keep their saved image on update.
      cleanStages.forEach((st, idx) => {
        if (st.type !== "photo") return;
        const file = (data.stages[idx]?.refImages || []).find((img) => img instanceof File);
        if (file) formData.append(String(st.index), file);
      });

      const res = editId ? await update(editId, formData) : await create(formData);

      // Same as places/nights: saved images the admin removed from the gallery
      // are deleted one by one through the images endpoint after the update.
      if (editId) {
        const keptIds = new Set(
          gameImages
            .filter((img) => img && !(img instanceof File) && img.publicId)
            .map((img) => img.publicId),
        );
        const removedImgs = oldGameImages.filter(
          (img) => img?.publicId && !keptIds.has(img.publicId),
        );
        if (removedImgs.length) {
          await Promise.all(
            removedImgs.map((img) => removeImage(img.publicId, "game", editId)),
          );
        }
      }

      // PUT answers { message, game }, POST answers the game itself. A server
      // still on the old Game schema silently drops `translations` / `imgs`
      // (Mongoose strict mode) and still answers 200 — catch that here instead
      // of reporting a save that didn't happen.
      const saved = res?.data?.game || res?.data?.data || res?.data;
      if (saved && typeof saved === "object" && (!saved.translations || !Array.isArray(saved.imgs))) {
        addNotification({
          type: "warning",
          message:
            f.gameServerOutdated ||
            "The server saved the game but ignored the translations and images — the API is running an older backend version.",
        });
        return;
      }

      addNotification({
        type: "success",
        message: editId
          ? f.gameUpdated || "Game updated successfully"
          : f.gameCreated || "Game created successfully",
      });
      router.push("/dashboard/games");
    } catch (error) {
      console.error("Failed to submit game:", error);
      addNotification({
        type: "warning",
        message:
          error.response?.data?.message ||
          error.response?.data?.errors?.[0]?.msg ||
          "Something went wrong",
      });
    } finally {
      setLoadingSubmit(false);
    }
  };

  const stageTypeOptions = [
    { key: "choose", label: f.chooseType || "Multiple Choice", icon: <FaListCheck /> },
    { key: "photo", label: f.photoType || "Photo Verification", icon: <FaCamera /> },
  ];

  const langTag = <label className="lang-tag">({formLang})</label>;

  return (
    <div className="body">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          handleClickSubmit();
        }}
      >
        {/* Basic info */}
        <div className="row-holder two-column">
          <div className="box forInput">
            <div>
              <label htmlFor="title">{f.gameTitle || "Game Title"}</label> {langTag}
            </div>
            <div className="inputHolder">
              <div className="holder">
                <input
                  key={`title-${formLang}`}
                  type="text"
                  id="title"
                  placeholder={`${f.gameTitlePlaceholder || "Enter game title"} (${formLang})`}
                  {...register(`content.${formLang}.title`, {
                    onChange: () => clearCustomError("title"),
                  })}
                />
              </div>
              <FieldError message={errorFor("title")} />
            </div>
          </div>

          <SelectOptions
            label={f.place || "Place"}
            placeholder={f.selectPlace || "Select place"}
            options={placeOptions}
            value={selectedPlace}
            loading={placesLoading}
            error={customErrors.place}
            onChange={(place) => {
              setSelectedPlace(place);
              setPlaceId(place?.id || "");
              clearCustomError("place");
            }}
          />
        </div>

        <div className="row-holder four-column">
          <div className="box forInput">
            <label htmlFor="durationValue">{f.durationValue || "Duration"}</label>
            <div className="inputHolder">
              <div className="holder">
                <input
                  type="number"
                  id="durationValue"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  placeholder="30"
                  {...register("durationValue", {
                    required: fe.durationInvalid || "Enter a whole number of 1 or more",
                    validate: (v) =>
                      (Number.isInteger(Number(v)) && Number(v) >= 1) ||
                      fe.durationInvalid ||
                      "Enter a whole number of 1 or more",
                  })}
                />
              </div>
              <FieldError message={errors.durationValue?.message} />
              {durationPreview && !errors.durationValue ? (
                <span className="field-note">
                  {f.durationShownAs || "Shown as"}: {durationPreview}
                </span>
              ) : null}
            </div>
          </div>

          <SelectOptions
            label={f.durationUnit || "Unit"}
            placeholder={f.selectDurationUnit || "Select unit"}
            options={unitOptions}
            value={selectedUnit}
            error={customErrors.durationUnit}
            onChange={(unit) => {
              setValue("durationUnit", unit?.id || "", { shouldDirty: true });
              clearCustomError("durationUnit");
            }}
          />

          <div className="box forInput">
            <label htmlFor="price">{f.price}</label>
            <div className="inputHolder">
              <div className="holder">
                <input
                  type="number"
                  id="price"
                  min="0"
                  placeholder={f.gamePricePlaceholder || "0 for free"}
                  {...register("price", {
                    min: { value: 0, message: fe.priceMin || "Invalid price" },
                  })}
                />
              </div>
              <FieldError message={errors.price?.message} />
            </div>
          </div>

          <div className="box forInput">
            <label htmlFor="discount">{f.sale}</label>
            <div className="inputHolder">
              <div className="holder">
                <input
                  type="number"
                  id="discount"
                  min="0"
                  max="90"
                  placeholder={f.salePlaceholder}
                  {...register("discount", {
                    max: { value: 90, message: fe.saleMax || "Sale cannot exceed 90%" },
                  })}
                />
              </div>
              <FieldError message={errors.discount?.message} />
            </div>
          </div>
        </div>

        <div className="box forInput">
          <div>
            <label htmlFor="desc">{f.description}</label> {langTag}
          </div>
          <div className="inputHolder">
            <div className="holder">
              <textarea
                key={`desc-${formLang}`}
                id="desc"
                placeholder={`${f.gameDescriptionPlaceholder || "Enter game description"} (${formLang})`}
                {...register(`content.${formLang}.desc`, {
                  onChange: () => clearCustomError("desc"),
                })}
              />
            </div>
            <FieldError message={errorFor("desc")} />
          </div>
        </div>

        {/* Game gallery */}
        <div className="game-gallery">
          <Images
            limit={10}
            label={f.gameImages || "Game Images"}
            images={gameImages}
            setImages={setGallery}
            error={customErrors.images}
          />
          <p className="stage-hint-text">
            {f.gameImagesHint || "Shown on the game card and preview."}
          </p>
        </div>

        {/* Stages builder */}
        <div className="box forInput game-stages">
          <label>{f.stages || "Stages"}</label>

          <div className="game-stages-list">
            {fields.map((field, idx) => {
              const stage = watchedStages?.[idx] || {};
              const stageType = stage.type || "choose";
              const isFreeHint = stage.hint?.isFree ?? true;
              const baseOptions = stage.text?.[BASE_LANG]?.options || [];
              const langOptions = stage.text?.[formLang]?.options || [];
              // Correct answer is a position; label it in the language being edited
              const filledOptions = OPTION_SLOTS.filter((s) => trim(baseOptions[s])).map((s) => ({
                id: s,
                name: trim(langOptions[s]) || trim(baseOptions[s]),
              }));
              const correctValue =
                filledOptions.find((o) => o.id === Number(stage.correctSlot)) || null;
              const isBase = formLang === BASE_LANG;

              return (
                <div className="game-stage" key={field.id}>
                  <div className="game-stage-head">
                    <div className="stage-number">
                      <span>
                        {f.stage || "Stage"} {idx + 1}
                      </span>
                    </div>
                    {fields.length > 1 ? (
                      <button
                        type="button"
                        className="stage-remove"
                        title={t.dashboard.tables.delete}
                        onClick={() => {
                          remove(idx);
                          setCustomErrors({});
                        }}
                      >
                        <IoClose />
                      </button>
                    ) : null}
                  </div>

                  <div className="row-holder two-column">
                    <div className="box forInput">
                      <label>{f.stageType || "Stage Type"}</label>
                      <div className="ticket-type">
                        {stageTypeOptions.map((opt) => (
                          <label key={opt.key} className={stageType === opt.key ? "active" : ""}>
                            <input
                              type="radio"
                              value={opt.key}
                              {...register(`stages.${idx}.type`)}
                            />
                            {opt.label}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="box forInput">
                      <label htmlFor={`stage-credits-${idx}`}>
                        {f.stageCredits || "Credits Reward"}
                      </label>
                      <div className="inputHolder">
                        <div className="holder">
                          <input
                            type="number"
                            min="1"
                            id={`stage-credits-${idx}`}
                            {...register(`stages.${idx}.credits`, {
                              required: fe.creditsMin || "Credits must be at least 1",
                              min: {
                                value: 1,
                                message: fe.creditsMin || "Credits must be at least 1",
                              },
                            })}
                          />
                        </div>
                        <FieldError message={errors.stages?.[idx]?.credits?.message} />
                      </div>
                    </div>
                  </div>

                  <div className="box forInput">
                    <div>
                      <label htmlFor={`stage-label-${idx}`}>
                        {f.stageLabel || "Stage Label"}
                      </label>{" "}
                      {langTag}
                    </div>
                    <div className="inputHolder">
                      <div className="holder">
                        <input
                          key={`label-${idx}-${formLang}`}
                          type="text"
                          id={`stage-label-${idx}`}
                          maxLength={60}
                          placeholder={f.stageLabelPlaceholder || "e.g. The Gate"}
                          {...register(`stages.${idx}.text.${formLang}.label`)}
                        />
                      </div>
                    </div>
                    <p className="stage-hint-text">
                      {f.stageLabelHelp ||
                        "A short name shown on the game page before playing, instead of the question."}
                    </p>
                  </div>

                  <div className="box forInput">
                    <div>
                      <label htmlFor={`stage-question-${idx}`}>
                        {f.question || "Question / Mission"}
                      </label>{" "}
                      {langTag}
                    </div>
                    <div className="inputHolder">
                      <div className="holder">
                        <input
                          key={`q-${idx}-${formLang}`}
                          type="text"
                          id={`stage-question-${idx}`}
                          placeholder={
                            stageType === "photo"
                              ? f.questionPhotoPlaceholder || "e.g. Take a photo of the main gate"
                              : f.questionChoosePlaceholder || "e.g. In which year was it built?"
                          }
                          {...register(`stages.${idx}.text.${formLang}.question`, {
                            onChange: () => clearCustomError(`q-${idx}`),
                          })}
                        />
                      </div>
                      <FieldError message={errorFor(`q-${idx}`)} />
                    </div>
                  </div>

                  {stageType === "choose" ? (
                    <>
                      <div className="box forInput">
                        <div>
                          <label>{f.options || "Options"}</label> {langTag}
                        </div>
                        <div className="row-holder two-column">
                          {OPTION_SLOTS.map((optNum) => {
                            const letter = String.fromCharCode(65 + optNum);
                            const baseValue = trim(baseOptions[optNum]);
                            // Other languages translate the English options slot by slot
                            const locked = !isBase && !baseValue;
                            return (
                              <div className="inputHolder" key={optNum}>
                                <div className="holder">
                                  <input
                                    key={`opt-${idx}-${optNum}-${formLang}`}
                                    type="text"
                                    readOnly={locked}
                                    className={locked ? "is-locked" : ""}
                                    placeholder={
                                      isBase || !baseValue
                                        ? `${f.option || "Option"} ${letter}`
                                        : `${letter}: ${baseValue}`
                                    }
                                    {...register(
                                      `stages.${idx}.text.${formLang}.options.${optNum}`,
                                      {
                                        onChange: () => {
                                          clearCustomError(`options-${idx}`);
                                          clearCustomError(`options-${idx}-${formLang}`);
                                        },
                                      },
                                    )}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <FieldError message={errorFor(`options-${idx}`)} />
                        <FieldError message={errorFor(`options-${idx}-${formLang}`)} />
                      </div>

                      <SelectOptions
                        label={f.correctAnswer || "Correct Answer"}
                        placeholder={f.selectCorrectAnswer || "Select the correct answer"}
                        options={filledOptions}
                        value={correctValue}
                        error={customErrors[`correct-${idx}`]}
                        onChange={(opt) => {
                          setValue(`stages.${idx}.correctSlot`, opt ? opt.id : "", {
                            shouldDirty: true,
                          });
                          clearCustomError(`correct-${idx}`);
                        }}
                      />
                    </>
                  ) : (
                    <div className="stage-reference">
                      <Images
                        limit={1}
                        label={f.referenceImage || "Reference Image"}
                        images={stage.refImages || []}
                        setImages={setStageImages(idx)}
                        error={customErrors[`photo-${idx}`]}
                      />
                      <p className="stage-hint-text">
                        {f.referenceImageHint ||
                          "Hidden from players; shown to admins for review, and to players after 3 failed attempts."}
                      </p>
                    </div>
                  )}

                  <div className="box forInput">
                    <div>
                      <label htmlFor={`stage-hint-${idx}`}>
                        <FaLightbulb className="stage-hint-icon" /> {f.hint || "Hint (optional)"}
                      </label>{" "}
                      {langTag}
                    </div>
                    <div className={`stage-hint-row ${isFreeHint ? "" : "paid"}`}>
                      <div className="inputHolder">
                        <div className="holder">
                          <input
                            key={`hint-${idx}-${formLang}`}
                            type="text"
                            id={`stage-hint-${idx}`}
                            placeholder={f.hintPlaceholder || "Hint text to guide the player"}
                            {...register(`stages.${idx}.text.${formLang}.hint`)}
                          />
                        </div>
                      </div>

                      <div className="ticket-type">
                        <label className={isFreeHint ? "active" : ""}>
                          <input
                            type="radio"
                            checked={isFreeHint}
                            onChange={() => {
                              setValue(`stages.${idx}.hint.isFree`, true);
                              clearCustomError(`hint-${idx}`);
                            }}
                          />
                          {f.freeHint || "Free"}
                        </label>
                        <label className={!isFreeHint ? "active" : ""}>
                          <input
                            type="radio"
                            checked={!isFreeHint}
                            onChange={() => setValue(`stages.${idx}.hint.isFree`, false)}
                          />
                          {f.paidHint || "Paid"}
                        </label>
                      </div>

                      {!isFreeHint ? (
                        <div className="inputHolder">
                          <div className="holder">
                            <input
                              type="number"
                              min="1"
                              placeholder={f.hintCost || "Cost"}
                              {...register(`stages.${idx}.hint.cost`, {
                                onChange: () => clearCustomError(`hint-${idx}`),
                              })}
                            />
                          </div>
                        </div>
                      ) : null}
                    </div>
                    <FieldError message={customErrors[`hint-${idx}`]} />
                  </div>
                </div>
              );
            })}

            <FieldError message={customErrors.stages} />

            <button
              type="button"
              className="main-button add-stage back-light-animation"
              onClick={() => {
                const currentStages = getValues("stages") || [];
                const nextIndex =
                  currentStages.reduce((max, st) => Math.max(max, Number(st.index) || 0), -1) + 1;
                append(createEmptyStage(nextIndex));
                clearCustomError("stages");
              }}
            >
              {f.addStage || "Add stage"}
            </button>
          </div>
        </div>

        <FormLangSwitch
          curentCreateLocale={formLang}
          setCurentCreateLocale={setFormLang}
          loadingSubmit={loadingSubmit}
          editId={editId}
          submitLabel={editId ? f.updateGame || "Update Game" : f.createGame || "Create Game"}
        />
      </form>
    </div>
  );
}
