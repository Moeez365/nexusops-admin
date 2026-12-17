import { useNavigate } from "react-router-dom";

const baseClass = "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50";

export default function PageActions({
  buttonLabel,
  buttonIcon = "add",
  onButtonClick,
  buttonTo,
  buttonDisabled = false,
  secondaryButtonLabel,
  secondaryButtonIcon = "add",
  onSecondaryButtonClick,
  secondaryButtonTo,
  secondaryButtonDisabled = false,
}) {
  const navigate = useNavigate();
  const performAction = (handler, destination) => {
    if (handler) handler();
    else if (destination) navigate(destination);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      {secondaryButtonLabel && (
        <button type="button" disabled={secondaryButtonDisabled} onClick={() => performAction(onSecondaryButtonClick, secondaryButtonTo)} className={`${baseClass} border border-outline-variant/70 bg-surface-container-lowest text-on-surface-variant hover:border-primary/40 hover:bg-primary-container/40 hover:text-primary`}>
          <span aria-hidden="true" className="material-symbols-outlined text-[20px]">{secondaryButtonIcon}</span>
          <span>{secondaryButtonLabel}</span>
        </button>
      )}
      {buttonLabel && (
        <button type="button" disabled={buttonDisabled} onClick={() => performAction(onButtonClick, buttonTo)} className={`${baseClass} bg-primary text-on-primary hover:bg-on-primary-fixed-variant`}>
          <span aria-hidden="true" className="material-symbols-outlined text-[20px]">{buttonIcon}</span>
          <span>{buttonLabel}</span>
        </button>
      )}
    </div>
  );
}
