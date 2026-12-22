import classNames from "@calcom/ui/classNames";

export function Logo({
  small,
  icon,
  inline = true,
  className,
  imgClassName,
  src = "/api/logo",
}: {
  small?: boolean;
  icon?: boolean;
  inline?: boolean;
  className?: string;
  imgClassName?: string;
  src?: string;
}) {
  return (
    <h3 className={classNames("logo", inline && "inline", className)}>
      <strong>
        {icon ? (
          <img
            className={classNames("dark:invert", imgClassName ?? "mx-auto w-9")}
            alt="Cal.diy"
            title="Cal.diy"
            src={`${src}?type=icon`}
          />
        ) : (
          <img
            className={classNames("dark:invert", imgClassName ?? (small ? "h-4 w-auto" : "h-5 w-auto"))}
            alt="Cal.diy"
            title="Cal.diy"
            src={src}
          />
        )}
      </strong>
    </h3>
  );
}
