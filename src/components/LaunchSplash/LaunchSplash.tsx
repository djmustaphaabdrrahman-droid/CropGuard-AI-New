import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";

interface LaunchSplashProps {
  exiting: boolean;
}

export function LaunchSplash({ exiting }: LaunchSplashProps): ReactElement {
  const { t } = useTranslation();

  return (
    <main
      className={`launch-splash${exiting ? " is-exiting" : ""}`}
      role="status"
      aria-label={t("launchSplash.accessibleName")}
    >
      <div className="launch-splash-orbit" aria-hidden="true" />
      <img
        className="launch-splash-emblem"
        src="/cropguard-emblem.png"
        alt=""
      />
      <h1 className="launch-splash-title" dir="ltr">
        CropGuard AI
      </h1>
      <p className="launch-splash-tagline">{t("launchSplash.tagline")}</p>
      <span className="launch-splash-accent" aria-hidden="true" />
    </main>
  );
}
