import { ImageResponse } from "next/og";
import { CupIcon } from "@/components/app-icon";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/** App icon: a coffee cup on the brand's dark roast. */
export default function Icon() {
  return new ImageResponse(<CupIcon size={512} />, size);
}
