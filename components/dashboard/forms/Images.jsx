import React, { useState, useContext, useRef, useMemo, useEffect } from "react";
import { IoClose } from "react-icons/io5";
import { CircleAlert } from "lucide-react";
import { FaCloudUploadAlt } from "react-icons/fa";
import Image from "@/components/ui/AppImage";
import { forms } from "@/Contexts/forms";
import useTranslate from "@/Contexts/useTranslation";

/**
 * Image uploader used across dashboard forms.
 * By default it reads/writes the shared `forms` context; pass `images` +
 * `setImages` to control it locally (e.g. several uploaders in one form).
 * `lockExisting` keeps already-uploaded (server) images from being removed,
 * for entities whose API can't delete images yet.
 */
function Images({
  limit = 5,
  images: controlledImages,
  setImages: controlledSetImages,
  label,
  error,
  lockExisting = false,
}) {
  const t = useTranslate();
  const formsCtx = useContext(forms);
  const isControlled = Array.isArray(controlledImages) && typeof controlledSetImages === "function";
  const images = isControlled ? controlledImages : formsCtx.images;
  const setImages = isControlled ? controlledSetImages : formsCtx.setImages;
  const isSubmited = isControlled ? Boolean(error) : formsCtx.isSubmited;
  const errorMessage = isControlled ? error : t.dashboard.forms.errors.imagesRequired;

  const inputFileRef = useRef(null);
  const [isDrag, setIsDrag] = useState(false);
  const isSingle = limit === 1;

  // ✅ Add images with limit control
  const addImages = (newFiles) => {
    // Single-image mode: a new file replaces the current one
    if (isSingle) {
      if (newFiles.length) setImages([newFiles[0]]);
      return;
    }
    setImages((prevImages) => {
      const availableSlots = limit - prevImages.length;

      if (availableSlots <= 0) return prevImages;

      const filesToAdd = newFiles.slice(0, availableSlots);

      return [...prevImages, ...filesToAdd];
    });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDrag(false);

    const files = Array.from(e.dataTransfer.files);
    const imageFiles = files.filter((file) => file.type.startsWith("image/"));

    addImages(imageFiles);
  };

  const handleInputChange = (e) => {
    const files = Array.from(e.target.files);
    const imageFiles = files.filter((file) => file.type.startsWith("image/"));

    addImages(imageFiles);
  };

  const handleRemoveImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };
  const isLimitReached = images.length >= limit;
  const getImageSrc = (image) => {
    if (!image) return "";
    if (typeof image === "string") return image;
    if (image.url) return image.url; // صورة قديمة من السيرفر
    if (image instanceof File) return URL.createObjectURL(image); // صورة جديدة
    return "";
  };

  // Single-image mode: the image takes the upload area's place
  const singleImage = isSingle ? images[0] : null;
  const singleImageSrc = useMemo(() => getImageSrc(singleImage), [singleImage]);
  useEffect(() => {
    if (!(singleImage instanceof File)) return undefined;
    return () => URL.revokeObjectURL(singleImageSrc);
  }, [singleImage, singleImageSrc]);
  return (
    <div className="box forInput">
      <label>
        {label || t.dashboard.forms.images}
        <span
          style={{
            marginLeft: "10px",
            fontSize: "14px",
          }}
        >
          {images.length} / {limit}
        </span>
      </label>

      <div className={`productImages ${singleImage ? "single" : ""}`}>
        {singleImage ? (
          <div
            className={`uploadlabel single-preview ${isDrag ? "active" : ""}`}
            onClick={() => inputFileRef.current.click()}
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDrag(true);
            }}
            onDragLeave={() => setIsDrag(false)}
          >
            <Image
              src={singleImageSrc}
              alt={label || "Image"}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="single-preview-img"
            />
            <span className="single-preview-overlay">
              {isDrag
                ? t.dashboard.forms.dropHere
                : t.dashboard.forms.changeImage || t.dashboard.forms.clickHere}
            </span>
            <IoClose
              className="single-preview-remove"
              onClick={(e) => {
                e.stopPropagation();
                handleRemoveImage(0);
              }}
            />
          </div>
        ) : (
        <div
          className={`uploadlabel ${isDrag ? "active" : ""} ${
            isLimitReached ? "disabled" : ""
          }`}
          style={{
            height: images.length === 0 && !isSubmited ? "100%" : "",
            border: `2px dashed ${
              images.length === 0 && isSubmited ? "#f43521" : "var(--second-color)"
            }`,
            opacity: isLimitReached ? 0.6 : 1,
            cursor: isLimitReached ? "not-allowed" : "pointer",
          }}
          onClick={() => {
            if (!isLimitReached) {
              inputFileRef.current.click();
            }
          }}
          onDrop={handleDrop}
          onDragOver={(e) => {
            if (!isLimitReached) {
              e.preventDefault();
              setIsDrag(true);
            }
          }}
          onDragLeave={() => setIsDrag(false)}
        >
          <FaCloudUploadAlt
            style={{
              color: images.length === 0 && isSubmited ? "red" : "var(--paragraph)",
            }}
          />

          <p
            style={{
              color: images.length === 0 && isSubmited ? "red" : "var(--paragraph)",
            }}
          >
            {limit == 1
              ? t.dashboard.forms.imagesHint1
              : t.dashboard.forms.imagesHintmany}
          </p>

          <h1
            style={{
              color: images.length === 0 && isSubmited ? "#df3a3a" : "var(--paragraph)",
            }}
          >
            {isLimitReached
              ? t.dashboard.forms.limitReached || "Limit reached"
              : isDrag
                ? t.dashboard.forms.dropHere
                : t.dashboard.forms.clickHere}
          </h1>
        </div>
        )}

        <input
          type="file"
          accept="image/*"
          multiple={limit > 1}
          hidden
          ref={inputFileRef}
          onChange={(e) => {
            handleInputChange(e);
            e.target.value = "";
          }}
        />

        {images.length === 0 && isSubmited && (
          <span className="error">
            <CircleAlert />
            {errorMessage}
          </span>
        )}

        {!isSingle && (
        <div className="imgHolder">
          {images.map((image, index) => (
            <div className="uploaded" key={index}>
              <Image
                src={getImageSrc(image)}
                alt={`Image-${index}`}
                width={150}
                height={150}
              />
              <p>{index + 1}</p>
              {lockExisting && !(image instanceof File) ? null : (
                <IoClose
                  onClick={() => handleRemoveImage(index)}
                  style={{ cursor: "pointer" }}
                />
              )}
            </div>
          ))}
        </div>
        )}
      </div>
    </div>
  );
}

export default Images;
