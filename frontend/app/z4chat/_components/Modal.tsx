"use client";
import type { ReactNode } from "react";
import Sheet from "@/app/_components/Sheet";

/** The Z4chat forms use the site's sheet; this keeps their call sites short. */
export default function Modal(props: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: string;
}) {
  return <Sheet {...props} maxWidth={props.maxWidth ?? "max-w-2xl"} />;
}
