import "react";

/** Lets components hand a value to their own styles, for example `style={{ "--share": 0.4 }}`. */
declare module "react" {
  interface CSSProperties {
    [name: `--${string}`]: string | number | undefined;
  }
}
