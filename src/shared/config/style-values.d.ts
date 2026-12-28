import "react";

/** Lets components hand a value to their own styles, for example `style={{ "--share": 0.4 }}`. */
declare module "react" {
  // Adding to a type from React only works with an interface.
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  interface CSSProperties {
    [name: `--${string}`]: string | number | undefined;
  }
}
