import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function Score({
  value,
  estimate,
}: {
  value?: number | null;
  estimate?: number;
}) {
  const number = estimate ?? value;
  const label =
    number == null
      ? value === null
        ? "Unknown"
        : "Pending"
      : `${estimate !== undefined ? "~" : ""}${number}/10`;
  const tone =
    number == null
      ? "neutral"
      : estimate !== undefined
        ? "estimate"
        : number >= 7
          ? "high"
          : number >= 4
            ? "medium"
            : "low";
  return (
    <span
      className={`score score--${tone}`}
      title={estimate !== undefined ? "Temporary keyword estimate" : undefined}
    >
      {label}
    </span>
  );
}

export function SkillTags({
  skills,
  tone = "default",
  empty,
}: {
  skills: string[];
  tone?: "default" | "match" | "gap";
  empty?: string;
}) {
  return skills.length ? (
    <div className={`skill-tags skill-tags--${tone}`}>
      {skills.map((skill) => (
        <span key={skill}>{skill}</span>
      ))}
    </div>
  ) : (
    <p>{empty}</p>
  );
}

export function Dialog({
  title,
  subtitle,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`dialog${wide ? " dialog--wide" : ""}`}
      aria-labelledby="dialog-title"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < box.left ||
          event.clientX > box.right ||
          event.clientY < box.top ||
          event.clientY > box.bottom
        )
          onClose();
      }}
    >
      <div className="dialog-title">
        <div>
          <h2 id="dialog-title">{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <button
          className="button secondary icon-button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
